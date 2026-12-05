import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  audience,
  cohort,
  comparison,
  costOfWaiting,
  curriculum,
  enrolmentStatus,
  faqs,
  heroImage,
  heroPoints,
  heroQuote,
  instructor,
  problem,
  testimonials,
  tuition,
  walkAway,
  webinars,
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
        {/* Image slot: plain white until heroImage.src is set in content/site.ts. */}
        <div className="hero-media">
          {heroImage.src && (
            <Image src={heroImage.src} alt={heroImage.alt} fill priority sizes="(max-width: 900px) 100vw, 45vw" />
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

/** Section 5: comparison table. */
export function Different() {
  const mark = (v: boolean | string) =>
    v === true ? (
      <span className="cmp-yes">
        {Icons.check}
        <span className="sr-only">Yes</span>
      </span>
    ) : v === false ? (
      <span className="cmp-no" aria-label="No">
        ✗
      </span>
    ) : (
      <span className="cmp-text">{v}</span>
    );
  return (
    <section className="section different" aria-labelledby="different-title">
      <div className="wrap">
        <div className="section-head">
          <h2 id="different-title">{comparison.title}</h2>
        </div>
        <div className="cmp-scroll">
          <table className="cmp">
            <thead>
              <tr>
                <td />
                {comparison.columns.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
                <th scope="col" className="cmp-regal">
                  Regal
                </th>
              </tr>
            </thead>
            <tbody>
              {comparison.rows.map((r) => (
                <tr key={r.label}>
                  <th scope="row">{r.label}</th>
                  {r.others.map((v, i) => (
                    <td key={i}>{mark(v)}</td>
                  ))}
                  <td className="cmp-regal">
                    {mark(true)}
                    {r.regal && <span className="cmp-note">{r.regal}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="cmp-closing">{comparison.closing}</p>
      </div>
    </section>
  );
}

/** Section 6: learner stories. Hidden until a real (non-placeholder) one is in content/site.ts. */
export function Testimonials() {
  const stories = testimonials.filter((t) => !t.name.trim().startsWith("["));
  if (stories.length === 0) return null;
  return (
    <section className="section testimonial" id="testimonials" aria-labelledby="testimonials-title">
      <div className="wrap">
        <div className="section-head">
          <h2 id="testimonials-title">Testimonials</h2>
        </div>
        <ul className="stories">
          {stories.map((t) => (
            <li key={t.name} className="story">
              <dl>
                <div>
                  <dt>Starting point</dt>
                  <dd>{t.startingPoint}</dd>
                </div>
                <div>
                  <dt>What they built</dt>
                  <dd>{t.built}</dd>
                </div>
                <div className="story-advice">
                  <dt>Their advice</dt>
                  <dd>&ldquo;{t.advice}&rdquo;</dd>
                </div>
              </dl>
              <p className="story-who">
                <span className="avatar" aria-hidden="true">
                  {t.initials}
                </span>
                <span>
                  <strong>{t.name}</strong>
                  <small>{t.detail}</small>
                </span>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Cohort() {
  return (
    <section className="section cohort" id="enroll" aria-labelledby="cohort-title">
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
        </article>

        <div className="walkaway">
          <h3 className="cohort-subhead">{walkAway.title}</h3>
          <ul>
            {walkAway.items.map((w) => (
              <li key={w.title}>
                <span className="tick" aria-hidden="true">
                  {Icons.check}
                </span>
                <p>
                  <strong>{w.title}</strong> {w.body}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <Tuition />
      </div>
    </section>
  );
}

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

/** Section 7, part 2: tuition options, payback and price context. */
function Tuition() {
  const showWebinar = webinars.enabled && webinars.items.length > 0;
  return (
    <div className="tuition" id="tuition">
      <h3 className="cohort-subhead">Tuition</h3>
      <ul className={`price-grid${showWebinar ? "" : " is-two"}`}>
        <li className="price-card is-featured">
          <p className="price-kicker">Pay in full</p>
          <p className="price">
            {usd(tuition.full)} <span>× 1 payment</span>
          </p>
          <p className="price-save">
            Save {usd(tuition.planInstallment * tuition.planPayments - tuition.full)} vs. the payment plan
          </p>
          <p className="price-body">One payment. Full access to the 12-week program and class recordings.</p>
          <EnrolButton className="btn" label={`Enroll for ${usd(tuition.full)}`} plan="full" />
        </li>
        <li className="price-card">
          <p className="price-kicker">Payment plan</p>
          <p className="price">
            {usd(tuition.planInstallment)} <span>× {tuition.planPayments} payments</span>
          </p>
          <p className="price-body">Spread your tuition across two payments: {tuition.planSchedule}.</p>
          <EnrolButton
            className="btn btn-outline"
            label={`Start with ${usd(tuition.planInstallment)}`}
            plan="plan"
          />
        </li>
        {showWebinar && (
          <li className="price-card">
            <p className="price-kicker">Webinar price</p>
            <p className="price">
              {usd(tuition.webinarPrice)} <span>× 1 payment</span>
            </p>
            <p className="price-save">Save {usd(tuition.full - tuition.webinarPrice)} on the regular price</p>
            <p className="price-body">
              For webinar attendees who enroll within {tuition.webinarWindowHours} hours of the session.
            </p>
            <Link className="btn btn-outline" href="/webinars">
              Register for the free webinar
            </Link>
          </li>
        )}
      </ul>

      <div className="payoff">
        <div>
          <h4>How quickly could your investment pay off?</h4>
          <table>
            <tbody>
              {tuition.payoff.map((p) => (
                <tr key={p.raise}>
                  <th scope="row">If your salary rises {usd(p.raise)}/yr</th>
                  <td>{p.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="payoff-note">
          <p>{tuition.marketNote}</p>
          <Link className="btn btn-outline" href="/contact">
            Talk to us
          </Link>
        </div>
      </div>
    </div>
  );
}

/**
 * Pass `as="h1"` when this is the main section of the page.
 * `short` shows only the home-page questions, with a link to the full FAQ.
 */
export function Faq({ as: Heading = "h2", short = false }: { as?: "h1" | "h2"; short?: boolean }) {
  const list = short ? faqs.filter((f) => f.home) : faqs;
  return (
    <section className="section faq" id="faq" aria-labelledby="faq-title">
      <div className="wrap faq-grid">
        <div className="faq-intro">
          <Heading id="faq-title" className="faq-title">
            {short ? "Questions? We've got answers." : "FAQ"}
          </Heading>
          {short && (
            <Link className="btn btn-outline" href="/faq">
              See all FAQs {Icons.arrowRight}
            </Link>
          )}
        </div>
        <div className="faq-list">
          {list.map((f, i) => (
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

/** Section 9: final call to action, with one learner's advice when there is a real story. */
export function FinalCta() {
  const story = testimonials.find((t) => !t.name.trim().startsWith("["));
  return (
    <section className="section final-cta" aria-labelledby="final-title">
      <div className="wrap">
        <div className="final-card final-grid dark">
          <div className="final-copy">
            <h2 id="final-title">
              {isOpen
                ? `The ${cohort.name} starts ${starts}. Seats are limited.`
                : `Enrollment for the ${cohort.name} is closed.`}
            </h2>
            <p className="sub">
              {isOpen
                ? `Enroll now, or talk to us first. Late enrollment closes ${fmt(cohort.lateEnrolmentCloses)}.`
                : "Join the waitlist and we'll email you when enrollment opens for the next cohort."}
            </p>
            <div className="cohort-actions final-actions">
              <EnrolButton className="btn btn-lg btn-white" icon={Icons.arrowRight} />
              <Link className="btn btn-lg btn-outline" href="/contact">
                Talk to us first
              </Link>
            </div>
          </div>
          {story && (
            <figure className="final-quote">
              <blockquote>&ldquo;{story.advice}&rdquo;</blockquote>
              <figcaption>
                <strong>{story.name}</strong>
                <small>{story.detail}</small>
              </figcaption>
            </figure>
          )}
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
