import "server-only";
import Stripe from "stripe";
import type { PaymentOption } from "@/content/site";

/**
 * Stripe Checkout for enrollment payments.
 *
 * Env:
 *   STRIPE_SECRET_KEY      – sk_live_… / sk_test_…
 *   STRIPE_PLAN_PRICE_ID   – price_… for ONE payment-plan instalment (e.g. $3,000, USD). The
 *                            card is saved so the second instalment can be charged at week 6.
 *   STRIPE_PRICE_ID        – price_… for the cohort tuition (create it in the Stripe Dashboard, USD)
 *   STRIPE_WEBHOOK_SECRET  – whsec_… from the webhook endpoint pointing at /api/stripe/webhook
 *   SITE_URL               – e.g. https://regalcyberacademy.com (used for success/cancel URLs)
 */

let client: Stripe | null = null;

export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(key);
  return client;
}

function priceId(plan: PaymentOption) {
  return plan === "plan" ? process.env.STRIPE_PLAN_PRICE_ID : process.env.STRIPE_PRICE_ID;
}

export function isStripeConfigured(plan: PaymentOption = "full") {
  return Boolean(process.env.STRIPE_SECRET_KEY && priceId(plan));
}

function siteUrl() {
  return (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export async function createEnrollmentCheckout(opts: {
  enrollmentId: string;
  email: string;
  fullName: string;
  cohort: string;
  plan: PaymentOption;
}) {
  const isPlan = opts.plan === "plan";
  const metadata = { enrollmentId: opts.enrollmentId, cohort: opts.cohort, paymentPlan: opts.plan };
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    line_items: [{ price: priceId(opts.plan)!, quantity: 1 }],
    customer_email: opts.email,
    client_reference_id: opts.enrollmentId,
    metadata: { ...metadata, fullName: opts.fullName },
    // Payment plan: keep a Customer and save the card so instalment 2 can be
    // charged from the Stripe Dashboard at week 6.
    ...(isPlan && { customer_creation: "always" as const }),
    payment_intent_data: {
      description: `Regal Cyber Academy: ${opts.cohort}${isPlan ? " (payment plan, instalment 1)" : ""}`,
      metadata,
      ...(isPlan && { setup_future_usage: "off_session" as const }),
    },
    allow_promotion_codes: true,
    success_url: `${siteUrl()}/enroll/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl()}/?payment=cancelled#enroll`,
  });
  if (!session.url) throw new Error("Stripe did not return a Checkout URL");
  return session;
}
