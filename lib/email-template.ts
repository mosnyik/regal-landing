import { PRODUCTION_URL } from "@/lib/site-url";

/**
 * The branded layout for every email the site sends through Resend: dark teal
 * header with the logo, green accent bar, white card, dark footer.
 *
 * An email is described as a title plus a list of blocks; renderEmail turns
 * them into the HTML version and a matching plain-text version (sent together,
 * for email apps that block HTML and for better spam scores). Every value is
 * HTML-escaped, so student-entered text can't change the email.
 */

/** Images must load from the public site, never localhost or a preview URL. */
const LOGO_URL = `${PRODUCTION_URL}/brand/logo-on-dark.png`;
const SITE_LABEL = "regalcyberacademy.com";

const C = {
  page: "#f1f5f5",
  card: "#ffffff",
  border: "#e3e7e6",
  ink: "#0b2e33",
  muted: "#5f6b6a",
  accent: "#02c39a",
  teal: "#028090",
  tint: "#e6f2f3",
  warnBg: "#fff4e5",
  warnBorder: "#f0a030",
};
const FONT = "Inter,Arial,Helvetica,sans-serif";

export type EmailBlock =
  | { type: "p"; text: string }
  | { type: "small"; text: string }
  | { type: "heading"; text: string }
  | { type: "details"; rows: [label: string, value: string | undefined][] }
  | { type: "code"; label?: string; text: string }
  | { type: "button"; href: string; label: string }
  | { type: "notice"; text: string };

export type Email = {
  subject: string;
  /** Short line shown next to the subject in the inbox list. */
  preheader?: string;
  title: string;
  blocks: EmailBlock[];
};

export type Rendered = { subject: string; html: string; text: string };

export function renderEmail(e: Email): Rendered {
  return { subject: e.subject, html: toHtml(e), text: toText(e) };
}

/** Form fields as a details table: { fullName: "Ada" } → ["Full name", "Ada"]. */
export function fieldRows(fields: Record<string, string | boolean | undefined>): [string, string][] {
  return Object.entries(fields).map(([k, v]) => [
    humanize(k),
    v === undefined || v === "" ? "—" : typeof v === "boolean" ? (v ? "Yes" : "No") : v,
  ]);
}

/* ------------------------------------------------------------------ */

function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Escapes, then keeps line breaks. */
const lines = (s: string) => esc(s).replace(/\n/g, "<br>");

function humanize(key: string) {
  const words = key.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function block(b: EmailBlock): string {
  switch (b.type) {
    case "p":
      return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${C.muted};">${lines(b.text)}</p>`;
    case "small":
      return `<p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:${C.muted};">${lines(b.text)}</p>`;
    case "heading":
      return `<h2 style="margin:28px 0 12px;font-size:13px;line-height:1.3;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${C.teal};">${esc(b.text)}</h2>`;
    case "details":
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;border-collapse:collapse;">${b.rows
        .map(
          ([label, value]) =>
            `<tr><td valign="top" style="padding:8px 12px 8px 0;border-bottom:1px solid ${C.border};font-size:13px;line-height:1.5;color:${C.muted};white-space:nowrap;width:1%;">${esc(label)}</td><td valign="top" style="padding:8px 0;border-bottom:1px solid ${C.border};font-size:14px;line-height:1.5;color:${C.ink};font-weight:600;word-break:break-word;">${lines(value || "—")}</td></tr>`,
        )
        .join("")}</table>`;
    case "code":
      return `${
        b.label
          ? `<p style="margin:0 0 6px;font-size:13px;line-height:1.5;color:${C.muted};">${esc(b.label)}</p>`
          : ""
      }<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;"><tr><td align="center" bgcolor="${C.tint}" style="background:${C.tint};border:1px solid ${C.teal};border-radius:8px;padding:16px;font-family:'Courier New',Courier,monospace;font-size:24px;font-weight:700;letter-spacing:3px;color:${C.ink};word-break:break-all;">${esc(b.text)}</td></tr></table>`;
    case "button":
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;"><tr><td bgcolor="${C.ink}" style="background:${C.ink};border-radius:8px;"><a href="${esc(b.href)}" style="display:inline-block;padding:14px 26px;font-family:${FONT};font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">${esc(b.label)}</a></td></tr></table>`;
    case "notice":
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;"><tr><td bgcolor="${C.warnBg}" style="background:${C.warnBg};border-left:4px solid ${C.warnBorder};border-radius:6px;padding:12px 14px;font-size:14px;line-height:1.5;color:${C.ink};">${lines(b.text)}</td></tr></table>`;
  }
}

function toHtml(e: Email): string {
  const preheader = e.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(e.preheader)}</div>`
    : "";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${esc(e.subject)}</title>
<style>
  @media (max-width: 480px) {
    .rca-page { padding: 16px 8px !important; }
    .rca-body { padding: 24px 20px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${C.page};">
${preheader}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.page}" style="background:${C.page};">
  <tr>
    <td class="rca-page" align="center" style="padding:32px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background:${C.card};border-radius:12px;overflow:hidden;border:1px solid ${C.border};">
        <tr>
          <td bgcolor="${C.ink}" align="center" style="background:${C.ink};padding:28px 24px;">
            <a href="${PRODUCTION_URL}" style="text-decoration:none;"><img src="${LOGO_URL}" width="220" height="50" alt="Regal Cyber Academy" style="display:block;width:220px;max-width:100%;height:auto;border:0;color:#ffffff;font-family:Arial,sans-serif;font-size:18px;font-weight:bold;"></a>
          </td>
        </tr>
        <tr><td bgcolor="${C.accent}" style="background:${C.accent};height:4px;line-height:4px;font-size:0;">&nbsp;</td></tr>
        <tr>
          <td class="rca-body" style="padding:32px;font-family:${FONT};color:${C.ink};">
            <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;font-weight:700;color:${C.ink};">${esc(e.title)}</h1>
            ${e.blocks.map(block).join("\n            ")}
          </td>
        </tr>
        <tr>
          <td bgcolor="${C.ink}" align="center" style="background:${C.ink};padding:16px;font-family:${FONT};font-size:12px;color:rgba(247,244,238,0.7);">
            <a href="${PRODUCTION_URL}" style="color:${C.accent};text-decoration:none;">${SITE_LABEL}</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

function toText(e: Email): string {
  const out: string[] = [e.title, ""];
  for (const b of e.blocks) {
    switch (b.type) {
      case "p":
      case "small":
        out.push(b.text, "");
        break;
      case "heading":
        out.push(b.text.toUpperCase());
        break;
      case "details":
        out.push(...b.rows.map(([l, v]) => `${l}: ${v || "—"}`), "");
        break;
      case "code":
        out.push(`${b.label ? `${b.label}: ` : ""}${b.text}`, "");
        break;
      case "button":
        out.push(`${b.label}: ${b.href}`, "");
        break;
      case "notice":
        out.push(`! ${b.text}`, "");
        break;
    }
  }
  out.push("--", `Regal Cyber Academy · ${PRODUCTION_URL}`);
  return out.join("\n");
}
