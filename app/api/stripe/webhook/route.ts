import type Stripe from "stripe";
import { site } from "@/content/site";
import { sendMail } from "@/lib/mail";
import { update } from "@/lib/store";
import { stripe } from "@/lib/stripe";

/**
 * Stripe webhook: marks enrollments as paid.
 * In the Stripe Dashboard, add an endpoint for https://<your-domain>/api/stripe/webhook
 * listening to: checkout.session.completed, checkout.session.async_payment_succeeded,
 * checkout.session.async_payment_failed, checkout.session.expired.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Webhook not configured", { status: 400 });

  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await req.text(), signature, secret);
  } catch (err) {
    console.error("[stripe:webhook] signature verification failed", err);
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object;
        if (session.payment_status !== "paid") break; // async methods settle later
        await markPaid(session);
        break;
      }
      case "checkout.session.async_payment_failed": {
        await setStatus(event.data.object, "failed");
        break;
      }
      case "checkout.session.expired": {
        await setStatus(event.data.object, "abandoned");
        break;
      }
    }
  } catch (err) {
    console.error("[stripe:webhook] handler error", err);
    return new Response("Handler error", { status: 500 }); // Stripe will retry
  }

  return Response.json({ received: true });
}

function enrollmentId(session: Stripe.Checkout.Session) {
  return session.client_reference_id ?? session.metadata?.enrollmentId ?? null;
}

async function setStatus(session: Stripe.Checkout.Session, paymentStatus: string) {
  const id = enrollmentId(session);
  if (!id) return 0;
  return update("enrollments", (r) => r.id === id && !PAID.includes(String(r.paymentStatus)), { paymentStatus });
}

/**
 * "paid" = tuition paid in full. A payment-plan checkout only takes the first
 * instalment, so it is recorded as "instalment-1-paid"; the second instalment
 * is charged to the saved card from the Stripe Dashboard at week 6.
 */
const PAID = ["paid", "instalment-1-paid"];

async function markPaid(session: Stripe.Checkout.Session) {
  const id = enrollmentId(session);
  if (!id) return;
  const isPlan = session.metadata?.paymentPlan === "plan";
  // Only the first transition to paid sends the notification (webhooks can be retried).
  const changed = await update("enrollments", (r) => r.id === id && !PAID.includes(String(r.paymentStatus)), {
    paymentStatus: isPlan ? "instalment-1-paid" : "paid",
    paidAt: new Date().toISOString(),
    stripeSessionId: session.id,
    amountPaid: session.amount_total != null ? (session.amount_total / 100).toFixed(2) : undefined,
    currency: session.currency ?? undefined,
  });
  if (changed) {
    try {
      await sendMail({
        to: site.enrolmentEmail,
        subject: `${isPlan ? "Payment plan, instalment 1 received" : "Payment received"}: ${
          session.metadata?.fullName ?? session.customer_details?.email ?? id
        }`,
        text: `${
          isPlan
            ? `Enrollment ${id} paid instalment 1 of 2 (payment plan). The card is saved on the Stripe customer: charge instalment 2 at week 6.`
            : `Enrollment ${id} has been paid in full.`
        }\nEmail: ${session.customer_details?.email ?? "—"}\nAmount: ${
          session.amount_total != null ? (session.amount_total / 100).toFixed(2) : "—"
        } ${session.currency?.toUpperCase() ?? ""}\nStripe session: ${session.id}`,
      });
    } catch (err) {
      console.error("[stripe:webhook] mail", err);
    }
  }
}
