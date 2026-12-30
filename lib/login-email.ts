import "server-only";
import { createClient } from "@supabase/supabase-js";
import { depositPlanFor, site, tuition, type PlanKind } from "@/content/site";
import type { Cohort } from "@/lib/content";
import { renderEmail } from "@/lib/email-template";
import { sendMail } from "@/lib/mail";
import { generatePassword, hashPassword } from "@/lib/password";

export const LOGIN_EMAIL_MAX_ATTEMPTS = 3;
const PAUSES_MS = [500, 1500];

export type LoginEmail = {
  enrollmentId: string;
  to: string;
  replyTo: string;
  cohort: Cohort;
  contactEmail: string;
  name?: string;
  plan: PlanKind;
  username: string;
  cohortLabel: string;
  paidAt: string;
  scheduled?: string | null;
  balance?: number;
  amount?: string;
};

function installmentDate(paidAt: string, scheduled?: string | null) {
  const date = new Date(scheduled ? scheduled + "T12:00:00Z" : paidAt);
  if (!scheduled) date.setUTCDate(date.getUTCDate() + 42);
  return date.toLocaleDateString("en-US", { dateStyle: "long", timeZone: scheduled ? "UTC" : "America/New_York" });
}

// The SQL claim checks the cohort gate and excludes already sent or signed-in students.
// Missing migrations and database errors must never fall through to a send.
export async function sendLoginEmail(o: LoginEmail, previousFailures = 0): Promise<"sent" | "held" | "failed"> {
  try {
    const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const password = generatePassword();
    const { data: claim, error } = await db.rpc("claim_welcome_email", {
      student_id: o.enrollmentId, cohort_name: o.cohortLabel, new_hash: hashPassword(password),
    });
    if (error) throw error;
    if (!claim) return "held";

    const message = { to: o.to, replyTo: o.replyTo, ...welcomeEmail({ ...o, password }) };
    let failures = previousFailures;
    let sent = false;
    for (let attempt = 0; attempt < LOGIN_EMAIL_MAX_ATTEMPTS; attempt++) {
      const gate = await db.from("welcome_email_controls").select("enabled").eq("cohort", o.cohortLabel).maybeSingle();
      if (gate.error || !gate.data?.enabled) break;
      try {
        await sendMail(message, "welcome-" + claim);
        sent = true;
        break;
      } catch {
        failures++;
        if (PAUSES_MS[attempt]) await new Promise(r => setTimeout(r, PAUSES_MS[attempt]));
      }
    }
    const saved = await db.from("enrollments").update({
      login_claim_id: null, login_claimed_at: null, login_email_attempts: failures,
      login_email_error: sent ? null : failures ? "Welcome email could not be sent." : null,
      ...(sent ? { login_sent_at: new Date().toISOString() } : {}),
    }).eq("id", o.enrollmentId).eq("login_claim_id", claim).select("id").single();
    if (saved.error) throw saved.error;
    return sent ? "sent" : failures ? "failed" : "held";
  } catch {
    console.error("[login-email] Check welcome email configuration or delivery state", o.enrollmentId);
    return "held";
  }
}

// "$1,500.00 deposit (non-refundable). Your 2 remaining payments of $2,000.00 are scheduled for May 1 and May 29."
function depositLine(o: PaymentSummary, amount: string, usd: (n: number) => string) {
  const d = depositPlanFor(Number(o.amount), o.balance);
  const remaining = o.balance ?? d.installment * d.payments;
  if (remaining <= 0) return `${amount} (paid in full)`;
  const first = new Date(o.scheduled ? o.scheduled + "T12:00:00Z" : o.paidAt);
  if (!o.scheduled) first.setUTCDate(first.getUTCDate() + d.everyWeeks * 7);
  const left = Math.round(remaining / d.installment);
  const dates = Array.from({ length: left }, (_, i) => {
    const day = new Date(first);
    day.setUTCDate(day.getUTCDate() + (d.payments - left + i) * d.everyWeeks * 7);
    return day.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  });
  return left === d.payments
    ? `${amount} deposit (non-refundable). Your ${left} remaining payments of ${usd(d.installment)} are scheduled for ${dates.join(" and ")}.`
    : `${amount} paid so far. Your last payment of ${usd(d.installment)} is scheduled for ${dates[0]}.`;
}

export type PaymentSummary = Pick<LoginEmail, "plan" | "paidAt" | "scheduled" | "balance" | "amount">;

/** "$2,400.00 (payment plan, instalment 1 of 2). Your second payment ..." */
export function paymentLine(o: PaymentSummary) {
  const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  const amount = usd(Number(o.amount ?? (o.plan === "plan" ? tuition.planInstallment
    : o.plan === "deposit" ? tuition.depositPlans[0].first : tuition.full)));
  return o.plan === "deposit" ? depositLine(o, amount, usd)
    : o.plan === "plan" && o.balance !== 0
      ? `${amount} (payment plan, instalment 1 of ${tuition.planPayments}). Your second payment of ${usd(o.balance ?? Number(o.amount))} is scheduled for ${installmentDate(o.paidAt, o.scheduled)}.`
      : `${amount} (paid in full)`;
}

function welcomeEmail(o: LoginEmail & { password: string }) {
  const { cohort } = o;
  const first = o.name?.trim().split(/\s+/)[0];
  const starts = new Date(`${cohort.trainingStarts}T12:00:00Z`).toLocaleDateString("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  });
  const payment = paymentLine(o);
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
