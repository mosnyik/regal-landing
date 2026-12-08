import "server-only";
import Stripe from "stripe";
import type { PaymentOption } from "@/content/site";

/**
 * Enrollment payments go through Stripe Payment Links (below). The API client
 * is only used to verify webhooks and to confirm payment on the success page.
 *
 * Env:
 *   STRIPE_SECRET_KEY      – sk_live_… / sk_test_… (success page check)
 *   STRIPE_WEBHOOK_SECRET  – whsec_… from the webhook endpoint pointing at /api/stripe/webhook
 */

let client: Stripe | null = null;

export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(key);
  return client;
}

/**
 * Stripe Payment Links (created in the Stripe Dashboard). Enrollment sends the
 * learner here after their details are saved. Keep in sync with `tuition` in
 * content/site.ts.
 */
const PAYMENT_LINKS: Record<PaymentOption, string> = {
  full: "https://buy.stripe.com/9B6cN69C62Kv5nMazXaVa00", // $5,500, pay in full
  plan: "https://buy.stripe.com/bJe00k3dI4SDbMa7nLaVa01", // $3,000, payment-plan instalment 1
};

/**
 * Payment Link URL for one enrollment. `client_reference_id` ("<enrollment id>_<option>")
 * ties the Stripe payment back to the saved student and says which option they
 * chose; nothing about the payment is stored until the webhook confirms it.
 * The email is prefilled so the learner doesn't type it twice.
 */
export function paymentLinkUrl(opts: { plan: PaymentOption; enrollmentId: string; email: string }) {
  const url = new URL(PAYMENT_LINKS[opts.plan]);
  url.searchParams.set("client_reference_id", paymentReference(opts.enrollmentId, opts.plan));
  url.searchParams.set("prefilled_email", opts.email);
  return url.toString();
}

export function paymentReference(enrollmentId: string, plan: PaymentOption) {
  return `${enrollmentId}_${plan}`;
}

const REFERENCE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:_(full|plan))?$/i;

/**
 * Reads a client_reference_id back. Anyone can open a Payment Link with any
 * reference, so anything malformed is ignored (null).
 */
export function parsePaymentReference(ref: string | null | undefined) {
  const m = ref ? REFERENCE.exec(ref) : null;
  return m ? { enrollmentId: m[1].toLowerCase(), plan: (m[2] as PaymentOption | undefined) ?? null } : null;
}
