/**
 * Converting between a wall-clock time in a time zone (what an admin types in
 * a datetime-local field, e.g. "2026-12-11T19:00" Eastern) and a UTC ISO
 * string (what is stored). Handles daylight-saving changes.
 */

function offsetMs(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - date.getTime();
}

/** "YYYY-MM-DDTHH:mm" in `timeZone` → UTC ISO string, or null if invalid. */
export function zonedToUtcIso(local: string, timeZone: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) return null;
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  let utc = guess - offsetMs(new Date(guess), timeZone);
  utc = guess - offsetMs(new Date(utc), timeZone); // settle across a DST change
  return Number.isNaN(utc) ? null : new Date(utc).toISOString();
}

/** UTC ISO string → "YYYY-MM-DDTHH:mm" in `timeZone` (for a datetime-local field). */
export function utcIsoToZoned(iso: string | undefined, timeZone: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() + offsetMs(d, timeZone)).toISOString().slice(0, 16);
}
