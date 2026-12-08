import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { EnrolmentStatus } from "@/content/site";
import { getSetting } from "@/lib/store";

/** Cache tag for the status: a Server Action that changes it can call updateTag(ENROLMENT_STATUS_TAG). */
export const ENROLMENT_STATUS_TAG = "enrolment-status";

/** Row in the Supabase `settings` table: key 'enrolment_status', value 'open' | 'closed'. */
export const ENROLMENT_STATUS_KEY = "enrolment_status";

/** Used when the database can't be reached, so the site keeps working. */
const FALLBACK: EnrolmentStatus = process.env.ENROLMENT_STATUS === "closed" ? "closed" : "open";

/**
 * Whether enrollment is open, read from the database. Cached so pages stay
 * fast; re-checked about every minute, so a change made in the database shows
 * on the site within a minute without a redeploy.
 */
export async function getEnrolmentStatus(): Promise<EnrolmentStatus> {
  "use cache";
  cacheTag(ENROLMENT_STATUS_TAG);
  cacheLife("minutes");
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
    console.warn(`[settings] Supabase is not configured; enrollment is "${FALLBACK}" (ENROLMENT_STATUS).`);
    return FALLBACK;
  }
  try {
    return (await getSetting(ENROLMENT_STATUS_KEY)) === "closed" ? "closed" : "open";
  } catch (err) {
    console.error("[settings] could not read enrolment status, using fallback", err);
    return FALLBACK;
  }
}
