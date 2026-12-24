/**
 * The weekly free webinar, for the "Add to calendar" links in the systeme.io emails.
 * Change these if the day, time, title or Zoom link ever change.
 */
export const webinar = {
  title: "Breaking Into Cybersecurity: free live webinar with Coach Debbie",
  weekday: 3, // 0 = Sunday ... 3 = Wednesday
  hour: 20, // 8 PM, US Eastern time
  minute: 0,
  minutes: 60, // length; the link moves to next week once the webinar is over (9 PM ET)
  timeZone: "America/New_York",
  zoom: "https://us06web.zoom.us/j/81634854714",
  meetingId: "816 3485 4714",
};

function zoneParts(ms: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(ms));
  const o: Record<string, number> = {};
  for (const p of parts) if (p.type !== "literal") o[p.type] = Number(p.value);
  return { y: o.year, m: o.month, d: o.day, h: o.hour % 24, mi: o.minute };
}

/** UTC time of a wall-clock time in the given time zone (handles daylight saving). */
function zonedToUtc(y: number, m: number, d: number, h: number, mi: number, timeZone: string) {
  const want = Date.UTC(y, m - 1, d, h, mi);
  let guess = want + 5 * 3600000;
  for (let i = 0; i < 3; i++) {
    const p = zoneParts(guess, timeZone);
    guess += want - Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi);
  }
  return guess;
}

/** Start and end of the next webinar that has not finished yet. */
export function nextWebinar(now = Date.now()) {
  const today = zoneParts(now, webinar.timeZone);
  const base = Date.UTC(today.y, today.m - 1, today.d);
  for (let k = 0; k < 8; k++) {
    const day = new Date(base + k * 86400000);
    if (day.getUTCDay() !== webinar.weekday) continue;
    const start = zonedToUtc(
      day.getUTCFullYear(),
      day.getUTCMonth() + 1,
      day.getUTCDate(),
      webinar.hour,
      webinar.minute,
      webinar.timeZone,
    );
    const end = start + webinar.minutes * 60000;
    if (end > now) return { start: new Date(start), end: new Date(end) };
  }
  throw new Error("No upcoming webinar found");
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

function details() {
  return [
    "Join on Zoom: " + webinar.zoom,
    "Meeting ID: " + webinar.meetingId,
    "",
    "The room opens about 10 minutes before we start.",
  ].join("\n");
}

export function googleCalendarUrl(now = Date.now()) {
  const { start, end } = nextWebinar(now);
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: webinar.title,
    dates: stamp(start) + "/" + stamp(end),
    details: details(),
    location: webinar.zoom,
    ctz: webinar.timeZone,
  });
  return "https://calendar.google.com/calendar/render?" + q.toString();
}

const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

/** Folds lines longer than 75 characters, as the calendar file format requires. */
function fold(line: string) {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 75) {
    out.push(rest.slice(0, 75));
    rest = " " + rest.slice(75);
  }
  out.push(rest);
  return out.join("\r\n");
}

export function icsFile(now = Date.now()) {
  const { start, end } = nextWebinar(now);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Regal Cyber Academy//Webinar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:webinar-" + stamp(start) + "@regalcyberacademy.com",
    "DTSTAMP:" + stamp(new Date(now)),
    "DTSTART:" + stamp(start),
    "DTEND:" + stamp(end),
    "SUMMARY:" + icsText(webinar.title),
    "DESCRIPTION:" + icsText(details()),
    "LOCATION:" + icsText(webinar.zoom),
    "URL:" + webinar.zoom,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + icsText(webinar.title),
    "TRIGGER:-PT30M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
