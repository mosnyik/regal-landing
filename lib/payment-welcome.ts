import "server-only";
import type { PlanKind } from "@/content/site";
import type { Cohort } from "@/lib/content";
import { renderEmail } from "@/lib/email-template";
import { paymentLine } from "@/lib/login-email";
import { sendMail } from "@/lib/mail";

/**
 * Sent as soon as a payment is recorded. It confirms the payment and welcomes
 * the student, but holds NO login details: staff send those later (Academy
 * staff area, Students, "Release logins"), once the cohort is ready.
 */
export async function sendPaymentWelcome(o: {
  enrollmentId: string;
  to: string;
  replyTo: string;
  contactEmail: string;
  cohort: Cohort;
  name?: string;
  plan: PlanKind;
  paidAt: string;
  scheduled?: string | null;
  amount?: string;
}): Promise<"sent" | "failed"> {
  const { cohort } = o;
  const first = o.name?.trim().split(/\s+/)[0];
  const starts = new Date(`${cohort.trainingStarts}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  const message = renderEmail({
    subject: `You're in! Welcome to the program${first ? `, ${first}` : ""}`,
    preheader: "Your payment is confirmed. Your joining details follow in the coming weeks.",
    title: `Welcome to Regal Cyber Academy${first ? `, ${first}` : ""}`,
    blocks: [
      { type: "p", text: `Congratulations! Your seat in the ${cohort.name} is officially confirmed. We're glad to have you on board!` },
      {
        type: "details",
        rows: [
          ["Payment", paymentLine(o)],
          ["Training starts", `${starts} and classes are weekly`],
          ["Program", `${cohort.duration}, ${cohort.format.toLowerCase()}`],
        ],
      },
      { type: "heading", text: "What happens next" },
      {
        type: "p",
        text: "In the coming weeks before your start date, we'll email you everything you need to join: your academy portal login and how to get into your first class, so keep an eye out for that email. There's nothing you need to do until then.",
      },
      { type: "p", text: `To make sure it reaches you, add ${o.contactEmail} to your contacts.` },
      { type: "p", text: "Your receipt comes in a separate email." },
      { type: "p", text: `Questions? Reply to this email or write to ${o.contactEmail}.` },
      { type: "p", text: "Coach Debbie" },
    ],
  });
  try {
    await sendMail({ to: o.to, replyTo: o.replyTo, ...message }, "paid-welcome-" + o.enrollmentId);
    return "sent";
  } catch (err) {
    console.error("[payment-welcome] not sent", o.enrollmentId, err);
    return "failed";
  }
}
