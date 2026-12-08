import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Sign-in for the /regal-academy admin area. The password is ADMIN_TOKEN; the
 * cookie holds a value derived from it (not the token itself), so changing
 * ADMIN_TOKEN signs everyone out.
 */

export const ADMIN_PATH = "/regal-academy";
export const ADMIN_COOKIE = "rca_admin";
export const ADMIN_SESSION_SECONDS = 12 * 60 * 60;

function token() {
  return process.env.ADMIN_TOKEN || null;
}

export function isAdminConfigured() {
  return token() !== null;
}

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkAdminPassword(password: string) {
  const t = token();
  return t !== null && same(password, t);
}

export function adminSessionValue() {
  const t = token();
  if (!t) throw new Error("ADMIN_TOKEN is not set");
  return createHmac("sha256", t).update("admin-session-v1").digest("base64url");
}

export async function isAdminSession() {
  if (!isAdminConfigured()) return false;
  const value = (await cookies()).get(ADMIN_COOKIE)?.value;
  return Boolean(value && same(value, adminSessionValue()));
}
