import "server-only";
import Stripe from "stripe";
import { tuition, type DepositPlan, type PaymentOption } from "@/content/site";

/**
 * Enrollment payments go through Stripe Payment Links (below). The API client
 * verifies payments and limits website subscriptions to two billing periods.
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

export type TuitionPayment = {
  source: "website" | "systeme_io";
  event: string;
  at: string;
  cents: number;
  currency: string;
  installment: 1 | 2 | 3;
  /** Set for a deposit plan (a deposit now, then 2 equal payments every 4 weeks). */
  plan?: "deposit";
  failed: boolean;
  email: string;
  name?: string | null;
  phone?: string | null;
  enrollmentId?: string;
  session?: string;
  invoice?: string;
  subscription?: string;
  intent?: string;
};

const idOf = (v?: string | { id: string } | null) => typeof v === "string" ? v : v?.id;
const SIX_WEEKS = 42 * 86400;
const DAY = 86400;

/**
 * Deposit plans. Each Stripe Payment Link (created in the Dashboard) holds two
 * items: a one-time deposit and a recurring price every 4 weeks with a 28-day
 * trial, so the deposit is charged today and the 2 equal payments on day 28
 * and day 56. The subscription is then cancelled at day 84 (capDepositPlan).
 *
 * Env, for the plan on sale:
 *   STRIPE_DEPOSIT_LINK      – the Payment Link URL (https://buy.stripe.com/...)
 *   STRIPE_DEPOSIT_PRICE_ID  – price_... of the recurring $2,000 item
 *
 * Both plans are also listed here by their Stripe IDs, so a missing or outdated
 * env never stops a payment from being recorded or capped. First match wins.
 */
const DEPOSIT_PLANS: { priceId?: string; link?: string; terms: DepositPlan }[] = [
  // $1,000, then 2 x $2,500 (earlier offer)
  {
    priceId: "price_1UpusIIA6UDhSXOszdCvuTmr",
    link: "https://buy.stripe.com/7sY6oI15Acl5dUi8rPaVa03",
    terms: tuition.depositPlans[1],
  },
  // $1,500, then 2 x $2,000 (on sale)
  {
    priceId: "price_1UsW0RIA6UDhSXOs07E05l0z",
    link: "https://buy.stripe.com/aFacN63dIacX6rQ6jHaVa04",
    terms: tuition.depositPlans[0],
  },
  {
    priceId: process.env.STRIPE_DEPOSIT_PRICE_ID?.trim(),
    link: process.env.STRIPE_DEPOSIT_LINK?.trim(),
    terms: tuition.depositPlans[0],
  },
];

const DEPOSIT_AMOUNTS = tuition.depositPlans.flatMap(d => [d.first * 100, d.installment * 100]);

/** The deposit plan a subscription belongs to, or null when it is something else. */
function depositPlanOf(sub: Stripe.Subscription) {
  const items = sub.items.data;
  return items.length === 1 ? DEPOSIT_PLANS.find(plan => plan.priceId === items[0].price.id) ?? null : null;
}

/** True when the checkout came from a deposit Payment Link (a given one, or any). */
async function depositLink(session: Stripe.Checkout.Session, expected?: string) {
  if (!session.payment_link) return false;
  const link = typeof session.payment_link === "string"
    ? await stripe().paymentLinks.retrieve(session.payment_link) : session.payment_link;
  return expected ? link.url === expected : DEPOSIT_PLANS.some(plan => plan.link === link.url);
}

async function capDepositPlan(sub: Stripe.Subscription) {
  if (sub.status === "canceled" || sub.status === "incomplete_expired") return;
  const d = depositPlanOf(sub)?.terms;
  if (!d) throw new Error("Unknown deposit subscription price: " + sub.id);
  const item = sub.items.data[0];
  const recurring = item.price.recurring;
  const period = d.everyWeeks * 7 * DAY;
  if (item.quantity !== 1 || item.price.currency !== "usd" ||
      item.price.unit_amount !== d.installment * 100 || !sub.trial_end || sub.schedule ||
      sub.collection_method !== "charge_automatically" ||
      !((recurring?.interval === "week" && recurring.interval_count === d.everyWeeks) ||
        (recurring?.interval === "day" && recurring.interval_count === d.everyWeeks * 7))) {
    throw new Error("Unexpected deposit subscription terms: " + sub.id);
  }
  // Trial ends at the first equal payment; stop after the second, before a third.
  const cutoff = sub.trial_end + d.payments * period;
  if (sub.cancel_at === cutoff) return;
  if (sub.cancel_at || sub.cancel_at_period_end || cutoff <= Date.now() / 1000) {
    throw new Error("Review existing cancellation or overdue deposit subscription: " + sub.id);
  }
  const updated = await stripe().subscriptions.update(sub.id,
    { cancel_at: cutoff, proration_behavior: "none" },
    { idempotencyKey: "regal-deposit-payments-" + sub.id + "-" + cutoff });
  if (updated.cancel_at !== cutoff) throw new Error("Cancellation not confirmed: " + sub.id);
}

/** A deposit-plan invoice: the deposit (instalment 1) or one of the 2 equal payments. */
async function depositInvoice(event: Stripe.Event, invoice: Stripe.Invoice, sub: Stripe.Subscription,
  base: { event: string; at: string; failed: boolean }, failed: boolean): Promise<TuitionPayment | null> {
  const plan = depositPlanOf(sub);
  if (!plan) throw new Error("Unknown deposit subscription price: " + sub.id);
  const d = plan.terms;
  if (!sub.trial_end) throw new Error("Deposit subscription without trial: " + sub.id);
  const first = invoice.billing_reason === "subscription_create";
  if (!first && invoice.billing_reason !== "subscription_cycle") return null;
  const cents = failed ? invoice.amount_due : invoice.amount_paid;
  if (cents !== (first ? d.first : d.installment) * 100) {
    throw new Error("Unexpected deposit invoice amount: " + invoice.id);
  }
  let installment: 1 | 2 | 3 = 1;
  if (!first) {
    const line = invoice.lines.data.find(l => l.amount === d.installment * 100);
    const start = line?.period.start;
    const n = start == null ? NaN : Math.round((start - sub.trial_end) / (d.everyWeeks * 7 * DAY));
    if (n !== 0 && n !== 1) throw new Error("Deposit invoice outside the 2 payments: " + invoice.id);
    installment = n === 0 ? 2 : 3;
  }
  const session = (await stripe().checkout.sessions.list({ subscription: sub.id, limit: 1 })).data[0];
  if (!session) {
    if (first && !failed && event.created > Date.now() / 1000 - 300) {
      throw new Error("Waiting for checkout session: " + sub.id);
    }
    if (first) return null;
  } else if (!(await depositLink(session, plan.link))) {
    return null;
  }
  if (first) await capDepositPlan(sub);
  const paid = invoice.payments?.data.find(payment => payment.status === "paid");
  return { ...base, failed, source: "website", plan: "deposit", subscription: sub.id,
    invoice: invoice.id, session: session?.id,
    intent: paid?.payment.payment_intent ? idOf(paid.payment.payment_intent) : undefined,
    cents, currency: invoice.currency, installment,
    email: session?.customer_details?.email || invoice.customer_email || "",
    name: session?.customer_details?.name || invoice.customer_name,
    phone: session?.customer_details?.phone || invoice.customer_phone };
}

// Optional overrides let a sandbox use its own Payment Links. Never trust
// client_reference_id, email or a matching amount as proof of the product.
async function websiteLink(session: Stripe.Checkout.Session, plan: PaymentOption) {
  if (!session.payment_link) return false;
  const link = typeof session.payment_link === "string"
    ? await stripe().paymentLinks.retrieve(session.payment_link) : session.payment_link;
  const expected = plan === "full" ? process.env.STRIPE_WEBSITE_FULL_LINK : process.env.STRIPE_WEBSITE_PLAN_LINK;
  return link.url === (expected || PAYMENT_LINKS[plan]);
}

// A direct Systeme.io PaymentIntent may have no Stripe Price. Only accept
// an exact, server-side metadata identifier confirmed on the account.
function systemeTag(metadata: Stripe.Metadata | null | undefined, plan: PaymentOption) {
  const key = process.env.STRIPE_SYSTEME_METADATA_KEY;
  const expected = plan === "full" ? process.env.STRIPE_SYSTEME_FULL_VALUE : process.env.STRIPE_SYSTEME_PLAN_VALUE;
  return !!key && !!expected && metadata?.[key] === expected;
}

// Systeme.io can send an untagged PaymentIntent with the offer in its description.
function systemeFullOffer(pi: Stripe.PaymentIntent): boolean {
  const application = process.env.STRIPE_SYSTEME_APPLICATION_ID?.trim();
  if (!application || idOf(pi.application) !== application) return false;

  const offerId = /^Payment for offer #([0-9]+)(?=\s|$)/i.exec(pi.description ?? "")?.[1];
  if (!offerId) return false;

  return (process.env.STRIPE_SYSTEME_FULL_OFFER_IDS ?? "")
    .split(",")
    .some(id => id.trim() === offerId);
}

async function capWebsitePlan(sub: Stripe.Subscription) {
  if (sub.status === "canceled" || sub.status === "incomplete_expired") return;
  const item = sub.items.data[0];
  const recurring = item?.price.recurring;
  if (sub.items.data.length !== 1 || item.quantity !== 1 || item.price.currency !== "usd" ||
      item.price.unit_amount !== tuition.planInstallment * 100 || sub.trial_end || sub.schedule ||
      sub.collection_method !== "charge_automatically" ||
      !((recurring?.interval === "week" && recurring.interval_count === 6) ||
        (recurring?.interval === "day" && recurring.interval_count === 42))) {
    throw new Error("Unexpected website subscription terms: " + sub.id);
  }
  // Anchor to signup, never to delivery time or the current renewal.
  const cutoff = sub.billing_cycle_anchor + 2 * SIX_WEEKS;
  if (sub.cancel_at === cutoff) return;
  if (sub.cancel_at || sub.cancel_at_period_end || cutoff <= Date.now() / 1000) {
    throw new Error("Review existing cancellation or overdue subscription: " + sub.id);
  }
  const updated = await stripe().subscriptions.update(sub.id,
    { cancel_at: cutoff, proration_behavior: "none" },
    { idempotencyKey: "regal-two-payments-" + sub.id + "-" + cutoff });
  if (updated.cancel_at !== cutoff) throw new Error("Cancellation not confirmed: " + sub.id);
}

export async function tuitionPayment(event: Stripe.Event): Promise<TuitionPayment | null> {
  const base = { event: event.id, at: new Date(event.created * 1000).toISOString(), failed: false };
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object;
    if (s.mode === "subscription") {
      const sub = idOf(s.subscription);
      if (sub && await websiteLink(s, "plan")) await capWebsitePlan(await stripe().subscriptions.retrieve(sub));
      else if (sub && await depositLink(s)) await capDepositPlan(await stripe().subscriptions.retrieve(sub));
      return null; // Only invoices credit subscriptions, including installment one.
    }
    if (s.mode !== "payment" || s.payment_status !== "paid" || s.currency !== "usd") return null;
    const intent = idOf(s.payment_intent);
    const website = await websiteLink(s, "full");
    if (!website) {
      if (s.amount_total !== 450000) return null;
      const price = process.env.STRIPE_SYSTEME_FULL_PRICE_ID;
      if (!systemeTag(s.metadata, "full") && !(price && (await stripe().checkout.sessions
        .listLineItems(s.id)).data.some(line => line.price?.id === price))) return null;
    }
    if (!intent || s.amount_total !== (website ? tuition.full * 100 : 450000)) {
      throw new Error("Unexpected full tuition checkout: " + s.id);
    }
    return { ...base, source: website ? "website" : "systeme_io", session: s.id, intent,
      cents: s.amount_total, currency: s.currency, installment: 1,
      enrollmentId: website ? parsePaymentReference(s.client_reference_id)?.enrollmentId : undefined,
      email: s.customer_details?.email || s.customer_email || "", name: s.customer_details?.name,
      phone: s.customer_details?.phone };
  }

  if (event.type === "payment_intent.succeeded") {
    const pi = event.data.object;
    if (pi.currency !== "usd" || pi.amount_received !== 450000) return null;
    if (!systemeTag(pi.metadata, "full") && !systemeFullOffer(pi)) {
      console.warn("[stripe:webhook] Unmatched $4500 intent; check Systeme.io identifiers", pi.id);
      return null;
    }
    const charge = typeof pi.latest_charge === "string"
      ? await stripe().charges.retrieve(pi.latest_charge) : pi.latest_charge;
    const details = charge?.billing_details;
    const customer = pi.customer && (typeof pi.customer === "string"
      ? await stripe().customers.retrieve(pi.customer) : pi.customer);
    const contact = customer && !customer.deleted ? customer : null;
    return { ...base, source: "systeme_io", intent: pi.id, cents: pi.amount_received,
      currency: pi.currency, installment: 1, email: contact?.email || pi.receipt_email || details?.email || "",
      name: contact?.name || details?.name, phone: contact?.phone || details?.phone };
  }

  if (event.type !== "invoice.payment_succeeded" && event.type !== "invoice.payment_failed") return null;
  const failed = event.type === "invoice.payment_failed";
  const snapshot = event.data.object;
  if (snapshot.currency !== "usd") return null;
  if (DEPOSIT_AMOUNTS.includes(snapshot.amount_due)) {
    const invoice = await stripe().invoices.retrieve(snapshot.id);
    const subId = idOf(invoice.parent?.subscription_details?.subscription);
    if (subId && invoice.currency === "usd" && !(failed && invoice.status === "paid") && (failed || invoice.status === "paid")) {
      const sub = await stripe().subscriptions.retrieve(subId);
      if (depositPlanOf(sub)) return depositInvoice(event, invoice, sub, base, failed);
    }
  }
  if (![300000, 240000].includes(snapshot.amount_due)) return null;
  // Read through the SDK so older endpoint snapshot formats also work.
  const invoice = await stripe().invoices.retrieve(snapshot.id);
  const subscription = idOf(invoice.parent?.subscription_details?.subscription);
  if (!subscription || (failed && invoice.status === "paid") || (!failed && invoice.status !== "paid")) return null;
  const first = invoice.billing_reason === "subscription_create";
  if (!first && invoice.billing_reason !== "subscription_cycle") return null;
  const cents = failed ? invoice.amount_due : invoice.amount_paid;
  if (cents !== snapshot.amount_due || invoice.lines.data.length !== 1 || invoice.lines.has_more) return null;
  const line = invoice.lines.data[0];
  const sub = await stripe().subscriptions.retrieve(subscription);
  let session: Stripe.Checkout.Session | undefined;
  const website = cents === tuition.planInstallment * 100;
  if (website) {
    session = (await stripe().checkout.sessions.list({ subscription, limit: 1 })).data[0];
    if (!session) {
      // The initial invoice may arrive before the Checkout Session is visible.
      if (first && !failed && event.created > Date.now() / 1000 - 300) {
        throw new Error("Waiting for checkout session: " + subscription);
      }
      return null;
    }
    if (!(await websiteLink(session, "plan"))) return null;
    await capWebsitePlan(sub);
  } else {
    const price = process.env.STRIPE_SYSTEME_PLAN_PRICE_ID;
    const knownPrice = price && idOf(line.pricing?.price_details?.price) === price;
    if (!knownPrice && !systemeTag(sub.metadata, "plan") && !systemeTag(invoice.metadata, "plan")) {
      console.warn("[stripe:webhook] Unmatched $2400 invoice; check Systeme.io identifiers", invoice.id);
      return null;
    }
  }
  const paid = invoice.payments?.data.find(payment => payment.status === "paid");
  return { ...base, failed, source: website ? "website" : "systeme_io", subscription,
    invoice: invoice.id, session: session?.id, intent: paid?.payment.payment_intent ? idOf(paid.payment.payment_intent) : undefined,
    enrollmentId: parsePaymentReference(session?.client_reference_id)?.enrollmentId,
    cents, currency: invoice.currency, installment: first ? 1 : 2,
    email: session?.customer_details?.email || invoice.customer_email || "",
    name: session?.customer_details?.name || invoice.customer_name,
    phone: session?.customer_details?.phone || invoice.customer_phone };
}
