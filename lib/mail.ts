import "server-only";

/* Never print recipient data, credentials or email contents in logs. */

type Mail = { to: string; subject: string; text: string; html?: string; replyTo?: string };

/** Send an email; pass a renderEmail() result to get the branded HTML + text versions. */
export async function sendMail({ to, subject, text, html, replyTo }: Mail, idempotencyKey?: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key || process.env.MAIL_DRY_RUN === "1") {
    throw new Error("Email delivery is disabled or not configured.");
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: `Bearer ${key}`,
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM ?? "Regal Cyber Academy <onboarding@resend.dev>",
      to: [to],
      subject,
      text,
      ...(html ? { html } : {}),
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });

  if (!res.ok) {
    throw new Error(`Mail send failed: ${res.status}`);
  }
}
