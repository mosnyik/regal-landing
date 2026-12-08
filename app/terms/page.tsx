import type { Metadata } from "next";
import { getContent } from "@/lib/content";

export const metadata: Metadata = { title: "Terms and Conditions | Regal Cyber Academy" };

// TODO: replace with the academy's approved Terms and Conditions before launch.
export default async function TermsPage() {
  const { contact } = await getContent();
  return (
    <main id="top" className="legal">
      <div className="wrap">
        <p className="kicker">Legal</p>
        <h1>Terms And Conditions</h1>
        <p className="notice">
          Placeholder: the academy&apos;s Terms and Conditions (enrollment, payment, attendance and
          conduct) should be added here before launch.
        </p>
        <h2>Questions</h2>
        <p>
          For any questions about these terms, email{" "}
          <a href={`mailto:${contact.contactEmail}`}>{contact.contactEmail}</a>.
        </p>
      </div>
    </main>
  );
}
