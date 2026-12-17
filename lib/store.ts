import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Storage for form submissions, in Supabase (Postgres). Tables are created by
 * supabase/schema.sql. Records use camelCase in the app (fullName) and
 * snake_case in the database (full_name); this file converts between them.
 *
 * Env (server only, never expose these to the browser):
 *   SUPABASE_URL         – https://<project>.supabase.co
 *   SUPABASE_SECRET_KEY  – a secret key (sb_secret_…) or the legacy service_role key
 */

export type Collection = "inquiries" | "enrollments" | "waitlist";

type Value = string | boolean | number | null | undefined;
export type StoredRecord = { id: string; createdAt: string; [key: string]: Value };
type Data = Record<string, Value>;

let client: SupabaseClient | null = null;

function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SECRET_KEY are not set");
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

const toSnake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const toCamel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

function toRow(data: Data) {
  const row: Record<string, Value> = {};
  for (const [k, v] of Object.entries(data)) if (v !== undefined) row[toSnake(k)] = v;
  return row;
}

/** Columns this app writes but never reads back (kept out of the dashboard and exports). */
const HIDDEN = new Set(["password_hash"]);

function fromRow(row: Record<string, unknown>): StoredRecord {
  const rec: Record<string, Value> = {};
  for (const [k, v] of Object.entries(row)) if (!HIDDEN.has(k)) rec[toCamel(k)] = v as Value;
  return rec as StoredRecord;
}

/** Postgres unique-constraint violation. */
const UNIQUE_VIOLATION = "23505";

/** True when an insert/update hit a unique index (the row already exists). */
export function isUniqueViolation(err: unknown) {
  return (err as { code?: string } | null)?.code === UNIQUE_VIOLATION;
}

export async function readAll(c: Collection): Promise<StoredRecord[]> {
  const { data, error } = await db().from(c).select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(fromRow);
}

/** Records with this email (stored lowercase), newest first. */
export async function findByEmail(c: Collection, email: string): Promise<StoredRecord[]> {
  const { data, error } = await db()
    .from(c)
    .select("*")
    .eq("email", email.toLowerCase())
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(fromRow);
}

export async function getById(c: Collection, id: string): Promise<StoredRecord | null> {
  const { data, error } = await db().from(c).select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? fromRow(data) : null;
}

export async function insert(c: Collection, data: Data): Promise<StoredRecord> {
  // Emails are stored lowercase so lookups by email are exact.
  const clean = typeof data.email === "string" ? { ...data, email: data.email.toLowerCase() } : data;
  const { data: row, error } = await db().from(c).insert(toRow(clean)).select().single();
  if (error) throw error;
  return fromRow(row);
}

/** Insert unless a record with the same email exists. Returns null on duplicate. */
export async function insertUniqueEmail(
  c: Collection,
  data: Data & { email: string },
): Promise<StoredRecord | null> {
  try {
    return await insert(c, data);
  } catch (err) {
    if (isUniqueViolation(err)) return null;
    throw err;
  }
}

/**
 * Update the record(s) matching `by` and return how many changed.
 * `unpaidOnly` only touches records with no payment yet (paid_at is null). The
 * check and the write are one database statement, so when two webhook
 * deliveries race, exactly one of them applies the payment.
 */
export async function update(
  c: Collection,
  by: { id: string } | { email: string },
  patch: Data,
  opts: { unpaidOnly?: boolean; loginNotSentOnly?: boolean } = {},
): Promise<number> {
  let q = db().from(c).update(toRow(patch));
  q = "id" in by ? q.eq("id", by.id) : q.eq("email", by.email.toLowerCase());
  if (opts.unpaidOnly) q = q.is("paid_at", null);
  if (opts.loginNotSentOnly) q = q.is("login_sent_at", null);
  const { data, error } = await q.select("id");
  if (error) throw error;
  return data.length;
}

/** A site setting from the `settings` table, or null if it isn't set. */
export async function getSetting(key: string): Promise<string | null> {
  const { data, error } = await db().from("settings").select("value").eq("key", key).maybeSingle();
  if (error) throw error;
  return data ? String(data.value) : null;
}

/** All settings whose key starts with `prefix`, as { key: value }. */
export async function getSettings(prefix: string): Promise<Record<string, string>> {
  const { data, error } = await db().from("settings").select("key, value").like("key", `${prefix}%`);
  if (error) throw error;
  return Object.fromEntries(data.map((r) => [String(r.key), String(r.value)]));
}

export async function setSetting(key: string, value: string): Promise<void> {
  const { error } = await db()
    .from("settings")
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) throw error;
}

export async function remove(c: Collection, by: { id: string } | { email: string }): Promise<number> {
  let q = db().from(c).delete();
  q = "id" in by ? q.eq("id", by.id) : q.eq("email", by.email.toLowerCase());
  const { data, error } = await q.select("id");
  if (error) throw error;
  return data.length;
}

/** Keep payment history, enrollment totals and first login in one transaction. */
export async function applyRegalPayment(payment: Data) {
  const { data, error } = await db().rpc("apply_regal_payment", { p: payment });
  if (error) throw error;
  return data as {
    action: "registered" | "completed" | "failed" | "ignored" | "duplicate";
    id: string;
    name: string | null;
  };
}
