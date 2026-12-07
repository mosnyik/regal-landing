import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Script from "next/script";
import { enrolmentStatus, site, webinars } from "@/content/site";
import { EnrolLink, EnrolProvider } from "@/components/Enroll";
import { Header } from "@/components/Header";
import { WebinarBar } from "@/components/Webinar";
// Fonts are self-hosted from the packages (no build-time fetch).
// Headings: Bebas Neue (capitals only, one weight). Everything else: Inter.
import "@fontsource/bebas-neue/latin-400.css";
import "@fontsource-variable/inter/wght.css";
import "./globals.css";

const title = "Regal Cyber Academy | Become Work-Ready in Governance, Risk and Compliance";
const description =
  "Go from career changer to job-ready GRC professional in 12 weeks. Live, instructor-led training with hands-on labs, a portfolio project and resume and interview prep. No tech background required.";

/**
 * Absolute base for share links and preview images. Social sites need a full
 * public URL for the image, so a localhost base means no preview at all.
 * Prefer SITE_URL (the live domain); on Vercel fall back to its production domain.
 */
function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title,
  description,
  alternates: { canonical: "/" },
  // Link previews on WhatsApp, Facebook, LinkedIn, Instagram DMs, iMessage, Slack…
  // (the image comes from app/opengraph-image.jpg)
  openGraph: {
    type: "website",
    url: "/",
    siteName: site.name,
    title,
    description,
    locale: "en_US",
  },
  // X / Twitter large preview card (image from app/twitter-image.jpg)
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

const showWebinars = webinars.enabled && webinars.items.length > 0;

const META_PIXEL_ID = "1193461389686457";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-US">
      <head>
        {/* Meta Pixel Code */}
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID}');
fbq('track', 'PageView');`}
        </Script>
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            alt=""
            src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
          />
        </noscript>
        {/* End Meta Pixel Code */}
      </head>
      <body>
        <a className="skip" href="#top">
          Skip to content
        </a>
        <EnrolProvider status={enrolmentStatus}>
          {showWebinars && <WebinarBar items={webinars.items} />}
          <Header showWebinars={showWebinars} />
          {children}
          <Footer />
        </EnrolProvider>
      </body>
    </html>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <nav aria-label="Quick links">
          <h2>Quick Links</h2>
          <ul>
            <li><Link href="/">Home</Link></li>
            <li><Link href="/programs#who">Who It&apos;s For</Link></li>
            <li><Link href="/programs">Program</Link></li>
            {showWebinars && <li><Link href="/webinars">Events &amp; Webinars</Link></li>}
            <li><Link href="/faq">FAQ</Link></li>
            <li><Link href="/#enroll">Upcoming Cohorts</Link></li>
            <li><Link href="/#testimonials">Testimonials</Link></li>
            <li><Link href="/contact">Contact Us</Link></li>
            <li><EnrolLink className="linklike footer-enrol" /></li>
          </ul>
        </nav>
        <div>
          <h2>Contact</h2>
          <a className="footer-mail" href={`mailto:${site.contactEmail}`}>
            {site.contactEmail}
          </a>
        </div>
        <nav aria-label="Legal">
          <h2>Legal</h2>
          <ul>
            <li><Link href="/privacy">Privacy Policy</Link></li>
            <li><Link href="/terms">Terms and Conditions</Link></li>          </ul>
        </nav>
      </div>
      <div className="wrap footer-base">
        <p>© 2026 {site.name}. All rights reserved.</p>
      </div>
    </footer>
  );
}
