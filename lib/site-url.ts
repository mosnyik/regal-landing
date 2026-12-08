/** The live site. */
export const PRODUCTION_URL = "https://www.regalcyberacademy.com";

/**
 * Absolute base URL (no trailing slash) for share previews and email links.
 * SITE_URL overrides it; Vercel production uses the live domain; preview
 * deployments use their own URL; local development uses localhost.
 */
export function siteUrl() {
  const url =
    process.env.SITE_URL ||
    (process.env.VERCEL_ENV === "production"
      ? PRODUCTION_URL
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000");
  return url.replace(/\/$/, "");
}
