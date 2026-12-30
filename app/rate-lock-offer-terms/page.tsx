import type { Metadata } from "next";
import { LegalSection } from "@/components/Legal";

// Linked only from the deposit option on the checkout page: not in the site navigation,
// and kept out of search results.
export const metadata: Metadata = {
  title: "Rate-Lock Offer Terms | Regal Cyber Academy",
  robots: { index: false, follow: false },
};

export default function RateLockTermsPage() {
  const email = <a href="mailto:admin@regalcyberacademy.com">admin@regalcyberacademy.com</a>;
  return (
    <main id="top" className="legal">
      <div className="wrap">
        <p className="kicker">Legal</p>
        <h1>Rate-Lock Offer Terms</h1>
        <p className="meta">Last updated: December 31, 2026</p>

        <div className="notice">
          <p>
            These terms apply when you pay a Rate-Lock Deposit to Tzedek Consulting, doing business as Regal Cyber
            Academy. They are in addition to our <a href="/terms">Terms and Conditions</a>, which also apply. If the two
            conflict, these terms control for this offer.
          </p>
        </div>

        <div className="faq-list legal-list">
          <LegalSection title="1. Your offer details" open>
            <p>
              Your cohort, class start date, offer deadline, program price, payment amounts and payment schedule are shown
              on the payment page before you pay. They are part of these terms.
            </p>
          </LegalSection>
          <LegalSection title="2. Locking in your price" open>
            <p>
              Pay the deposit shown on the payment page before the offer deadline to lock in the program price shown. The deposit is credited
              toward that price.
            </p>
          </LegalSection>
          <LegalSection title="3. Non-refundable deposit" open>
            <p>
              The deposit is non-refundable once paid, even if you withdraw before class starts or during the 7-day
              refund window. The only exceptions are if we cancel your cohort before it starts or if the law requires a
              refund.
            </p>
          </LegalSection>
          <LegalSection title="4. Remaining payments" open>
            <p>
              Your 8-week payment period starts on the day you pay your deposit. The remaining balance is due in the
              amounts and at the intervals shown on the payment page, counted from that day. We will email you your exact
              payment dates after you pay your deposit.
            </p>
            <p>
              You authorize us to charge your saved card on those dates. This schedule replaces the two-payment plan
              schedule. Our <a href="/terms">Terms and Conditions</a> on failed or late payments apply.
            </p>
          </LegalSection>
          <LegalSection title="5. Withdrawals and other refunds" open>
            <p>
              If you request a refund no later than 7 days after the first day of class, we will refund your payments
              other than the deposit and cancel your remaining payments.
            </p>
            <p>
              After that, all payments are non-refundable. If you withdraw, notify us in writing before your next payment
              date, or that payment will be charged as scheduled.
            </p>
          </LegalSection>
          <LegalSection title="6. Cohort changes" open>
            <p>
              If we reschedule your cohort, your deposit and locked-in price move to the new date. If we approve your
              transfer to another cohort, they transfer once. Your payment schedule stays the same unless we email you new
              dates before charging your card.
            </p>
          </LegalSection>
          <LegalSection title="7. Questions" open>
            <p>Email {email}.</p>
          </LegalSection>
        </div>
      </div>
    </main>
  );
}
