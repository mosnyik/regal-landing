import type Stripe from "stripe";
import { tuition, type PaymentOption } from "@/content/site";
import { getContent } from "@/lib/content";
import { renderEmail } from "@/lib/email-template";
import { LOGIN_EMAIL_MAX_ATTEMPTS, sendLoginEmail } from "@/lib/login-email";
import { generatePassword, hashPassword } from "@/lib/password";
import { sendMail } from "@/lib/mail";
import { siteUrl } from "@/lib/site-url";
import { findByEmail, getById, insert, isUniqueViolation, update } from "@/lib/store";
import { parsePaymentReference, stripe } from "@/lib/stripe";

/**
 * Stripe webhook: records a confirmed payment on the student's enrollment.
 * In the Stripe Dashboard, add an endpoint for https://www.regalcyberacademy.com/api/stripe/webhook
 * listening to: checkout.session.completed, checkout.session.async_payment_succeeded.
 *
 * Idempotent: Stripe retries deliveries and can send events twice. A payment is
 * applied only to an enrollment that has none yet (one atomic update), and a
 * Stripe session can be stored only once (unique index), so a repeat delivery
 * changes nothing and sends no second email.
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
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const session = event.data.object;
      if (session.payment_status === "paid") await recordPayment(session); // async methods settle later
    }
  } catch (err) {
    console.error("[stripe:webhook] handler error", err);
    return new Response("Handler error", { status: 500 }); // Stripe will retry
  }

  return Response.json({ received: true });
}

const money = (cents: number | null) => (cents != null ? (cents / 100).toFixed(2) : undefined);

/** The option paid for: from our reference, else from the price before discounts. */
function optionPaid(session: Stripe.Checkout.Session, fromRef: PaymentOption | null): PaymentOption {
  if (fromRef) return fromRef;
  return (session.amount_subtotal ?? 0) >= tuition.full * 100 ? "full" : "plan";
}

async function recordPayment(session: Stripe.Checkout.Session) {
  const ref = parsePaymentReference(session.client_reference_id);
  const plan = optionPaid(session, ref?.plan ?? null);
  const email = (session.customer_details?.email ?? session.customer_email ?? "").toLowerCase();
  const { cohort, cohortRecordLabel, contact } = await getContent();

  // Everything about the payment is written now, and only now.
  const payment = {
    paymentPlan: plan,
    paymentStatus: plan === "plan" ? "instalment-1-paid" : "paid",
    cohort: cohortRecordLabel,
    paidAt: new Date().toISOString(),
    stripeSessionId: session.id,
    amountPaid: money(session.amount_total),
    currency: session.currency ?? undefined,
  };

  // Which student? Our reference first; else (link used directly) their unpaid form by email.
  let enrollmentId = ref?.enrollmentId ?? null;
  if (!enrollmentId && email) {
    enrollmentId = (await findByEmail("enrollments", email)).find((r) => !r.paidAt)?.id ?? null;
  }

  // Academy login, saved in the same write as the payment so it is created
  // exactly once. Only the hash is stored; the password is emailed below.
  const password = generatePassword();
  const login = { passwordHash: hashPassword(password), mustChangePassword: true };

  let name: string | undefined;
  let studentEmail = email;
  try {
    if (enrollmentId) {
      // The username is the email the student enrolled with.
      const before = await getById("enrollments", enrollmentId);
      if (before?.email) studentEmail = String(before.email);
      const changed = await update(
        "enrollments",
        { id: enrollmentId },
        { ...payment, ...login, username: studentEmail },
        { unpaidOnly: true },
      );
      if (!changed) {
        // Already paid. Same session = a retry: nothing to do. Another session = paid twice.
        const record = await getById("enrollments", enrollmentId);
        if (record && record.stripeSessionId !== session.id) {
          await alertDuplicate(session, record.email ?? email, contact.enrolmentEmail);
        }
        return;
      }
      name = before?.fullName ? String(before.fullName) : undefined;
    } else {
      // Paid without filling in the form: create the student from Stripe's details.
      name = session.customer_details?.name ?? undefined;
      enrollmentId = (
        await insert("enrollments", {
          fullName: name ?? email,
          email,
          phone: session.customer_details?.phone ?? undefined,
          ...payment,
          ...login,
          username: email,
        })
      ).id;
    }
  } catch (err) {
    if (isUniqueViolation(err)) return; // this session was already recorded
    throw err;
  }

  // Student: confirmation + login details (up to 3 tries; failures are counted
  // on the record and unlock "Resend login email" in /regal-academy).
  const loginSent = studentEmail
    ? await sendLoginEmail({
        enrollmentId,
        to: studentEmail,
        replyTo: contact.contactEmail,
        cohort,
        contactEmail: contact.contactEmail,
        name,
        plan,
        username: studentEmail,
        password,
        amount: payment.amountPaid,
      })
    : false;

  // Staff notification.
  try {
    await sendMail({
      to: contact.enrolmentEmail,
      ...renderEmail({
        subject: `${plan === "plan" ? "Payment plan, instalment 1 received" : "Payment received"}: ${name ?? email}`,
        title: plan === "plan" ? "Instalment 1 received" : "Payment received",
        blocks: [
          {
            type: "p",
            text:
              plan === "plan"
                ? `Instalment 1 of ${tuition.planPayments} paid (payment plan). Charge instalment 2 at week 6.`
                : "Tuition paid in full.",
          },
          {
            type: "details",
            rows: [
              ["Name", name],
              ["Email", studentEmail],
              ["Cohort", cohortRecordLabel],
              ["Amount", `${payment.amountPaid ?? "—"} ${session.currency?.toUpperCase() ?? ""}`],
              ["Stripe session", session.id],
            ],
          },
          ...(loginSent
            ? [{ type: "small" as const, text: "Academy login details were emailed to the student." }]
            : [
                {
                  type: "notice" as const,
                  text: `The academy login email to the student FAILED after ${LOGIN_EMAIL_MAX_ATTEMPTS} attempts. Use "Resend login email" next to the student in the admin.`,
                },
                { type: "button" as const, href: `${siteUrl()}/regal-academy`, label: "Open the admin" },
              ]),
        ],
      }),
    });
  } catch (err) {
    console.error("[stripe:webhook] mail", err);
  }
}

async function alertDuplicate(session: Stripe.Checkout.Session, email: unknown, staffEmail: string) {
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
              ["Amount", `${money(session.amount_total) ?? "—"} ${session.currency?.toUpperCase() ?? ""}`],
              ["Stripe session", session.id],
            ],
          },
        ],
      }),
    });
  } catch (err) {
    console.error("[stripe:webhook] mail", err);
  }
}
