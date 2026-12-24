import type { NextRequest } from "next/server";
import { googleCalendarUrl, icsFile } from "@/lib/webinar-calendar";

/**
 * Short "Add to calendar" link for the webinar SMS: regalcyberacademy.com/cal
 * iPhone, iPad and Mac get the calendar file (opens in Apple Calendar);
 * everyone else goes to Google Calendar. Always the next webinar.
 */
export async function GET(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? "";
  if (/iPhone|iPad|iPod|Macintosh/i.test(ua)) {
    return new Response(icsFile(), {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'inline; filename="regal-cyber-webinar.ics"',
        "Cache-Control": "no-store",
      },
    });
  }
  return new Response(null, {
    status: 302,
    headers: { Location: googleCalendarUrl(), "Cache-Control": "no-store" },
  });
}
