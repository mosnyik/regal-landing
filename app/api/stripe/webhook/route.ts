import type Stripe from "stripe";
import { tuition, type PaymentOption } from "@/content/site";
import { getContent } from "@/lib/content";
import { renderEmail } from "@/lib/email-template";
import { LOGIN_EMAIL_MAX_ATTEMPTS, sendLoginEmail } from "@/lib/login-email";
import { generatePassword, hashPassword } from "@/lib/password";
import { sendMail } from "@/lib/mail";
import { siteUrl } from "@/lib/site-url";
import { applyRegalPayment } from "@/lib/store";
import { stripe, tuitionPayment } from "@/lib/stripe";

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
  const result = await applyRegalPayment({
    ...payment, email: studentEmail, cohort: cohortRecordLabel,
    passwordHash: password ? hashPassword(password) : undefined,
  });
  if (result.action === "duplicate") {
    await alertDuplicate(reference, studentEmail, amount, contact.enrolmentEmail);
  }
  if (result.action !== "registered") return;

  const plan: PaymentOption = payment.subscription ? "plan" : "full";
  const enrollmentId = result.id;
  const name = result.name || undefined;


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
        amount,
      })
    : false;

  // Staff notification.
  try {
    await sendMail({
      to: contact.enrolmentEmail,
      ...renderEmail({
        subject: `${plan === "plan" ? "Payment plan, instalment 1 received" : "Payment received"}: ${name ?? studentEmail}`,
        title: plan === "plan" ? "Instalment 1 received" : "Payment received",
        blocks: [
          {
            type: "p",
            text:
              plan === "plan"
                ? `Instalment 1 of ${tuition.planPayments} paid (payment plan). The second payment is scheduled automatically.`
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
