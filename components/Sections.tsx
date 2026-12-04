import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  audience,
  cohort,
  costOfWaiting,
  curriculum,
  enrolmentStatus,
  faqs,
  heroPoints,
  heroQuote,
  instructor,
  problem,
  testimonial,
} from "@/content/site";
import { ContactForm } from "./ContactForm";
import { EnrolButton } from "./Enroll";
import { Icons } from "./Icons";

/*
 * Every page section lives here so the pages (Home, Programs, Events &
 * Webinars, FAQ, Contact) can be assembled from the same building blocks.
 */

const fmt = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(iso),
  );

const isOpen = enrolmentStatus === "open";
const starts = fmt(cohort.trainingStarts);

const APPROACH = [
  {
    title: "Live Instructor-Led Sessions",
    body: "Learn in real time with an instructor who explains, discusses and answers your questions. No pre-recorded video library.",
  },
  {
    title: "Hands-On Practical Labs",
    body: "Apply each concept in guided exercises, so you practise the work instead of only reading about it.",
  },
  {
    title: "Capstone Project",
    body: "Bring it all together in a practical project you can present to employers as proof of skill.",
  },
];

const AUDIENCE_ICONS = [Icons.briefcase, Icons.spark, Icons.governance, Icons.award];

/** Title band at the top of the inner pages. */
export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className="page-head">
      <div className="wrap">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {children && <p className="sub">{children}</p>}
      </div>
    </header>
  );
}

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      {/* Photo: Taylor Vick on Unsplash (Unsplash License). */}
      <Image className="hero-bg" src="/hero-datacenter.jpg" alt="" fill priority sizes="100vw" />
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <h1 id="hero-title" className="rise">
            Go from career changer to job-ready GRC professional in 12 weeks, with no tech background required.
          </h1>
          <p className="hero-lede rise" style={{ ["--d" as string]: 1 }}>
            Live, instructor-led training with hands-on labs, a portfolio project you can show employers, and resume
            and interview prep.
          </p>
          <div className="hero-actions rise" style={{ ["--d" as string]: 2 }}>
            <EnrolButton className="btn btn-lg" icon={Icons.arrowRight} label={`Enroll in the ${cohort.name}`} />
            <Link className="btn btn-lg btn-outline" href="/contact">
              Talk to us first
            </Link>
          </div>
          <ul className="hero-points rise" style={{ ["--d" as string]: 3 }}>
            {heroPoints.map((p) => (
              <li key={p}>
                <span className="tick" aria-hidden="true">
                  {Icons.check}
                </span>
                {p}
              </li>
            ))}
          </ul>
          {!heroQuote.quote.trim().startsWith("[") && (
            <figure className="hero-quote rise" style={{ ["--d" as string]: 4 }}>
              <blockquote>&ldquo;{heroQuote.quote}&rdquo;</blockquote>
              <figcaption>{heroQuote.name}</figcaption>
            </figure>
          )}
        </div>
      </div>
    </section>
  );
}

/** Section 2: the problem the reader is stuck on. */
export function Problem() {
  return (
    <section className="section problem" aria-labelledby="problem-title">
      <div className="wrap problem-grid">
        <h2 id="problem-title">{problem.title}</h2>
        <p className="problem-body">{problem.body}</p>
      </div>
    </section>
  );
}

/** Section 3: what waiting costs. */
export function CostOfWaiting() {
  return (
    <section className="section cost" aria-labelledby="cost-title">
      <div className="wrap">
        <div className="section-head">
          <h2 id="cost-title">{costOfWaiting.title}</h2>
        </div>
        <ul className="grid-3">
          {costOfWaiting.items.map((c) => (
            <li key={c.title} className="card">
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Approach() {
  return (
    <section className="section approach" aria-labelledby="approach-title">
      <div className="wrap">
        <div className="section-head">
          <h2 id="approach-title">A Clear Path from Learning GRC to Job-Ready</h2>
          <p className="sub">
            Our program is built for exactly this gap: getting you work-ready, not just certified.
          </p>
        </div>
        <ul className="grid-3">
          {APPROACH.map((c) => (
            <li key={c.title} className="card card-soft">
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function WhoItsFor() {
  return (
    <section className="section who dark" id="who" aria-labelledby="who-title">
      <div className="wrap who-grid">
        <div className="section-head who-head">
          <h2 id="who-title">Who Is This For?</h2>
        </div>
        <div className="who-list">
          <ul>
            {audience.groups.map((g, i) => (
              <li key={g.title}>
                <span className="icon-tile">{AUDIENCE_ICONS[i % AUDIENCE_ICONS.length]}</span>
                <div>
                  <h3>{g.title}</h3>
                  <p>{g.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Pass `as="h1"` when this is the main section of the page. */
export function Curriculum({ as: Heading = "h2" }: { as?: "h1" | "h2" }) {
  return (
    <section className="section learn" id="curriculum" aria-labelledby="learn-title">
      <div className="wrap">
        <div className="section-head">
          <Heading id="learn-title" className="learn-title">Program</Heading>
          <p className="learn-sub">What You Will Learn</p>
          <p className="sub">{curriculum.intro}</p>
        </div>
        <ul className="grid-2 learn-grid">
          {curriculum.areas.map((a) => (
            <li key={a.title} className="card card-line area">
              <h3>{a.title}</h3>
              <p>{a.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Instructor() {
  return (
    <section className="section instructor" id="instructor" aria-labelledby="instructor-name">
      <div className="wrap">
        <article className="instructor-card">
          <div className="instructor-photo">
            {instructor.photo ? (
              <Image src={instructor.photo} alt={instructor.name} fill sizes="(max-width: 820px) 92vw, 460px" />
            ) : (
              <span className="photo-placeholder">
                {Icons.user}
                <span>[Instructor photo]</span>
              </span>
            )}
          </div>
          <div className="instructor-body">
            <p className="eyebrow">Your lead instructor</p>
            <h2 id="instructor-name">{instructor.name}</h2>
            <p className="muted">{instructor.role}</p>
            <ul className="tags">
              <li>{instructor.credential}</li>
              <li>{instructor.experience}</li>
            </ul>
          </div>
        </article>
      </div>
    </section>
  );
}

export function Testimonials() {
  // Hidden until the placeholder quote in content/site.ts is replaced with a real one.
  if (testimonial.quote.trim().startsWith("[")) return null;
  return (
    <section className="section testimonial" id="testimonials" aria-labelledby="testimonials-title">
      <div className="wrap">
        <h2 id="testimonials-title" className="center">
          Testimonials
        </h2>
        <figure className="quote">
          <blockquote>
            <p>&ldquo;{testimonial.quote}&rdquo;</p>
          </blockquote>
          <figcaption>
            <span className="avatar" aria-hidden="true">
              {testimonial.initials}
            </span>
            <span>
              <strong>{testimonial.name}</strong>
              <small>{testimonial.detail}</small>
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

export function Cohort() {
  return (
    <section className="section cohort dark" id="enroll" aria-labelledby="cohort-title">
      <div className="wrap">
        <div className="section-head">
          <h2 id="cohort-title">Your GRC Journey Starts Here.</h2>
          <p className="sub">
            Our program runs twice a year, with a Spring cohort and a Fall cohort. Enroll in the upcoming cohort to
            start building practical GRC skills.
          </p>
        </div>

        <article className="cohort-card" id="upcoming-cohorts">
          <header>
            <h3>{cohort.name}</h3>
            <span className={`status-pill${isOpen ? "" : " is-closed"}`}>
              {isOpen ? "Now enrolling" : "Enrollment closed"}
            </span>
          </header>
          <dl>
            <div>
              <dt>Training starts</dt>
              <dd>{starts}</dd>
            </div>
            <div>
              <dt>Duration</dt>
              <dd>{cohort.duration}</dd>
            </div>
            <div>
              <dt>Late enrollment closes</dt>
              <dd>{fmt(cohort.lateEnrolmentCloses)}</dd>
            </div>
            <div>
              <dt>Format</dt>
              <dd>{cohort.format}</dd>
            </div>
          </dl>
          <footer className="cohort-cta">
            <div className="cohort-actions">
              <EnrolButton className="btn btn-lg" icon={Icons.arrowRight} />
              <Link className="btn btn-lg btn-outline" href="/contact">
                Talk to us first
              </Link>
            </div>
          </footer>
        </article>
      </div>
    </section>
  );
}

/** Pass `as="h1"` when this is the main section of the page. */
export function Faq({ as: Heading = "h2" }: { as?: "h1" | "h2" }) {
  return (
    <section className="section faq" id="faq" aria-labelledby="faq-title">
      <div className="wrap faq-grid">
        <div className="faq-intro">
          <Heading id="faq-title" className="faq-title">FAQ</Heading>
        </div>
        <div className="faq-list">
          {faqs.map((f, i) => (
            <details key={f.q} name="faq" open={i === 0}>
              <summary>
                {f.q}
                <span className="faq-toggle" aria-hidden="true">
                  {Icons.plus}
                </span>
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Contact() {
  return (
    <section className="section contact" id="contact" aria-label="Contact us">
      <div className="wrap">
        <div className="contact-form">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}

/** Sticky enroll bar shown on phones. */
export function ActionBar() {
  return (
    <div className="actionbar">
      <span>
        <b>{isOpen ? cohort.name : "Enrollment closed"}</b>
        <br />
        {isOpen ? `Starts ${starts}` : "Join the waitlist"}
      </span>
      <EnrolButton className="btn btn-sm" />
    </div>
  );
}
