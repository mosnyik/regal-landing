"use server";

import { updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_COOKIE,
  ADMIN_PATH,
  ADMIN_SESSION_SECONDS,
  adminSessionValue,
  checkAdminPassword,
  isAdminSession,
} from "@/lib/admin-session";
import { ENROLMENT_STATUS_KEY, ENROLMENT_STATUS_TAG } from "@/lib/settings";
import { setSetting } from "@/lib/store";

export async function adminSignIn(fd: FormData) {
  const password = String(fd.get("password") ?? "");
  if (!checkAdminPassword(password)) {
    await new Promise((r) => setTimeout(r, 1000)); // slow down guessing
    redirect(`${ADMIN_PATH}?error=1`);
  }
  (await cookies()).set(ADMIN_COOKIE, adminSessionValue(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: ADMIN_PATH,
    maxAge: ADMIN_SESSION_SECONDS,
  });
  redirect(ADMIN_PATH);
}

export async function adminSignOut() {
  (await cookies()).delete({ name: ADMIN_COOKIE, path: ADMIN_PATH });
  redirect(ADMIN_PATH);
}

export async function setEnrolmentStatus(fd: FormData) {
  if (!(await isAdminSession())) redirect(ADMIN_PATH);
  const status = fd.get("status") === "closed" ? "closed" : "open";
  try {
    await setSetting(ENROLMENT_STATUS_KEY, status);
  } catch (err) {
    console.error("[admin] could not save enrolment status", err);
    redirect(`${ADMIN_PATH}?error=save`);
  }
  // Every page reads the status through this tag: show the change right away.
  updateTag(ENROLMENT_STATUS_TAG);
  redirect(`${ADMIN_PATH}?saved=${status}`);
}
