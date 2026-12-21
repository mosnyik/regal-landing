import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  cohort as defaultCohort,
  site,
  testimonials as defaultTestimonials,
  webinars as defaultWebinars,
  type Testimonial,
  type Webinar,
} from "@/content/site";
import { getSettings } from "@/lib/store";
import { getSystemeWebinar } from "@/lib/systeme-webinar";

/**
 * Editable site content: cohort dates, events, testimonials and contact
 * details. Managed from /regal-academy and stored in the Supabase `settings`
 * table (one JSON row per section, keys "content.<section>"). The values in
 * content/site.ts are the defaults, used until a section is saved and
 * whenever the database can't be reached, so the site never breaks.
 */

export const CONTENT_TAG = "site-content";
export const CONTENT_KEYS = {
  cohort: "content.cohort",
  contact: "content.contact",
  events: "content.events",
  testimonials: "content.testimonials",
} as const;
export type ContentSection = keyof typeof CONTENT_KEYS;

export type Cohort = {
  name: string;
  /** YYYY-MM-DD */
  trainingStarts: string;
  /** YYYY-MM-DD */
  lateEnrolmentCloses: string;
  duration: string;
  format: string;
};
export type Contact = { contactEmail: string; enrolmentEmail: string };
export type Events = { enabled: boolean; items: Webinar[] };
export type EditableTestimonial = Testimonial & { id: string };

export type SiteContent = {
  cohort: Cohort;
  /** Cohort name + year, stored on paid enrollments, e.g. "Spring Cohort 2027". */
  cohortRecordLabel: string;
  contact: Contact;
  events: Events;
  testimonials: EditableTestimonial[];
};

/* ---------------------------- validation ---------------------------- */

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const text = (v: unknown, fallback: string, max = 2000) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : fallback;
const date = (v: unknown, fallback: string) => (typeof v === "string" && DATE.test(v) ? v : fallback);
const email = (v: unknown, fallback: string) =>
  typeof v === "string" && EMAIL.test(v.trim()) ? v.trim().toLowerCase() : fallback;
const iso = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);
/** http(s) link or a path on this site. */
export const isSafeUrl = (v: string) => /^https?:\/\/\S+$/i.test(v) || /^\/(?!\/)\S*$/.test(v);

export function normalizeCohort(raw: unknown): Cohort {
  const r = obj(raw);
  return {
    name: text(r.name, defaultCohort.name, 80),
    trainingStarts: date(r.trainingStarts, defaultCohort.trainingStarts),
    lateEnrolmentCloses: date(r.lateEnrolmentCloses, defaultCohort.lateEnrolmentCloses),
    duration: text(r.duration, defaultCohort.duration, 60),
    format: text(r.format, defaultCohort.format, 60),
  };
}

export function normalizeContact(raw: unknown): Contact {
  const r = obj(raw);
  return {
    contactEmail: email(r.contactEmail, site.contactEmail),
    enrolmentEmail: email(r.enrolmentEmail, site.enrolmentEmail),
  };
}

export function normalizeEvent(raw: unknown, i: number): Webinar | null {
  const r = obj(raw);
  const start = iso(r.start);
  const title = text(r.title, "", 160);
  const registrationUrl = text(r.registrationUrl, "", 500);
  if (!start || !title || !isSafeUrl(registrationUrl)) return null;
  return {
    id: text(r.id, `event-${i}`, 80),
    label: text(r.label, "", 60) || undefined,
    title,
    description: text(r.description, "", 600),
    start,
    end: iso(r.end) ?? undefined,
    timeLabel: text(r.timeLabel, "", 80),
    registrationUrl,
  };
}

export function normalizeEvents(raw: unknown): Events {
  const r = obj(raw);
  const items = Array.isArray(r.items) ? r.items : defaultWebinars.items;
  return {
    enabled: typeof r.enabled === "boolean" ? r.enabled : defaultWebinars.enabled,
    items: items.map(normalizeEvent).filter((e): e is Webinar => e !== null),
  };
}

export function normalizeTestimonial(raw: unknown, i: number): EditableTestimonial | null {
  const r = obj(raw);
  const name = text(r.name, "", 120);
  if (!name) return null;
  const initials =
    text(r.initials, "", 4) ||
    name
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  return {
    id: text(r.id, `testimonial-${i}`, 80),
    name,
    initials,
    detail: text(r.detail, "", 200),
    startingPoint: text(r.startingPoint, "", 600),
    built: text(r.built, "", 600),
    advice: text(r.advice, "", 600),
  };
}

export function normalizeTestimonials(raw: unknown): EditableTestimonial[] {
  const items = Array.isArray(raw) ? raw : defaultTestimonials;
  return items.map(normalizeTestimonial).filter((t): t is EditableTestimonial => t !== null);
}

const recordLabel = (c: Cohort) => `${c.name} ${c.trainingStarts.slice(0, 4)}`;

function build(rows: Record<string, string>): SiteContent {
  const parse = (key: string) => {
    if (rows[key] === undefined) return undefined;
    try {
      return JSON.parse(rows[key]) as unknown;
    } catch {
      return undefined;
    }
  };
  const cohort = normalizeCohort(parse(CONTENT_KEYS.cohort));
  return {
    cohort,
    cohortRecordLabel: recordLabel(cohort),
    contact: normalizeContact(parse(CONTENT_KEYS.contact)),
    events: normalizeEvents(parse(CONTENT_KEYS.events)),
    testimonials: normalizeTestimonials(parse(CONTENT_KEYS.testimonials)),
  };
}

/** The defaults from content/site.ts (nothing saved yet, or no database). */
export const DEFAULT_CONTENT = build({});

/** Uncached read for the admin editor. Throws if the database can't be reached. */
export async function loadContentFresh(): Promise<SiteContent> {
  return build(await getSettings("content."));
}

/**
 * Current site content. Cached so pages stay fast; saving in /regal-academy
 * expires CONTENT_TAG so changes show immediately, and an edit made straight
 * in the database shows within about a minute.
 */
export async function getContent(): Promise<SiteContent> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("minutes");
  const [content, systeme] = await Promise.all([loadSaved(), getSystemeWebinar()]);
  return withSystemeWebinar(content, systeme);
}

async function loadSaved(): Promise<SiteContent> {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) return DEFAULT_CONTENT;
  try {
    return build(await getSettings("content."));
  } catch (err) {
    console.error("[content] could not read site content, using defaults", err);
    return DEFAULT_CONTENT;
  }
}

/**
 * Adds the webinar set on the systeme.io page (lib/systeme-webinar.ts) to the
 * events, so changing the date there updates the site with no admin edit. An
 * event saved in /regal-academy on the same day wins, so it can still be
 * overridden by hand. Respects the events on/off switch.
 */
function withSystemeWebinar(content: SiteContent, systeme: Webinar | null): SiteContent {
  if (!systeme || !content.events.enabled) return content;
  const day = (iso: string) => iso.slice(0, 10);
  const startDay = new Date(systeme.start).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const taken = content.events.items.some(
    (e) => new Date(e.start).toLocaleDateString("en-CA", { timeZone: "America/New_York" }) === startDay || day(e.start) === day(systeme.start),
  );
  if (taken) return content;
  const items = [...content.events.items, systeme].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  return { ...content, events: { ...content.events, items } };
}
