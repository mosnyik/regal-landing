import "server-only";

/**
 * Lightweight spam protection, no third-party service required:
 *  1. Honeypot field ("hp_leave_blank") hidden from humans.
 *  2. Minimum fill time — bots submit instantly.
 *  3. Per-IP rate limit (in-memory, per server instance).
 *
 * For stronger protection, add Cloudflare Turnstile or hCaptcha and verify the
 * token here.
 */

const MIN_FILL_MS = 2500;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 8;

const hits = new Map<string, number[]>();

export type SpamCheck =
  | { ok: true }
  | { ok: false; silent: true }
  | { ok: false; silent: false; message: string };

export function checkSpam(fd: FormData, ip: string): SpamCheck {
  const honeypot = fd.get("hp_leave_blank");
  if (typeof honeypot === "string" && honeypot.length > 0) {
    // Pretend success so bots don't learn anything.
    return { ok: false, silent: true };
  }

  // Too fast is often a real person using browser autofill, so ask them to
  // resubmit (by then enough time has passed) instead of faking success.
  const startedAt = Number(fd.get("form_started"));
  if (!Number.isFinite(startedAt) || Date.now() - startedAt < MIN_FILL_MS) {
    return { ok: false, silent: false, message: "Please check your details and submit again." };
  }

  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    return { ok: false, silent: false, message: "Too many submissions. Please try again later." };
  }
  recent.push(now);
  hits.set(ip, recent);

  return { ok: true };
}
