import type Stripe from "stripe";
import { depositPlanFor, tuition, type PlanKind } from "@/content/site";
import { getContent } from "@/lib/content";
import { renderEmail } from "@/lib/email-template";
import { sendPaymentWelcome } from "@/lib/payment-welcome";
import { generatePassword, hashPassword } from "@/lib/password";
import { sendMail } from "@/lib/mail";
import { applyRegalPayment, update } from "@/lib/store";
import { stripe, tuitionPayment } from "@/lib/stripe";
import { markSystemeEnrolled } from "@/lib/systeme-contact";

// Snapshot events: checkout.session.completed, checkout.session.async_payment_succeeded,
// payment_intent.succeeded, invoice.payment_succeeded and invoice.payment_failed.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Webhook not configured", { status: 400 });

  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await req.text(), signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    const payment = await tuitionPayment(event);
    if (payment) await recordPayment(payment);
  } catch (err) {
    console.error("[stripe:webhook]", event.id, err);
    return new Response("Handler error", { status: 500 });
  }
  return Response.json({ received: true });
}

async function recordPayment(payment: NonNullable<Awaited<ReturnType<typeof tuitionPayment>>>) {
  const { cohort, cohortRecordLabel, contact } = await getContent();
  const password = !payment.failed && payment.installment === 1 ? generatePassword() : "";
  const studentEmail = payment.email.trim().toLowerCase();
  const amount = (payment.cents / 100).toFixed(2);
  const reference = payment.invoice ?? payment.intent;
  const deposit = depositPlanFor(payment.cents / 100);
  const result = await applyRegalPayment({
    ...payment, email: studentEmail, cohort: cohortRecordLabel,
    passwordHash: password ? hashPassword(password) : undefined,
  });
  if (result.action === "duplicate") {
    await alertDuplicate(reference, studentEmail, amount, contact.enrolmentEmail);
  }
  if (result.action !== "registered") return;

  const plan: PlanKind = payment.plan === "deposit" ? "deposit" : payment.subscription ? "plan" : "full";
  // Deposit buyers pay outside Systeme.io, so tag them there (stops the last-chance emails).
  if (plan === "deposit" && studentEmail) await markSystemeEnrolled(studentEmail);
  const enrollmentId = result.id;
  const name = result.name || undefined;

  // Keep the invoice period end for a later cohort release, even while mail is off.
  let scheduled: string | undefined;
  if (payment.subscription && payment.invoice) {
    try {
      const end = plan === "deposit"
        ? (await stripe().subscriptions.retrieve(payment.subscription)).trial_end
        : (await stripe().invoices.retrieve(payment.invoice)).lines.data[0]?.period.end;
      if (end) {
        const day = new Date(end * 1000);
        scheduled = day.toLocaleDateString("sv-SE", { timeZone: "America/New_York" });
        await update("enrollments", { id: enrollmentId }, { secondPaymentOn: scheduled });
      }
    } catch {
      console.warn("[stripe:webhook] Using six-week payment date fallback", enrollmentId);
    }
  }
  // Every plan: a welcome without login details, sent once, on the first payment
  // (later instalments never reach this point). Staff release the login later.
  const welcomeStatus = studentEmail
    ? await sendPaymentWelcome({
        enrollmentId,
        to: studentEmail,
        replyTo: contact.contactEmail,
        contactEmail: contact.contactEmail,
        cohort,
        name,
        plan,
        paidAt: payment.at,
        scheduled,
        amount,
      })
    : null;

  // Staff notification.
  try {
    await sendMail({
      to: contact.enrolmentEmail,
      ...renderEmail({
        subject: `${plan === "plan" ? "Payment plan, instalment 1 received"
          : plan === "deposit" ? "Deposit received" : "Payment received"}: ${name ?? studentEmail}`,
        title: plan === "plan" ? "Instalment 1 received" : plan === "deposit" ? "Deposit received" : "Payment received",
        blocks: [
          {
            type: "p",
            text:
              plan === "plan"
                ? `Instalment 1 of ${tuition.planPayments} paid (payment plan). The second payment is scheduled automatically.`
                : plan === "deposit"
                ? `Non-refundable deposit paid. ${deposit.payments} payments of $${deposit.installment.toLocaleString("en-US")} follow automatically, every ${deposit.everyWeeks} weeks${scheduled ? `, from ${scheduled}` : ""}.`
                : "Tuition paid in full.",
          },
          {
            type: "details",
            rows: [
              ["Name", name],
              ["Email", studentEmail],
              ["Cohort", cohortRecordLabel],
              ["Amount", `${amount} USD`],
              ["Stripe reference", reference],
            ],
          },
          {
            type: "small",
            text: (welcomeStatus === "sent" ? "The student received the welcome email (no login details)."
              : "The welcome email could not be sent. Contact the student directly.")
              + " Send their academy login from the academy staff area (Students → Release logins) when the cohort is ready.",
          },
        ],
      }),
    });
  } catch (err) {
    console.error("[stripe:webhook] mail", err);
  }
}

async function alertDuplicate(reference: string | undefined, email: string, amount: string, staffEmail: string) {
  try {
    await sendMail({
      to: staffEmail,
      ...renderEmail({
        subject: `Check for a duplicate payment: ${String(email)}`,
        title: "Possible duplicate payment",
        blocks: [
          {
            type: "notice",
            text: "This student had already paid, and Stripe reports another completed payment. It was NOT recorded again. Check it in Stripe and refund it if it is a duplicate.",
          },
          {
            type: "details",
            rows: [
              ["Student", String(email)],
              ["Amount", `${amount} USD`],
              ["Stripe reference", reference],
            ],
          },
        ],
      }),
    });
  } catch (err) {
    console.error("[stripe:webhook] mail", err);
  }
}
