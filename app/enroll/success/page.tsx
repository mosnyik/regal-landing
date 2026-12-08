import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { site } from "@/content/site";
import { getContent } from "@/lib/content";
import { stripe } from "@/lib/stripe";

export const metadata: Metadata = {
  title: "Enrollment Confirmed | Regal Cyber Academy",
  robots: { index: false },
};

export default async function SuccessPage({ searchParams }: PageProps<"/enroll/success">) {
  const { cohort, contact } = await getContent();
  return (
    <main id="top" className="legal">
      <div className="wrap">
        <p className="kicker">{cohort.name}</p>
        <Suspense fallback={<p>Confirming your payment…</p>}>
          <Status searchParams={searchParams} cohortName={cohort.name} />
        </Suspense>
        <p>
          Questions? Email <a href={`mailto:${contact.contactEmail}`}>{contact.contactEmail}</a>.
        </p>
        <p>
          <Link className="btn" href="/">
            Back to home
          </Link>
        </p>
      </div>
    </main>
  );
}

async function Status({
  searchParams,
  cohortName,
}: Pick<PageProps<"/enroll/success">, "searchParams"> & { cohortName: string }) {
  const sp = await searchParams;
  const sessionId = typeof sp.session_id === "string" ? sp.session_id : null;

  let paid = false;
  let email: string | null = null;
  if (sessionId?.startsWith("cs_")) {
    try {
      const session = await stripe().checkout.sessions.retrieve(sessionId);
      paid = session.payment_status === "paid";
      email = session.customer_details?.email ?? session.customer_email;
    } catch (err) {
      console.error("[enroll:success]", err);
    }
  }

  if (paid) {
    return (
      <>
        <h1>You&apos;re Enrolled.</h1>
        <p className="notice">
          Thank you. Your payment was successful and your place in the {cohortName} is confirmed.
        </p>
        <p>
          A receipt has been sent{email ? ` to ${email}` : ""}. We will email you before training starts with
          your class schedule and everything you need to get started.
        </p>
        <p>
          <a className="btn" href={site.learningUrl}>
            Go to the academy
          </a>
        </p>
      </>
    );
  }

  return (
    <>
      <h1>Almost There.</h1>
      <p className="notice">
        We&apos;re still confirming your payment. This can take a few minutes for some payment methods.
      </p>
      <p>You will receive an email once your enrollment is confirmed.</p>
    </>
  );
}
