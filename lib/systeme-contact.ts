import "server-only";

/**
 * Tags a buyer in Systeme.io when they paid outside a Systeme.io checkout
 * (the deposit plan's Stripe Payment Link). Adds "enrolled" and removes
 * "not-enrolled", like the New sale automation rule, so the webinar workflow
 * stops its last-chance emails. Never throws: a payment is recorded either way.
 *
 * Env:
 *   SYSTEME_API_KEY               – Systeme.io → Settings → Public API keys
 *   SYSTEME_ENROLLED_TAG_ID       – default 2362350 ("enrolled")
 *   SYSTEME_NOT_ENROLLED_TAG_ID   – default 2362358 ("not-enrolled")
 */
const API = "https://api.systeme.io/api";

export async function markSystemeEnrolled(email: string) {
  const key = process.env.SYSTEME_API_KEY?.trim();
  if (!key) {
    console.warn("[systeme] SYSTEME_API_KEY not set; tag the deposit buyer as enrolled by hand", email);
    return;
  }
  const enrolled = Number(process.env.SYSTEME_ENROLLED_TAG_ID || 2362350);
  const notEnrolled = Number(process.env.SYSTEME_NOT_ENROLLED_TAG_ID || 2362358);
  const headers = { "X-API-Key": key, accept: "application/json", "content-type": "application/json" };
  try {
    const found = await fetch(`${API}/contacts?email=${encodeURIComponent(email)}&limit=10`, { headers });
    if (!found.ok) throw new Error("lookup " + found.status);
    const list = (await found.json()) as { items?: { id: number; email: string }[] };
    let id = list.items?.find(c => c.email.toLowerCase() === email.toLowerCase())?.id;
    if (!id) {
      const made = await fetch(`${API}/contacts`, { method: "POST", headers, body: JSON.stringify({ email }) });
      if (!made.ok) throw new Error("create " + made.status);
      id = ((await made.json()) as { id: number }).id;
    }
    const tagged = await fetch(`${API}/contacts/${id}/tags`, { method: "POST", headers, body: JSON.stringify({ tagId: enrolled }) });
    if (!tagged.ok && tagged.status !== 422) throw new Error("tag " + tagged.status);
    const removed = await fetch(`${API}/contacts/${id}/tags/${notEnrolled}`, { method: "DELETE", headers });
    if (!removed.ok && removed.status !== 404) throw new Error("untag " + removed.status);
  } catch (err) {
    console.error("[systeme] Could not tag deposit buyer as enrolled", email, err);
  }
}
