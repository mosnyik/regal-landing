import type { Metadata } from "next";
import { getContent } from "@/lib/content";
import { LegalSection } from "@/components/Legal";

export const metadata: Metadata = { title: "Terms and Conditions | Regal Cyber Academy" };

export default async function TermsPage() {
  const { contact } = await getContent();
  const email = <a href={`mailto:${contact.contactEmail}`}>{contact.contactEmail}</a>;
  return (
    <main id="top" className="legal">
      <div className="wrap">
        <p className="kicker">Legal</p>
        <h1>Terms and Conditions</h1>
        <p className="meta">Effective date: November 1, 2026 · Last updated: December 23, 2026</p>

        <div className="notice">
          <p>
            <strong>Key points.</strong> If you choose the two-payment plan, you authorize us to keep your card on
            file and charge your second payment automatically 6 weeks after your first payment.
          </p>
          <p>
            You may request a full refund within 7 days after the first day of class. After that, payments already
            made are final and non-refundable. Payment-plan students who withdraw and notify us in writing before
            their second payment date will not be charged the second payment.
          </p>
        </div>

        <div className="faq-list legal-list">
          <LegalSection title="1. Agreement to these Terms" open>
            <p>
              These Terms and Conditions (&quot;Terms&quot;) govern your use of the websites, webinars, training programs,
              and related services (the &quot;Services&quot;) offered by Tzedek Consulting, doing business as Regal Cyber
              Academy (&quot;Regal Cyber Academy,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;). These
              include www.regalcyberacademy.com and webinar.regalcyberacademy.com.
            </p>
            <p>
              By registering for a webinar, enrolling in a program, making a payment, or otherwise using the Services, you
              agree to these Terms and to our <a href="/privacy">Privacy Policy</a>. If you do not agree, please do not
              use the Services.
            </p>
          </LegalSection>
          <LegalSection title="2. Payments and payment plans">
            <h3>Payment processing</h3>
            <p>
              All payments are handled securely by a third-party payment processor. We do not see or store your full card
              number. Tuition and available payment options are shown at the time of enrollment. Your seat in a cohort is
              confirmed once your first payment is successfully processed.
            </p>
            <h3>Pay in full</h3>
            <p>If you choose to pay in full, the full tuition is charged at enrollment.</p>
            <h3>Two-payment plan</h3>
            <p>If you choose the two-payment plan:</p>
            <ul>
              <li>Your first payment is charged at enrollment.</li>
              <li>Your second payment is due 6 weeks after your first payment.</li>
              <li>The total cost of the payment plan may be higher than the pay-in-full price.</li>
            </ul>
            <h3>Card-on-file authorization</h3>
            <p>
              By choosing the two-payment plan, you authorize Regal Cyber Academy, through our payment processor, to
              securely save the card or payment method you use at enrollment. You also authorize us to automatically
              charge your second payment to that payment method on its due date, without asking for further approval.
              This authorization stays in effect until your plan is paid in full. We will email you a receipt for each
              payment.
            </p>
            <p>
              A payment plan is a commitment to pay the full program price. It is not a month-to-month subscription, and
              you cannot cancel the remaining payment except as described in Section 3.
            </p>
            <h3>Updating your payment method</h3>
            <p>
              If your card expires or changes, you are responsible for giving us an updated payment method before your
              second payment is due. To update it, email {email}.
            </p>
            <h3>Failed or late payments</h3>
            <p>
              If your second payment fails, we may retry the charge and will notify you by email. If the payment is still
              not received, we may pause your access to live classes, recordings, and program materials until your
              balance is paid. If the balance remains unpaid, we may end your enrollment, and payments already made will
              not be refunded.
            </p>
            <h3>Billing questions and chargebacks</h3>
            <p>
              If you have a question or concern about a charge, please contact us first at {email} so we can resolve it.
              You agree not to file a chargeback or payment dispute for a charge you authorized under these Terms. If you
              file a dispute, we may suspend your access while it is reviewed, and we may provide these Terms and your
              enrollment records to the payment processor as evidence.
            </p>
          </LegalSection>
          <LegalSection title="3. Refunds and cancellations">
            <h3>7-day refund window</h3>
            <p>
              You may request a full refund of the payments you have made within 7 days after the first day of class. To
              request a refund, email {email} within that window with the subject line &quot;Refund Request.&quot; If you
              are on the two-payment plan and receive a refund within this window, your second payment will be canceled.
            </p>
            <h3>After the refund window</h3>
            <p>
              After the 7-day window ends, payments already made are final and non-refundable. If you are on the
              two-payment plan and withdraw from the program, you must notify us in writing at {email} before your second
              payment date, and your second payment will be canceled. If we do not receive written notice before that
              date, the second payment will be charged as scheduled.
            </p>
            <h3>Transferring to a future cohort</h3>
            <p>
              If you are unable to attend or complete the cohort you paid for, you may request a one-time transfer to the
              next available cohort. Transfers are subject to our approval and to seat availability. To request one, email{" "}
              {email} with the subject line &quot;Cohort Transfer Request.&quot;
            </p>
            <p>
              Only one transfer is allowed per enrollment. A transfer does not restart the refund window, and any
              remaining payment-plan balance is still due on its original schedule.
            </p>
            <h3>Free webinars</h3>
            <p>Our webinars are free, so no refund applies. We may reschedule or cancel a webinar at any time.</p>
            <h3>If we cancel or reschedule a cohort</h3>
            <p>
              If we cancel a cohort before it starts, you may choose a full refund or a seat in a future cohort. If we
              reschedule class dates, we will notify you by email as early as possible.
            </p>
          </LegalSection>
          <LegalSection title="4. Promotional offers">
            <p>
              From time to time, we may offer promotions with additional terms, including non-refundable deposits. Those
              terms will be shown to you before you pay. If they conflict with these Terms, including the 7-day refund
              window in Section 3, the promotional terms control for that offer.
            </p>
          </LegalSection>
          <LegalSection title="5. Educational services and no guarantees">
            <p>
              Our Services are for educational purposes. We work hard to prepare you for Governance, Risk and Compliance
              (GRC) roles, but we do not guarantee employment, interviews, salary, certification, or any specific result.
              Your outcome depends on your own effort, experience, and the job market, along with other factors outside
              our control.
            </p>
            <p>
              Nothing in our Services is legal, financial, or professional compliance advice for any specific
              organization.
            </p>
          </LegalSection>
          <LegalSection title="6. Intellectual property and license">
            <p>
              All program content, including class materials, slides, labs, templates, recordings, and webinar content, is
              owned by Tzedek Consulting or its licensors and is protected by copyright and other laws.
            </p>
            <p>
              When you enroll, you receive a limited, personal, non-transferable license to use the materials for your own
              learning. You may not copy, share, sell, publish, record, or redistribute any materials, or use them to
              create a competing course or service, without our written permission. Work you create for your capstone
              remains yours, but you may not include our proprietary materials when you share it publicly.
            </p>
          </LegalSection>
          <LegalSection title="7. Live online classes and recordings">
            <p>
              Our classes and webinars are delivered live online. You are responsible for having a reliable internet
              connection, a suitable device, and access to the video platform we use.
            </p>
            <p>
              Sessions may be recorded for student review. When you join, your name, video, voice, and chat messages may
              be visible to others and may appear in recordings. You may keep your camera off or change your display name.
              Missing a live class does not entitle you to a refund. Recordings, when available, are provided for your
              convenience.
            </p>
          </LegalSection>
          <LegalSection title="8. User conduct and account access">
            <p>You agree not to:</p>
            <ul>
              <li>share your login details, class links, or recordings with anyone else</li>
              <li>record sessions yourself or download, scrape, or copy materials</li>
              <li>harass, threaten, or disrespect instructors or other students</li>
              <li>disrupt classes or use the Services for any unlawful purpose</li>
            </ul>
            <p>If you violate these rules, we may suspend or end your access without a refund.</p>
          </LegalSection>
          <LegalSection title="9. Third-party platforms and links">
            <p>
              We use third-party services for payments, video classes, website hosting, email, and scheduling. Your use of
              those services may also be governed by their own terms. We are not responsible for outages, errors, or
              actions of third-party platforms, or for the content of any external sites we link to.
            </p>
          </LegalSection>
          <LegalSection title="10. Disclaimers and limitation of liability">
            <p>
              The Services are provided &quot;as is&quot; and &quot;as available,&quot; without warranties of any kind, to
              the fullest extent the law allows.
            </p>
            <p>
              To the fullest extent the law allows, Tzedek Consulting and its owners, instructors, and contractors will
              not be liable for any indirect, incidental, or consequential damages arising from your use of the Services.
              Our total liability for any claim will not exceed the amount you actually paid us for the program or service
              that the claim relates to.
            </p>
          </LegalSection>
          <LegalSection title="11. Indemnification">
            <p>
              You agree to indemnify and hold harmless Tzedek Consulting and its owners, instructors, and contractors from
              any claims, losses, or expenses, including reasonable attorney&apos;s fees, that result from your violation
              of these Terms or of anyone else&apos;s rights.
            </p>
          </LegalSection>
          <LegalSection title="12. Governing law and general terms">
            <p>
              These Terms are governed by the laws of the State of Georgia and applicable United States law. Any dispute
              arising from these Terms or the Services will be brought exclusively in the state or federal courts located
              in Gwinnett County, Georgia, and you consent to the jurisdiction of those courts.
            </p>
            <p>
              We may update these Terms from time to time by posting a new version on this page with an updated date. The
              Terms in effect when you enrolled continue to apply to your payment plan and refund rights for that
              enrollment. If any part of these Terms is found unenforceable, the rest remains in effect. These Terms and
              our Privacy Policy are the entire agreement between you and us about the Services.
            </p>
          </LegalSection>
          <LegalSection title="13. Contact us">
            <p>If you have questions about these Terms, contact us:</p>
            <p>
              Tzedek Consulting, doing business as Regal Cyber Academy
              <br />
              Email: {email}
              <br />
              Website: <a href="https://www.regalcyberacademy.com">www.regalcyberacademy.com</a>
            </p>
          </LegalSection>
        </div>
      </div>
    </main>
  );
}
