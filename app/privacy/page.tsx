import type { Metadata } from "next";
import { getContent } from "@/lib/content";
import { LegalSection } from "@/components/Legal";

export const metadata: Metadata = { title: "Privacy Policy | Regal Cyber Academy" };

export default async function PrivacyPage() {
  const { contact } = await getContent();
  const email = <a href={`mailto:${contact.contactEmail}`}>{contact.contactEmail}</a>;
  return (
    <main id="top" className="legal">
      <div className="wrap">
        <p className="kicker">Legal</p>
        <h1>Privacy Policy</h1>
        <p className="meta">Effective date: November 1, 2026 · Last updated: November 1, 2026</p>

        <div className="notice">
          <p>
            <strong>The short version.</strong> We collect the information you give us when you register for a
            webinar, enroll in a program, or contact us. We use it to deliver our training, send you webinar
            reminders by text, and send you emails about our programs. We do not send marketing text messages.
          </p>
          <p>
            <strong>We do not sell your personal information.</strong> We never share your mobile number or
            text-message consent with third parties for their marketing purposes.
          </p>
          <p>
            <strong>You can opt out at any time.</strong> Reply STOP to any text, click &quot;unsubscribe&quot; in any
            email, or write to {email}.
          </p>
        </div>

        <div className="faq-list legal-list">
          <LegalSection title="1. Who we are" open>
            <p>
              Regal Cyber Academy (&quot;Regal Cyber Academy,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) is
              a brand operated by Tzedek Consulting. We offer live, instructor-led training in Governance, Risk and
              Compliance (GRC), along with free educational webinars, career resources, and related services (together,
              the &quot;Services&quot;).
            </p>
            <p>
              This Privacy Policy explains how we collect, use, share, and protect personal information when you visit or
              interact with:
            </p>
            <ul>
              <li>www.regalcyberacademy.com</li>
              <li>webinar.regalcyberacademy.com and its registration pages</li>
              <li>our social media pages, including our Facebook and Instagram pages</li>
              <li>our emails, text messages, live classes, and webinars</li>
            </ul>
            <p>By using our Services, you agree to the practices described in this policy.</p>
          </LegalSection>
          <LegalSection title="2. Information we collect">
            <h3>Information you give us</h3>
            <ul>
              <li>
                <strong>Webinar and lead forms:</strong> your name, email address, and mobile phone number (required to
                register, and used only for webinar text reminders).
              </li>
              <li>
                <strong>Enrollment and payment:</strong> your name, email, phone, billing address, and the program and
                payment plan you choose. A third-party payment processor handles your payment card details. We do not
                store your full card number.
              </li>
              <li>
                <strong>Contact and consultation requests:</strong> anything you send us through our &quot;Talk to
                us&quot; form, by email, by phone, or by direct message on social media.
              </li>
              <li>
                <strong>Student information:</strong> attendance, class participation, assignments, lab and capstone work,
                and any career materials you choose to share with us, such as your resume.
              </li>
            </ul>
            <h3>Information collected automatically</h3>
            <ul>
              <li>
                <strong>Device and usage data:</strong> IP address, browser type, device type, pages viewed, links
                clicked, referring website, and the date and time of your visit.
              </li>
              <li>
                <strong>Cookies and pixels:</strong> small files and code snippets, including the Meta Pixel, that help us
                understand how visitors use our site and measure our advertising. See Section 6.
              </li>
              <li>
                <strong>Email and SMS engagement:</strong> whether a message was delivered, opened, or clicked.
              </li>
            </ul>
            <h3>Information from third parties</h3>
            <p>
              When you interact with our ads or social media pages, platforms such as Meta (Facebook and Instagram) may
              share limited information with us. This can include ad-performance reports or the details you submit
              through a lead form on their platform.
            </p>
          </LegalSection>
          <LegalSection title="3. How we use your information">
            <ul>
              <li>To register you for webinars and send confirmations, reminders, and replay links</li>
              <li>To enroll you in our programs, process payments, and manage payment plans</li>
              <li>To deliver live classes, labs, capstone reviews, and career support</li>
              <li>To respond to your questions and requests</li>
              <li>To send updates about upcoming cohorts, events, and offers, with your consent where the law requires it</li>
              <li>
                To measure and improve our website, content, and advertising, including showing relevant ads to people who
                have visited our site
              </li>
              <li>
                To protect our Services, prevent fraud, and enforce our <a href="/terms">Terms and Conditions</a>
              </li>
              <li>To comply with legal, tax, and accounting obligations</li>
            </ul>
          </LegalSection>
          <LegalSection title="4. Text messages (SMS)">
            <p>
              A mobile phone number is required to register for our webinars. When you provide it, you agree to receive
              text messages about the webinar you registered for, such as your registration confirmation, session
              reminders, and replay links.
            </p>
            <p>
              <strong>We do not send promotional or marketing text messages.</strong> Information about our programs,
              cohorts, and offers is sent by email only.
            </p>
            <p>Message frequency varies. Message and data rates may apply, depending on your mobile carrier and plan.</p>
            <p>
              To opt out, reply <strong>STOP</strong> to any message. You will receive one final message confirming your
              opt-out, and after that you will receive no more texts unless you register again. For help, reply{" "}
              <strong>HELP</strong> or email {email}.
            </p>
            <p>Carriers are not liable for delayed or undelivered messages.</p>
            <p>
              <strong>Your mobile information is not shared.</strong> We will not sell, rent, or share your mobile phone
              number or your text-message opt-in data and consent with any third parties or affiliates for their
              marketing or promotional purposes. Text messaging originator opt-in data and consent will not be shared
              with any third parties. This does not apply to the service providers that help us send messages on our
              behalf, such as our SMS platform. Those providers may use your number only to deliver our messages.
            </p>
          </LegalSection>
          <LegalSection title="5. Email communications">
            <p>
              If you register for a webinar or opt in to our email list, we will send you program-related emails and, if
              you agreed, marketing emails. Every marketing email includes an &quot;unsubscribe&quot; link. If you
              unsubscribe from marketing, we may still send transactional emails about a program you enrolled in or a
              purchase you made.
            </p>
          </LegalSection>
          <LegalSection title="6. Cookies, Meta Pixel and advertising">
            <p>
              We use cookies and similar technologies to run our site, understand how it is used, and measure our
              advertising.
            </p>
            <h3>Meta Pixel</h3>
            <p>
              We use the Meta Pixel on our website and landing pages, and we connect our site to our Facebook and
              Instagram business pages. The Pixel is a piece of code from Meta Platforms, Inc. that records actions you
              take on our site, such as viewing a page or registering for a webinar. We use it to:
            </p>
            <ul>
              <li>measure how well our Facebook and Instagram ads work</li>
              <li>show our ads to people who have visited our site (&quot;retargeting&quot;)</li>
              <li>reach new people who are similar to our audience</li>
            </ul>
            <p>
              Meta may combine this information with other information it has about you, under Meta&apos;s own Privacy
              Policy. We do not use the Pixel to send Meta your payment information.
            </p>
            <h3>Analytics</h3>
            <p>We may use analytics tools to see how visitors find and use our site, which helps us improve it.</p>
            <h3>Your choices</h3>
            <ul>
              <li>
                Change your ad preferences in your Facebook or Instagram account: Settings → Accounts Center → Ad
                preferences.
              </li>
              <li>Block or delete cookies in your browser settings. Some site features may then stop working properly.</li>
              <li>
                Opt out of interest-based ads from many companies at{" "}
                <a href="https://optout.aboutads.info" target="_blank" rel="noopener noreferrer">
                  optout.aboutads.info
                </a>{" "}
                or{" "}
                <a href="https://www.youronlinechoices.eu" target="_blank" rel="noopener noreferrer">
                  youronlinechoices.eu
                </a>
                .
              </li>
              <li>
                We honor Global Privacy Control (GPC) signals as an opt-out of targeted advertising where the law requires
                it.
              </li>
            </ul>
          </LegalSection>
          <LegalSection title="7. How we share information">
            <p>We do not sell your personal information. We share it only as described below:</p>
            <ul>
              <li>
                <strong>Service providers</strong> who work on our behalf and may use your information only to provide
                services to us. These include website and landing-page hosting, payment processing, email and SMS
                delivery, CRM and scheduling, video conferencing for webinars and classes, analytics, and cloud storage.
              </li>
              <li>
                <strong>Advertising platforms</strong> such as Meta, through the Pixel and related tools described in
                Section 6. Some state laws may consider this &quot;sharing&quot; for targeted advertising. You can opt out
                as described in Section 6 and Section 10.
              </li>
              <li>
                <strong>Legal and safety reasons:</strong> when the law requires it, or when we need to protect our
                rights, our users, or others.
              </li>
              <li>
                <strong>Business transfers:</strong> if Tzedek Consulting or the Regal Cyber Academy brand is part of a
                merger, acquisition, or sale of assets.
              </li>
              <li>
                <strong>With your consent:</strong> for any other purpose you agree to. For example, we will share your
                resume with a potential employer only if you ask us to.
              </li>
            </ul>
            <p>
              As explained in Section 4, we never share your mobile number or text-message consent with third parties for
              their marketing.
            </p>
          </LegalSection>
          <LegalSection title="8. Live classes, webinars and recordings">
            <p>
              We may record live webinars and classes so students can review them, and we may use those recordings for
              quality and training purposes. When you join a session, your name, video, voice, and chat messages may be
              visible to others and may be recorded. You can keep your camera off, change your display name, or use
              private chat with the instructor.
            </p>
            <p>We will not use your image, voice, or testimonial in public marketing without your permission.</p>
          </LegalSection>
          <LegalSection title="9. Data retention and security">
            <p>
              We keep personal information only as long as we need it for the purposes described in this policy. That
              includes meeting legal, tax, and accounting requirements, which can mean keeping student and payment
              records for several years. We delete marketing contact records, or make them anonymous, when you
              unsubscribe and we no longer need them. We keep a record of your opt-out so we can honor it.
            </p>
            <p>
              We use reasonable administrative, technical, and physical safeguards, including SSL/TLS encryption on our
              website and access controls on our systems. No method of transmission or storage is 100% secure, so we
              cannot guarantee absolute security.
            </p>
          </LegalSection>
          <LegalSection title="10. Your privacy rights">
            <p>Depending on where you live, you may have the right to:</p>
            <ul>
              <li>know or access the personal information we hold about you</li>
              <li>correct inaccurate information</li>
              <li>delete your personal information</li>
              <li>receive a copy of your information in a portable format</li>
              <li>opt out of targeted advertising, &quot;sale,&quot; or &quot;sharing&quot; of personal information</li>
              <li>withdraw consent at any time, without affecting anything done before you withdrew it</li>
              <li>not be discriminated against for exercising these rights</li>
            </ul>
            <h3>U.S. residents</h3>
            <p>
              Residents of California, Virginia, Colorado, Connecticut, Texas, and other states with consumer privacy laws
              may exercise the rights above to the extent those laws apply to us.
            </p>
            <h3>EEA, UK and other international residents</h3>
            <p>If the GDPR or UK GDPR applies to you, we process your personal information on these legal bases:</p>
            <ul>
              <li>
                <strong>Contract:</strong> to deliver programs you enroll in.
              </li>
              <li>
                <strong>Consent:</strong> for marketing emails, text messages, and non-essential cookies.
              </li>
              <li>
                <strong>Legitimate interests:</strong> to improve and secure our Services.
              </li>
              <li>
                <strong>Legal obligation:</strong> for tax and accounting records.
              </li>
            </ul>
            <p>
              You also have the right to restrict or object to processing and to complain to your local data protection
              authority.
            </p>
            <h3>How to make a request</h3>
            <p>
              Email {email} with the subject line &quot;Privacy Request.&quot; We will verify your identity before acting
              on a request and respond within the time the law requires, usually 30 to 45 days. You may use an authorized
              agent where the law allows. If we deny your request, you may appeal by replying to our decision.
            </p>
          </LegalSection>
          <LegalSection title="11. International visitors">
            <p>
              We are based in the United States, and our service providers may process information in the U.S. and other
              countries. If you access our Services from outside the U.S., your information will be transferred to and
              processed in the U.S. Where the law requires it, we rely on appropriate safeguards for those transfers, such
              as Standard Contractual Clauses.
            </p>
          </LegalSection>
          <LegalSection title="12. Age requirement">
            <p>
              Our Services are designed for adults and are intended for people 18 years of age or older. We do not
              knowingly collect personal information from anyone under 18. If you believe someone under 18 has given us
              personal information, please contact us and we will delete it.
            </p>
          </LegalSection>
          <LegalSection title="13. Changes to this policy">
            <p>
              We may update this Privacy Policy from time to time. When we do, we will post the new version on this page
              and change the &quot;Last updated&quot; date at the top. If we make significant changes, we may also notify
              you by email.
            </p>
          </LegalSection>
          <LegalSection title="14. Contact us">
            <p>If you have questions about this Privacy Policy or how we handle your information, contact us:</p>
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
