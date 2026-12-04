/**
 * Regal Cyber Academy — site content.
 *
 * Everything the academy is expected to change (enrolment status, cohort dates,
 * price, FAQ, testimonial, contact email) lives in this one file so it can later
 * be moved to a CMS without touching any components.
 *
 * Values in [square brackets] are placeholders from the design that MUST be
 * replaced before launch. They are rendered as-is so they're easy to spot.
 */

export type EnrolmentStatus = "open" | "closed";

/**
 * Site-wide enrolment switch. Controls every enrol button (header, hero,
 * cohort card, final CTA, footer). Can be overridden per deployment with the
 * ENROLMENT_STATUS env var ("open" | "closed") without a code change.
 */
export const enrolmentStatus: EnrolmentStatus = process.env.ENROLMENT_STATUS === "closed" ? "closed" : "open";

export const site = {
  name: "Regal Cyber Academy",
  shortName: "Regal",
  description:
    "Live, practical Governance, Risk and Compliance training that takes beginners to work-ready in 12 weeks.",
  contactEmail: "admin@regalcyberacademy.com",
  // TODO: confirm the enrolment notification email
  enrolmentEmail: "admin@regalcyberacademy.com",
  /** Cohort times are shown in this time zone. */
  timeZone: "America/New_York",
  // Payment: Stripe Checkout — configured with env vars, see lib/stripe.ts.
};

export const cohort = {
  /** Shown on the site. Kept year-free so it can be reused each cycle — just update the dates below. */
  name: "Spring Cohort",
  season: "Spring",
  nextSeason: "Fall",
  lateEnrolmentCloses: "2027-02-20",
  trainingStarts: "2027-01-25",
  duration: "12 weeks",
  format: "Live online",};

/**
 * Internal cohort label for enrolment records and Stripe metadata. Includes the
 * year (from trainingStarts) so records from different years stay distinct.
 */
export const cohortRecordLabel = `${cohort.name} ${cohort.trainingStarts.slice(0, 4)}`;

/** Lead instructor card. */
export const instructor = {
  name: "Debbie Ibinayo",
  role: "Lead Instructor",
  credential: "CRISC",
  experience: "10 years in GRC",
  /** Path under /public, e.g. "/brand/debbie.jpg". Leave null to show the placeholder. */
  photo: "/coach-debbie.jpg" as string | null,
};

/* ------------------------------------------------------------------ */
/* Webinars & events                                                   */
/* ------------------------------------------------------------------ */

export type Webinar = {
  id: string;
  title: string;
  description: string;
  /** ISO date-time of the start (UTC), e.g. "2026-12-12T00:00:00Z" = Dec 11, 7:00 PM ET. */
  start: string;
  /** Optional ISO end. Defaults to 2 hours after start. Used to hide the webinar once it's over. */
  end?: string;
  /** Human-readable time, e.g. "7:00 PM – 8:30 PM ET". */
  timeLabel: string;
  /** Where people sign up (Zoom, Eventbrite, Google Form…). */
  registrationUrl: string;
  /** Short label above the title. */
  label?: string;
};

/**
 * Webinar promotion — shows a banner at the top of every page, a card in the
 * hero and a "Webinars" link in the menu. The next upcoming webinar is shown;
 * past ones hide themselves automatically.
 *
 * Turn it all off by setting `enabled: false`, or without a code change by
 * setting the WEBINARS env var to "off" in Vercel and redeploying.
 */
export const webinars = {
  enabled: process.env.WEBINARS === "off" ? false : true,
  // TODO: SAMPLE webinar — replace title, date, time and registration link with the real one.
  items: [
    {
      id: "breaking-into-grc",
      label: "Free live webinar",
      title: "Breaking into GRC: Career Paths and Skills",
      description:
        "What GRC professionals actually do, the roles available and how to build the skills employers look for.",
      start: "2026-12-12T00:00:00Z",
      timeLabel: "7:00 PM – 8:30 PM ET",
      registrationUrl: "/webinars",
    },
  ] as Webinar[],
};

/* ------------------------------------------------------------------ */

/** Short points under the hero buttons. */
export const heroPoints = [
  "No GRC background required",
  "Portfolio-ready capstone project",
  "Resume and interview preparation",
];

/**
 * One-line learner quote under the hero points. Hidden while the quote is a
 * "[placeholder]" (starts with "["); appears once a real quote is in.
 */
export const heroQuote = {
  // TODO: replace with a real one-line learner quote and name.
  quote: "[One short sentence from a learner, e.g. the result they got from the program.]",
  name: "[Learner name, role]",
};

/** "The problem" section, right under the hero. */
export const problem = {
  title: "Ready for cybersecurity, but not sure how to get in?",
  body: "You know cybersecurity is where the opportunity is. But every job posting asks for experience you don't have, the certification path is confusing, and you've spent months on YouTube and online courses without feeling any closer to being hired.",
};

/** "Cost of waiting" section. */
export const costOfWaiting = {
  title: "Every month you wait costs you",
  items: [
    {
      title: "Financial",
      body: "Another month on your current salary instead of building toward a career in cybersecurity, one of the fastest-growing fields in the U.S.",
    },
    {
      title: "Professional",
      body: "Another month added to the time it takes to reach the career level you want in the cybersecurity industry.",
    },
    {
      title: "Personal",
      body: "Another month in a job that doesn't fulfill you, or that you have outgrown, still wondering “what if?”",
    },
  ],
};

/** "Who Is This For?" section. */
export const audience = {
  groups: [
    {
      title: "Working Professionals",
      body: "Across industries, ready to expand their skills and explore opportunities in GRC.",
    },
    {
      title: "Aspiring GRC Professionals",
      body: "Interested in starting their career in cybersecurity with a focus on the GRC space.",
    },
    {
      title: "Emerging Professionals",
      body: "Ready to build a foundation in Governance, Risk and Compliance.",
    },
    {
      title: "Mid-Career Professionals",
      body: "Looking to expand or reposition their career in cybersecurity GRC.",
    },
  ],
};

/** "What You Will Learn" section. */
export const curriculum = {
  intro:
    "Our curriculum gives you a clear, practical grounding in the core areas employers expect of a GRC professional.",
  areas: [
    {
      title: "Enterprise Risk Management",
      body: "Learn how organisations identify, assess and manage risks across business operations to protect objectives and support informed decision-making.",
    },
    {
      title: "Third-Party Risk Management",
      body: "Understand how to assess and monitor risks associated with vendors, suppliers and service providers, from initial due diligence to ongoing oversight.",
    },
    {
      title: "Policy Management and Compliance",
      body: "Learn how organisations develop, implement and review policies while meeting regulatory obligations and maintaining internal compliance standards.",
    },
    {
      title: "AI Governance, Regulations and Frameworks",
      body: "Explore responsible AI oversight, key regulatory requirements and recognised frameworks for managing risks associated with the use of artificial intelligence.",
    },
  ],
};

/**
 * Section 5: "What makes us different" comparison table.
 * In the three comparison columns: false = ✗, true = ✓, text = shown as is.
 * The Regal column is always ✓, with an optional short note.
 */
export const comparison = {
  title: "What makes us different",
  columns: ["Self-study and YouTube", "Pre-recorded courses", "Cert-only path"],
  rows: [
    { label: "Live instructor", others: [false, false, false], regal: "" },
    { label: "Hands-on practice", others: ["Rare", "Some", false], regal: "" },
    { label: "Portfolio proof", others: [false, false, false], regal: "Capstone" },
    { label: "Job prep", others: [false, false, false], regal: "Resume + interview" },
    { label: "Accountability", others: [false, false, false], regal: "Cohort" },
  ] as { label: string; others: (boolean | string)[]; regal: string }[],
  closing:
    "No pre-recorded video library. Regal Cyber Academy is for people who want to stop collecting information and start doing the work, with an expert guiding them, a cohort keeping them going, and a clear path to being job-ready.",
};

/**
 * Section 6: learner stories, told as starting point → what they built → advice.
 * The Testimonials section stays hidden until at least one entry is real (an
 * entry whose name starts with "[" is a placeholder and is never shown).
 * Only use a name/photo with the learner's permission.
 */
export type Testimonial = {
  name: string;
  initials: string;
  /** e.g. "Now: GRC Analyst, Acme · Spring 2026 cohort" */
  detail: string;
  startingPoint: string;
  built: string;
  advice: string;
};

// TODO: replace with real learner stories.
export const testimonials: Testimonial[] = [
  {
    name: "[Learner name]",
    initials: "LN",
    detail: "[Now: job title, company] · [Cohort]",
    startingPoint: "[Where they were before the program, e.g. 6 years in customer service, no tech background.]",
    built: "[What they built or achieved, e.g. a vendor risk assessment for their capstone that they walked through in interviews.]",
    advice: "[Their advice to someone considering the program.]",
  },
];

/** Section 7, part 1: what's included. */
export const walkAway = {
  title: "What you walk away with",
  items: [
    {
      title: "A practitioner in your corner.",
      body: "Learn from industry professionals. You get the real-world shortcuts and mistakes to avoid that you won't find in a video or a textbook.",
    },
    {
      title: "Your work is reviewed, not just submitted.",
      body: "Your instructor reviews your risk ratings, audit evidence and policies, and tells you what a hiring manager would question, before a hiring manager sees it.",
    },
    {
      title: "A portfolio you can defend.",
      body: "Present your capstone live and answer challenging questions about your decisions. You leave able to explain the why behind your work, which is what interviews test.",
    },
    {
      title: "Practice on messy, realistic scenarios.",
      body: "Work through incomplete information, conflicting requirements and stakeholders who push back, the way real GRC work goes.",
    },
    {
      title: "A structured path, so you stop guessing.",
      body: "Twelve weeks that cover what entry-level GRC roles require, in the right order, so you stop piecing it together from scattered resources.",
    },
    {
      title: "A cohort that keeps you going.",
      body: "Live classes, real deadlines and classmates on the same path, so you finish what you start.",
    },
    {
      title: "Hands-on with GRC tools and automation.",
      body: "Learn the tools teams use to manage risk and compliance.",
    },
    {
      title: "Interview readiness, practiced with a person.",
      body: "A reviewed resume that presents your past experience as GRC experience, a mock interview with live feedback, and the ability to tell risk-focused roles from compliance-focused ones in any job ad.",
    },
    {
      title: "Recordings until 45 days after your cohort ends,",
      body: "so a missed class doesn't mean missed learning.",
    },
  ],
};

/**
 * Section 7, part 2: tuition (USD). These numbers are for display only — what
 * people are actually charged comes from the Stripe prices (STRIPE_PRICE_ID,
 * STRIPE_PLAN_PRICE_ID) and the webinar promotion code. Keep them in sync.
 */
export const tuition = {
  full: 5500,
  planInstallment: 3000,
  planPayments: 2,
  /** When the plan payments are taken. */
  planSchedule: "before the start date and at week 6",
  webinarPrice: 5000,
  webinarWindowHours: 48,
  /** "How quickly could your investment pay off?" */
  payoff: [
    { raise: 10000, time: "~7 months" },
    { raise: 20000, time: "~3–4 months" },
    { raise: 30000, time: "~2 months" },
  ],
  marketNote:
    "Live cybersecurity bootcamps typically cost $8,000–$16,000. Regal Cyber Academy delivers live, instructor-led GRC training for $5,500.",
};

export type PaymentOption = "full" | "plan";

export type Faq = { q: string; a: string };

/** FAQ — wording from the website blueprint. */
export const faqs: Faq[] = [
  {
    q: "Do I need technical or GRC background?",
    a: "No. You don’t need technical or GRC background to enroll with us.",
  },
  {
    q: "I’m a recent graduate. Can I enroll?",
    a: "Yes. Our program accommodates aspiring professionals looking to start their career in cybersecurity.",
  },
  {
    q: "What is the duration of the program?",
    a: "The program runs 12 weeks.",
  },
  {
    q: "How often do cohorts run?",
    a: "Our program runs twice a year, with Spring and Fall cohorts.",
  },
  {
    q: "Are classes live or recorded?",
    a: "All classes are taught live and designed to be engaging and interactive.",
  },
  {
    q: "What if enrollment is closed?",
    a: "Join the waitlist and we’ll email you when enrollment opens for the next cohort.",
  },
  {
    q: "What does the capstone project look like?",
    a: "Our capstone project is designed to reinforce your learning, demonstrate your practical skills, and help you build a portfolio that showcases your capabilities and readiness to prospective employers.",
  },
];
