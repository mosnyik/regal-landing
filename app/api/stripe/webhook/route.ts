import type Stripe from "stripe";
import { site, tuition, type PaymentOption } from "@/content/site";
import { getContent, type Cohort } from "@/lib/content";
import { generatePassword, hashPassword } from "@/lib/password";
import { sendMail } from "@/lib/mail";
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

  // Student: confirmation + login details.
  let loginSent = false;
  if (studentEmail) {
    try {
      await sendMail({
        to: studentEmail,
        replyTo: contact.contactEmail,
        ...studentWelcomeEmail({ cohort, contactEmail: contact.contactEmail, name, plan, username: studentEmail, password, amount: payment.amountPaid }),
      });
      loginSent = true;
      await update("enrollments", { id: enrollmentId }, { loginSentAt: new Date().toISOString() });
    } catch (err) {
      console.error("[stripe:webhook] student mail", err);
    }
  }

  // Staff notification.
  try {
    await sendMail({
      to: contact.enrolmentEmail,
      subject: `${plan === "plan" ? "Payment plan, instalment 1 received" : "Payment received"}: ${name ?? email}`,
      text: `${
        plan === "plan"
          ? "Instalment 1 of 2 paid (payment plan). Charge instalment 2 at week 6."
          : "Tuition paid in full."
      }\nName: ${name ?? "—"}\nEmail: ${studentEmail || "—"}\nCohort: ${cohortRecordLabel}\nAmount: ${
        payment.amountPaid ?? "—"
      } ${session.currency?.toUpperCase() ?? ""}\nStripe session: ${session.id}\n\n${
        loginSent
          ? "Academy login details were emailed to the student."
          : "WARNING: the academy login email to the student FAILED. Reset their password and send it manually."
      }`,
    });
  } catch (err) {
    console.error("[stripe:webhook] mail", err);
  }
}

function studentWelcomeEmail(o: {
  cohort: Cohort;
  contactEmail: string;
  name?: string;
  plan: PaymentOption;
  username: string;
  password: string;
  amount?: string;
}) {
  const { cohort } = o;
  const first = o.name?.trim().split(/\s+/)[0];
  const starts = new Date(`${cohort.trainingStarts}T12:00:00Z`).toLocaleDateString("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  });
  const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  const amount = usd(Number(o.amount ?? (o.plan === "plan" ? tuition.planInstallment : tuition.full)));
  const paid =
    o.plan === "plan"
      ? `Payment received: ${amount} (payment plan, instalment 1 of ${tuition.planPayments}). Your second payment is taken at week 6.`
      : `Payment received: ${amount} (paid in full).`;
  return {
    subject: `You're enrolled: ${cohort.name}, your academy login`,
    text: `Hi ${first ?? "there"},

Welcome to Regal Cyber Academy. Your place in the ${cohort.name} is confirmed.

${paid}
Training starts: ${starts} (${cohort.duration}, ${cohort.format.toLowerCase()})

YOUR ACADEMY LOGIN
Website:  ${site.learningUrl}
Username: ${o.username}
Temporary password: ${o.password}

You will be asked to choose a new password the first time you log in.
Keep this email private and delete it once you've changed your password.

Stripe sends your payment receipt separately. Questions? Just reply to this email or write to ${o.contactEmail}.

See you in class,
Regal Cyber Academy`,
  };
}

async function alertDuplicate(session: Stripe.Checkout.Session, email: unknown, staffEmail: string) {
  try {
    await sendMail({
      to: staffEmail,
      subject: `Check for a duplicate payment: ${String(email)}`,
      text: `This student had already paid, and Stripe reports another completed payment.\nIt was NOT recorded again. Check it in Stripe and refund it if it is a duplicate.\n\nAmount: ${
        money(session.amount_total) ?? "—"
      } ${session.currency?.toUpperCase() ?? ""}\nStripe session: ${session.id}`,
    });
  } catch (err) {
    console.error("[stripe:webhook] mail", err);
  }
}
