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

// The live open/closed switch is the `enrolment_status` row in the Supabase
// `settings` table (managed from /regal-academy), read with
// getEnrolmentStatus() from lib/settings.ts. It controls every enrol button.

export const site = {
  name: "Regal Cyber Academy",
  shortName: "Regal",
  description:
    "Live, practical Governance, Risk and Compliance training that takes beginners to work-ready in 12 weeks.",
  contactEmail: "admin@regalcyberacademy.com",
  // TODO: confirm the enrolment notification email
  enrolmentEmail: "admin@regalcyberacademy.com",
  /** Where students who have already paid are sent. */
  learningUrl: "https://learning.regalcyberacademy.com",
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
  name: "Coach Debbie",
  role: "Lead Instructor",
  credential: "CRISC",
  experience: "10 years in GRC",
  /** Path under /public, e.g. "/brand/debbie.jpg". Leave null to show the placeholder. */
  photo: "/coach-debbie.jpg" as string | null,
  /** About the instructor. The first paragraph is shown slightly larger, as an intro. */
  bio: [
    "I started teaching this program because I kept watching good people learn cybersecurity the hard way: lots of reading, very little doing. Nobody was teaching what the work really looks like day to day, and it showed. They knew the terms but didn't feel ready. I knew there was a better way to learn this, so I built it.",
    "Throughout my career, I have developed practical industry experience across multiple areas of cybersecurity, gaining insight into the technical, operational and business challenges organizations face in managing security risks and protecting critical information assets.",
    "Beyond industry practice, I am passionate about cybersecurity education, with a focus on Governance, Risk and Compliance (GRC). As an instructor, I specialize in simplifying complex cybersecurity concepts and translating industry practices into practical, accessible learning experiences.",
    "My teaching approach emphasizes real-world application, equipping aspiring and established professionals with the foundational knowledge, practical skills and confidence to navigate the cybersecurity landscape and pursue meaningful career opportunities.",
  ],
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
  items: [
    {
      id: "breaking-into-grc",
      label: "Free live webinar",
      title: "Start Your Cybersecurity Career",
      description:
        "What GRC professionals actually do, the roles available and how to build the skills employers look for.",
      // Thu Dec 17, 2026, 8:00 PM ET (EST = UTC-5); 60 minutes.
      start: "2026-12-18T01:00:00Z",
      end: "2026-12-18T02:00:00Z",
      timeLabel: "8:00 PM – 9:00 PM ET",
      registrationUrl: "https://webinar.regalcyberacademy.com/free-webinar",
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
  title: "Ready For Cybersecurity, But Not Sure How To Get In?",
  body: "You know cybersecurity is where the opportunity is. But every job posting asks for experience you don't have, the certification path is confusing, and you've spent months on YouTube and online courses without feeling any closer to being hired.",
};

/** "Cost of waiting" section. */
export const costOfWaiting = {
  title: "Every Month You Wait Costs You",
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
      title: "Policy Management And Compliance",
      body: "Learn how organisations develop, implement and review policies while meeting regulatory obligations and maintaining internal compliance standards.",
    },
    {
      title: "AI Governance, Regulations And Frameworks",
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
  title: "What Makes Us Different",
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
  title: "What You Walk Away With",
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
 * people are actually charged comes from the Stripe Payment Links
 * (lib/stripe.ts) and the webinar promotion code. Keep them in sync.
 */
export const tuition = {
  full: 5500,
  planInstallment: 3000,
  planPayments: 2,
  /** When the plan payments are taken. */
  planSchedule: "before the start date and at week 6",
  /**
   * Deposit plans, sold from the webinar checkout through their own Stripe Payment
   * Links: a non-refundable deposit now, then equal payments every few weeks.
   * The first is the one on sale. Keep older ones: their buyers are still paying.
   * Keep in sync with the Payment Links (lib/stripe.ts) and apply_regal_payment.
   */
  depositPlans: [
    { first: 1500, installment: 2000, payments: 2, everyWeeks: 4 }, // $5,500
    { first: 1000, installment: 2500, payments: 2, everyWeeks: 4 }, // $6,000, the earlier offer
  ],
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

/** Every way a student can pay. "deposit" is sold only through its own Stripe Payment Link. */
export type PlanKind = PaymentOption | "deposit";

export type DepositPlan = (typeof tuition.depositPlans)[number];

/** The deposit plan a student is on, from what they paid and (if known) still owe. */
export function depositPlanFor(paid: number, balance?: number): DepositPlan {
  return tuition.depositPlans.find(d => balance == null
    ? d.first === paid
    : d.first + d.installment * d.payments === paid + balance) ?? tuition.depositPlans[0];
}

/** `home: true` = also shown in the short FAQ on the home page (keep it to 4–5). */
export type Faq = { q: string; a: string; home?: boolean };

/** FAQ. The full list is on /faq; the `home` ones also appear on the home page, in this order. */
export const faqs: Faq[] = [
  {
    home: true,
    q: "Do I need a tech background to join?",
    a: "No. GRC is the side of cybersecurity built around policies, risk and compliance rather than coding or hacking. Many of our students come from fields like administration, healthcare, finance, education and HR, and those backgrounds give them a head start in understanding how organizations work.",
  },
  {
    home: true,
    q: "Can I do this while working full time?",
    a: "Yes, the program is built for working adults. Classes run live online once a week, for 3 hours, in the Eastern time zone, and most students spend about 5–6 hours a week, including class and lab work.",
  },
  {
    home: true,
    q: "What if I miss a class?",
    a: "Every session is recorded, so you can catch up before the next class and bring your questions to your instructor.",
  },
  {
    home: true,
    q: "Will this get me a job?",
    a: "We don't guarantee jobs, and you should be cautious of any program that does. What we do is make you job-ready. You leave with practical GRC skills, a capstone project to show employers, a reviewed resume, a mock interview, and the ability to tell which roles fit you when you read a job description.",
  },
  {
    home: true,
    q: "How is this different from learning on YouTube or with a recorded course?",
    a: "Free and recorded content can teach you what GRC is. Regal Cyber Academy teaches you how to do the work. You learn live with an instructor who answers your questions as they come up, you practice in realistic labs, and you finish with a capstone project you can talk through in an interview.",
  },
  {
    q: "What roles does the program prepare me for?",
    a: "The program prepares you for entry-level GRC roles such as GRC analyst, compliance analyst, IT risk analyst, third-party (vendor) risk analyst, and security compliance analyst. In week 12, you also learn to tell whether a job leans toward risk or compliance, whatever its title says.",
  },
  {
    q: "Do I need certifications? Does the program prepare me for any?",
    a: "We don't teach to a certification exam. We teach the hands-on GRC skills employers look for, and you finish with the practical skills you need to get started in a live environment. If you decide to pursue a certification later, you'll start with a solid foundation.",
  },
  {
    q: "Is 12 weeks really enough?",
    a: "Twelve weeks is enough to build a strong foundation and practical, job-ready skills. You'll practice the core work of enterprise risk management, including risk assessments, audits, policy writing and vendor risk, through hands-on labs and a capstone project. Like any career change, it takes continued effort after the program, but you won't be starting from zero.",
  },
  {
    q: "What is your refund policy?",
    a: "If the program isn't right for you, you can request a full refund within the first 7 days after your cohort starts. After that, tuition is non-refundable. We understand that life happens. If a health challenge, bereavement or another unforeseen circumstance prevents you from continuing after the first 7 days, you can transfer once to a cohort starting within the next 12 months, at no extra cost, subject to approval. To request a refund or a transfer, email admin@regalcyberacademy.com.",
  },
  {
    q: "Can I talk to someone before enrolling?",
    a: "Yes. Send an email to admin@regalcyberacademy.com. We'd rather you join knowing it's the right fit.",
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
    q: "What if enrollment is closed?",
    a: "Join the waitlist and we’ll email you when enrollment opens for the next cohort.",
  },
  {
    q: "What does the capstone project look like?",
    a: "Our capstone project is designed to reinforce your learning, demonstrate your practical skills, and help you build a portfolio that showcases your capabilities and readiness to prospective employers.",
  },
];
