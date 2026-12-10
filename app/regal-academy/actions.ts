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
import { type PaymentOption } from "@/content/site";
import { getContent } from "@/lib/content";
import { LOGIN_EMAIL_MAX_ATTEMPTS, sendLoginEmail } from "@/lib/login-email";
import { generatePassword, hashPassword } from "@/lib/password";
import { getById, setSetting, update } from "@/lib/store";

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

/**
 * "Resend login email": only for a paid student whose login email failed all
 * automatic attempts. Issues a new temporary password (only its hash is
 * stored, so the old one can't be re-sent) and sends it with the same retries.
 */
export async function resendLoginEmail(fd: FormData) {
  if (!(await isAdminSession())) redirect(ADMIN_PATH);
  const id = String(fd.get("id") ?? "");

  let outcome: "sent" | "failed" | "not-allowed" | "db";
  try {
    const record = await getById("enrollments", id);
    const failures = Number(record?.loginEmailAttempts ?? 0);
    if (!record?.paidAt || record.loginSentAt || failures < LOGIN_EMAIL_MAX_ATTEMPTS || !record.email) {
      outcome = "not-allowed";
    } else {
      const password = generatePassword();
      // Only while the login is still unsent: a double click can't send two passwords.
      const claimed = await update(
        "enrollments",
        { id },
        { passwordHash: hashPassword(password), mustChangePassword: true },
        { loginNotSentOnly: true },
      );
      if (!claimed) {
        outcome = "not-allowed";
      } else {
        const { cohort, contact } = await getContent();
        const email = String(record.email);
        const plan: PaymentOption = record.paymentPlan === "plan" ? "plan" : "full";
        const sent = await sendLoginEmail(
          {
            enrollmentId: id,
            to: email,
            replyTo: contact.contactEmail,
            cohort,
            contactEmail: contact.contactEmail,
            name: record.fullName ? String(record.fullName) : undefined,
            plan,
            username: record.username ? String(record.username) : email,
            password,
            amount: record.amountPaid != null ? String(record.amountPaid) : undefined,
          },
          failures,
        );
        outcome = sent ? "sent" : "failed";
      }
    }
  } catch (err) {
    console.error("[admin] resend login email", err);
    outcome = "db";
  }
  redirect(`${ADMIN_PATH}?login=${outcome}`);
}
