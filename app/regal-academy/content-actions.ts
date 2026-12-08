"use server";

import { randomUUID } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { site } from "@/content/site";
import { ADMIN_PATH, isAdminSession } from "@/lib/admin-session";
import {
  CONTENT_KEYS,
  CONTENT_TAG,
  isSafeUrl,
  loadContentFresh,
  normalizeCohort,
  normalizeContact,
  type ContentSection,
} from "@/lib/content";
import { setSetting } from "@/lib/store";
import { zonedToUtcIso } from "@/lib/zoned-time";

/** Saves from the "Site content" tab. Every action checks the admin sign-in first. */

const back = (q: string) => redirect(`${ADMIN_PATH}?tab=content&${q}`);
const field = (fd: FormData, name: string, max = 2000) => String(fd.get(name) ?? "").trim().slice(0, max);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function requireAdmin() {
  if (!(await isAdminSession())) redirect(ADMIN_PATH);
}

async function save(section: ContentSection, value: unknown) {
  try {
    await setSetting(CONTENT_KEYS[section], JSON.stringify(value));
  } catch (err) {
    console.error(`[admin] could not save ${section}`, err);
    back("error=db");
  }
  updateTag(CONTENT_TAG); // the site shows the change on the next visit
  back(`saved=${section}`);
}

async function current() {
  try {
    return await loadContentFresh();
  } catch (err) {
    console.error("[admin] could not load content", err);
    return back("error=db");
  }
}

export async function saveCohort(fd: FormData) {
  await requireAdmin();
  const trainingStarts = field(fd, "trainingStarts");
  const lateEnrolmentCloses = field(fd, "lateEnrolmentCloses");
  if (!field(fd, "name") || !DATE.test(trainingStarts) || !DATE.test(lateEnrolmentCloses)) back("error=cohort");
  await save(
    "cohort",
    normalizeCohort({
      name: field(fd, "name", 80),
      trainingStarts,
      lateEnrolmentCloses,
      duration: field(fd, "duration", 60),
      format: field(fd, "format", 60),
    }),
  );
}

export async function saveContact(fd: FormData) {
  await requireAdmin();
  const contactEmail = field(fd, "contactEmail", 254);
  const enrolmentEmail = field(fd, "enrolmentEmail", 254);
  if (!EMAIL.test(contactEmail) || !EMAIL.test(enrolmentEmail)) back("error=contact");
  await save("contact", normalizeContact({ contactEmail, enrolmentEmail }));
}

export async function setEventsEnabled(fd: FormData) {
  await requireAdmin();
  const { events } = await current();
  await save("events", { ...events, enabled: fd.get("enabled") === "on" });
}

export async function saveEvent(fd: FormData) {
  await requireAdmin();
  const start = zonedToUtcIso(field(fd, "start"), site.timeZone);
  const endRaw = field(fd, "end");
  const end = endRaw ? zonedToUtcIso(endRaw, site.timeZone) : undefined;
  const title = field(fd, "title", 160);
  const registrationUrl = field(fd, "registrationUrl", 500);
  if (!title || !start || end === null || !isSafeUrl(registrationUrl)) back("error=event");
  if (end && start && end <= start) back("error=event-end");

  const id = field(fd, "id", 80) || randomUUID();
  const event = {
    id,
    label: field(fd, "label", 60) || undefined,
    title,
    description: field(fd, "description", 600),
    start: start!,
    end: end ?? undefined,
    timeLabel: field(fd, "timeLabel", 80),
    registrationUrl,
  };
  const { events } = await current();
  const exists = events.items.some((e) => e.id === id);
  const items = exists ? events.items.map((e) => (e.id === id ? event : e)) : [...events.items, event];
  items.sort((a, b) => a.start.localeCompare(b.start));
  await save("events", { ...events, items });
}

export async function deleteEvent(fd: FormData) {
  await requireAdmin();
  const id = field(fd, "id", 80);
  const { events } = await current();
  await save("events", { ...events, items: events.items.filter((e) => e.id !== id) });
}

export async function saveTestimonial(fd: FormData) {
  await requireAdmin();
  const name = field(fd, "name", 120);
  if (!name) back("error=testimonial");
  const id = field(fd, "id", 80) || randomUUID();
  const item = {
    id,
    name,
    initials: field(fd, "initials", 4),
    detail: field(fd, "detail", 200),
    startingPoint: field(fd, "startingPoint", 600),
    built: field(fd, "built", 600),
    advice: field(fd, "advice", 600),
  };
  const { testimonials } = await current();
  const exists = testimonials.some((t) => t.id === id);
  await save("testimonials", exists ? testimonials.map((t) => (t.id === id ? item : t)) : [...testimonials, item]);
}

export async function deleteTestimonial(fd: FormData) {
  await requireAdmin();
  const id = field(fd, "id", 80);
  const { testimonials } = await current();
  await save(
    "testimonials",
    testimonials.filter((t) => t.id !== id),
  );
}
