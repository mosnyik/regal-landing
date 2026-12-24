import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page Not Found | Regal Cyber Academy",
  description: "The page you are looking for does not exist or has moved.",
  // Don't inherit the home page canonical from the root layout.
  alternates: { canonical: null },
};

export default function NotFound() {
  return (
    <main id="top" className="legal">
      <div className="wrap">
        <p className="kicker">Error 404</p>
        <h1>Page Not Found.</h1>
        <p>
          The page you&apos;re looking for doesn&apos;t exist or may have moved. Check the address, or pick up
          from one of the links below.
        </p>
        <div className="hero-actions">
          <Link className="btn" href="/">
            Back to home
          </Link>
          <Link className="btn btn-outline" href="/programs">
            View the program
          </Link>
        </div>
        <p>
          Still can&apos;t find it? <Link href="/contact">Contact us</Link>.
        </p>
      </div>
    </main>
  );
}
