import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Webinar } from "@/content/site";
import { zonedToUtcIso } from "@/lib/zoned-time";

/**
 * The next webinar, read straight from the systeme.io registration page.
 *
 * The systeme.io landing page carries a "WEBINAR SETTINGS" box in its footer
 * code (window.RG_WEBINAR = { title, date, time, link, passcode }). Whatever is
 * typed there is the single source of truth: this reads the public page, takes
 * the title, date and time, and turns them into an event for the banner, the
 * hero card and /webinars. The meeting link and passcode are never read.
 *
 * Set SYSTEME_WEBINAR_URL to another page to read from, or to "off" to stop.
 */

export const SYSTEME_WEBINAR_TAG = "systeme-webinar";
const DEFAULT_URL = "https://webinar.regalcyberacademy.com/free-webinar";
const TIME_ZONE = "America/New_York";
const LENGTH_MINUTES = 60;

const field = (src: string, name: string) =>
  new RegExp(`\\b${name}\\s*:\\s*(["'])((?:(?!\\1).){0,300})\\1`).exec(src)?.[2]?.trim() ?? "";

function timeLabel(startIso: string, endIso: string) {
  const fmt = (iso: string) =>
    new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
  return `${fmt(startIso)} – ${fmt(endIso)} ET`;
}

/** Pure parser, exported for testing: page HTML → event, or null. */
export function parseSystemeWebinar(html: string, registrationUrl: string): Webinar | null {
  const at = html.indexOf("RG_WEBINAR");
  if (at < 0) return null;
  const box = html.slice(at, at + 3000);
  const title = field(box, "title");
  const date = field(box, "date");
  const time = field(box, "time");
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{1,2}:\d{2}$/.test(time)) return null;
  const start = zonedToUtcIso(`${date}T${time.padStart(5, "0")}`, TIME_ZONE);
  if (!start) return null;
  const end = new Date(Date.parse(start) + LENGTH_MINUTES * 60_000).toISOString();
  return {
    id: `systeme-${date}`,
    label: "Free live webinar",
    title,
    description:
      "What GRC professionals actually do, the roles available and how to build the skills employers look for.",
    start,
    end,
    timeLabel: timeLabel(start, end),
    registrationUrl,
  };
}

/** Cached for a few minutes; returns null if the page can't be read. */
export async function getSystemeWebinar(): Promise<Webinar | null> {
  "use cache";
  cacheTag(SYSTEME_WEBINAR_TAG);
  cacheLife("minutes");
  const url = process.env.SYSTEME_WEBINAR_URL?.trim() || DEFAULT_URL;
  if (url === "off") return null;
  try {
    const res = await fetch(url, { headers: { "user-agent": "regal-landing/1.0" }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return parseSystemeWebinar(await res.text(), url);
  } catch (err) {
    console.error("[systeme-webinar] could not read the webinar page", err);
    return null;
  }
}
