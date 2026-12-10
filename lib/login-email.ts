import "server-only";
import { site, tuition, type PaymentOption } from "@/content/site";
import type { Cohort } from "@/lib/content";
import { renderEmail } from "@/lib/email-template";
import { sendMail } from "@/lib/mail";
import { update } from "@/lib/store";

/**
 * The student's welcome + academy login email.
 *
 * Sent with retries: up to LOGIN_EMAIL_MAX_ATTEMPTS tries, pausing between
 * them. Every failed try is counted on the enrollment (login_email_attempts),
 * and once all of them have failed, /regal-academy shows a "Resend login
 * email" button for that student.
 */

export const LOGIN_EMAIL_MAX_ATTEMPTS = 3;
const PAUSES_MS = [500, 1500]; // before try 2 and try 3

export type LoginEmail = {
  enrollmentId: string;
  to: string;
  replyTo: string;
  cohort: Cohort;
  contactEmail: string;
  name?: string;
  plan: PaymentOption;
  username: string;
  password: string;
  amount?: string;
};

/** Tries to send the login email up to 3 times. Returns true once one is sent. */
export async function sendLoginEmail(o: LoginEmail, previousFailures = 0): Promise<boolean> {
  let failures = previousFailures;
  let lastError = "";

  for (let attempt = 1; attempt <= LOGIN_EMAIL_MAX_ATTEMPTS; attempt++) {
    try {
      await sendMail({ to: o.to, replyTo: o.replyTo, ...welcomeEmail(o) });
    } catch (err) {
      failures++;
      lastError = err instanceof Error ? err.message : String(err);
      console.error(`[login-email] attempt ${attempt} of ${LOGIN_EMAIL_MAX_ATTEMPTS} failed`, err);
      await recordFailure(o.enrollmentId, failures, lastError);
      const pause = PAUSES_MS[attempt - 1];
      if (pause && attempt < LOGIN_EMAIL_MAX_ATTEMPTS) await new Promise((r) => setTimeout(r, pause));
      continue;
    }

    // Sent. Recording it is separate, so a database hiccup never re-sends the email.
    try {
      await update(
        "enrollments",
        { id: o.enrollmentId },
        { loginSentAt: new Date().toISOString(), loginEmailAttempts: failures, loginEmailError: null },
      );
    } catch (err) {
      console.error("[login-email] sent, but could not record it", err);
    }
    return true;
  }
  return false;
}

async function recordFailure(enrollmentId: string, failures: number, error: string) {
  try {
    await update(
      "enrollments",
      { id: enrollmentId },
      { loginEmailAttempts: failures, loginEmailError: error.slice(0, 500) },
    );
  } catch (err) {
    console.error("[login-email] could not record the failed attempt", err);
  }
}

function welcomeEmail(o: LoginEmail) {
  const { cohort } = o;
  const first = o.name?.trim().split(/\s+/)[0];
  const starts = new Date(`${cohort.trainingStarts}T12:00:00Z`).toLocaleDateString("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  });
  const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  const amount = usd(Number(o.amount ?? (o.plan === "plan" ? tuition.planInstallment : tuition.full)));
  const payment =
    o.plan === "plan"
      ? `${amount} (payment plan, instalment 1 of ${tuition.planPayments}). Your second payment is taken at week 6.`
      : `${amount} (paid in full)`;
  return renderEmail({
    subject: `You're enrolled: ${cohort.name}, your academy login`,
    preheader: `Your place in the ${cohort.name} is confirmed. Your academy login is inside.`,
    title: `Welcome to Regal Cyber Academy${first ? `, ${first}` : ""}`,
    blocks: [
      { type: "p", text: `Your place in the ${cohort.name} is confirmed. We're glad to have you.` },
      {
        type: "details",
        rows: [
          ["Payment", payment],
          ["Training starts", starts],
          ["Program", `${cohort.duration}, ${cohort.format.toLowerCase()}`],
        ],
      },
      { type: "heading", text: "Your academy login" },
      {
        type: "details",
        rows: [
          ["Website", site.learningUrl.replace(/^https?:\/\//, "")],
          ["Username", o.username],
        ],
      },
      { type: "code", label: "Temporary password", text: o.password },
      { type: "button", href: site.learningUrl, label: "Log in to the academy" },
      {
        type: "small",
        text: "You'll be asked to choose a new password the first time you log in. Keep this email private and delete it once you've changed your password.",
      },
      {
        type: "small",
        text: `Stripe sends your payment receipt separately. Questions? Reply to this email or write to ${o.contactEmail}.`,
      },
      { type: "p", text: "See you in class,\nRegal Cyber Academy" },
    ],
  });
}
