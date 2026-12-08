import type { Metadata } from "next";
import { getContent } from "@/lib/content";

export const metadata: Metadata = { title: "Privacy Policy | Regal Cyber Academy" };

// TODO: replace with the academy's approved Privacy Policy before launch.
export default async function PrivacyPage() {
  const { contact } = await getContent();
  return (
    <main id="top" className="legal">
      <div className="wrap">
        <p className="kicker">Legal</p>
        <h1>Privacy Policy</h1>
        <p className="notice">
          Placeholder: this page outlines how the website handles data. The academy&apos;s final, legally reviewed
          policy should replace this text before launch.
        </p>
        <h2>What We Collect</h2>
        <ul>
          <li>Enquiries: your name, email address and message.</li>
          <li>Enrollments: your name, email address, phone number, and optionally your work experience and industry.</li>
          <li>Waitlist: your name and email address.</li>
        </ul>
        <h2>How We Use It</h2>
        <p>
          We use your details only to respond to your inquiry, process your enrollment, or tell you when enrollment
          opens, depending on what you asked for. Payments are processed securely by Stripe; we do
          not store card details.
        </p>
        <h2>Who Can Access It</h2>
        <p>Submissions are stored securely and are only accessible to authorized Regal Cyber Academy administrators.</p>
        <h2>Your Choices</h2>
        <p>
          You can unsubscribe from emails at any time using the link in any email, reply STOP to text messages,
          or ask us to delete your details by emailing{" "}
          <a href={`mailto:${contact.contactEmail}`}>{contact.contactEmail}</a>.
        </p>
      </div>
    </main>
  );
}
