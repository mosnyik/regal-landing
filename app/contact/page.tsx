import type { Metadata } from "next";
import { Contact, PageHeader } from "@/components/Sections";

export const metadata: Metadata = {
  title: "Contact Us | Regal Cyber Academy",
  description: "Ask Regal Cyber Academy about the GRC program, the next cohort or whether it's right for you.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <main id="top">
      <PageHeader title="Contact Us" />
      <Contact />
    </main>
  );
}
