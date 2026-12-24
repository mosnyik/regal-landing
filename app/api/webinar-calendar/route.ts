import type { NextRequest } from "next/server";
import { googleCalendarUrl, icsFile } from "@/lib/webinar-calendar";

/**
 * "Add to calendar" links used in the webinar emails. Always points at the next webinar.
 *
 *   GET /api/webinar-calendar?type=google → opens Google Calendar with the event filled in
 *   GET /api/webinar-calendar?type=ics    → calendar file for Apple Calendar and Outlook
 */
export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type");
  if (type === "google") {
    return new Response(null, {
      status: 302,
      headers: { Location: googleCalendarUrl(), "Cache-Control": "no-store" },
    });
  }
  return new Response(icsFile(), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="regal-cyber-webinar.ics"',
      "Cache-Control": "no-store",
    },
  });
}
