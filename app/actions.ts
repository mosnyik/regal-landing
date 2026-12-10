"use server";

import { headers } from "next/headers";
import { site, type PaymentOption } from "@/content/site";
import { getContent } from "@/lib/content";
import { getEnrolmentStatus } from "@/lib/settings";
import { paymentLinkUrl } from "@/lib/stripe";
import { checkSpam } from "@/lib/spam";
import { findByEmail, insert, insertUniqueEmail, isUniqueViolation, update } from "@/lib/store";
import { fieldRows, renderEmail } from "@/lib/email-template";
import { sendMail } from "@/lib/mail";
import { unsubscribeUrl, verifyUnsubscribeToken } from "@/lib/tokens";
import { type FieldErrors, type FormState, isEmail, str } from "@/lib/validation";

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

const GENERIC_ERROR =
  "Sorry, something went wrong and your submission was not sent. Please try again, or email us directly.";

function invalid(errors: FieldErrors, values: Record<string, string>): FormState {
  return {
    status: "error",
    message: "Please correct the highlighted fields.",
    errors,
    values,
  };
}

/* ------------------------------------------------------------------ */
/* Contact inquiry                                                     */
/* ------------------------------------------------------------------ */

export async function submitEnquiry(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = {
    fullName: str(fd, "fullName", 120),
    email: str(fd, "email", 254),
    experience: str(fd, "experience", 1000),
    industry: str(fd, "industry", 160),
    message: str(fd, "message", 5000),
  };

  const errors: FieldErrors = {};
  if (!values.fullName) errors.fullName = "Please enter your full name.";
  if (!values.email) errors.email = "Please enter your email address.";
  else if (!isEmail(values.email)) errors.email = "Please enter a valid email address.";
  if (values.message.length < 10) errors.message = "Please enter a message (at least 10 characters).";
  if (Object.keys(errors).length) return invalid(errors, values);

  const spam = checkSpam(fd, await clientIp());
  if (!spam.ok) {
    return spam.silent
      ? { status: "success" }
      : { status: "error", message: spam.message, values };
  }

  try {
    await insert("inquiries", values);
    await sendMail({
      to: (await getContent()).contact.contactEmail,
      replyTo: values.email,
      ...renderEmail({
        subject: `Website enquiry from ${values.fullName}`,
        preheader: values.message.slice(0, 120),
        title: "New message from the website",
        blocks: [
          { type: "details", rows: fieldRows(values) },
          { type: "small", text: "Reply to this email to answer them directly." },
        ],
      }),
    });
    return { status: "success" };
  } catch (err) {
    console.error("[inquiry]", err);
    return { status: "error", message: GENERIC_ERROR, values };
  }
}

/* ------------------------------------------------------------------ */
/* Enrollment                                                           */
/* ------------------------------------------------------------------ */

export async function submitEnrolment(_prev: FormState, fd: FormData): Promise<FormState> {
  if ((await getEnrolmentStatus()) !== "open") {
    return {
      status: "error",
      message: "Enrollment for this cohort is closed. Please join the waitlist instead.",
    };
  }

  const values = {
    fullName: str(fd, "fullName", 120),
    email: str(fd, "email", 254),
  };
  const consent = fd.get("consent") === "on";
  const plan: PaymentOption = fd.get("plan") === "plan" ? "plan" : "full";

  const errors: FieldErrors = {};
  if (!values.fullName) errors.fullName = "Please enter your full name.";
  if (!values.email) errors.email = "Please enter your email address.";
  else if (!isEmail(values.email)) errors.email = "Please enter a valid email address.";
  if (!consent) errors.consent = "Please check the consent box to continue.";
  if (Object.keys(errors).length) return invalid(errors, values);

  const spam = checkSpam(fd, await clientIp());
  if (!spam.ok) {
    return spam.silent
      ? { status: "success" }
      : { status: "error", message: spam.message, values };
  }

  // Only the student's details are saved here. Payment details (option,
  // cohort, date, amount) are written by the Stripe webhook once paid.
  const details = { ...values, email: values.email.toLowerCase(), consent: true };

  let enrollmentId: string;
  let isNew = false;
  try {
    const existing = await findByEmail("enrollments", details.email);

    // Already paid: nothing to pay, send them to the academy.
    if (existing.some((r) => r.paidAt)) {
      return { status: "success", outcome: "enrolled", redirectTo: site.learningUrl };
    }

    const unpaid = existing.find((r) => !r.paidAt);
    if (unpaid) {
      // Came back without finishing: reuse their record (refresh details) and continue.
      await update("enrollments", { id: unpaid.id }, details, { unpaidOnly: true });
      enrollmentId = unpaid.id;
    } else {
      try {
        enrollmentId = (await insert("enrollments", details)).id;
        isNew = true;
      } catch (err) {
        // A double-submit raced us: the database allows one unpaid record per email.
        if (!isUniqueViolation(err)) throw err;
        const again = (await findByEmail("enrollments", details.email)).find((r) => !r.paidAt);
        if (!again) throw err;
        enrollmentId = again.id;
      }
    }
  } catch (err) {
    console.error("[enrollment]", err);
    return { status: "error", message: GENERIC_ERROR, values };
  }

  if (isNew) {
    try {
      await sendMail({
        to: (await getContent()).contact.enrolmentEmail,
        replyTo: values.email,
        ...renderEmail({
          subject: `New enrollment form: ${values.fullName}`,
          title: "New enrollment form",
          blocks: [
            { type: "p", text: "A student filled in the enrollment form and is going to payment. They have not paid yet." },
            { type: "details", rows: [...fieldRows(values), ["Record id", enrollmentId]] },
            { type: "small", text: "You'll get another email when Stripe confirms the payment." },
          ],
        }),
      });
    } catch (mailErr) {
      // The details are saved; don't block the learner from paying.
      console.error("[enrollment:mail]", mailErr);
    }
  }

  // Hand off to the Stripe Payment Link for the chosen option.
  return {
    status: "success",
    outcome: isNew ? "pay" : "resume",
    redirectTo: paymentLinkUrl({ plan, enrollmentId, email: details.email }),
  };
}

/* ------------------------------------------------------------------ */
/* Waitlist                                                            */
/* ------------------------------------------------------------------ */

export async function joinWaitlist(_prev: FormState, fd: FormData): Promise<FormState> {
  if ((await getEnrolmentStatus()) !== "closed") {
    return { status: "error", message: "Enrollment is currently open. Please use the enrollment form." };
  }

  const values = { fullName: str(fd, "fullName", 120), email: str(fd, "email", 254) };
  const consent = fd.get("consent") === "on";

  const errors: FieldErrors = {};
  if (!values.fullName) errors.fullName = "Please enter your full name.";
  if (!values.email) errors.email = "Please enter your email address.";
  else if (!isEmail(values.email)) errors.email = "Please enter a valid email address.";
  if (!consent) errors.consent = "Please check the consent box to join the waitlist.";
  if (Object.keys(errors).length) return invalid(errors, values);

  const spam = checkSpam(fd, await clientIp());
  if (!spam.ok) {
    return spam.silent
      ? { status: "success" }
      : { status: "error", message: spam.message, values };
  }

  try {
    const record = await insertUniqueEmail("waitlist", {
      ...values,
      consent: true,
      subscribed: true,
    });
    if (!record) {
      return {
        status: "error",
        message: "This email address is already on the waitlist. We will email you when enrollment opens.",
        values,
      };
    }
    try {
      await sendMail({
        to: (await getContent()).contact.contactEmail,
        ...renderEmail({
          subject: `New waitlist sign-up: ${values.fullName}`,
          title: "New waitlist sign-up",
          blocks: [
            { type: "details", rows: fieldRows(values) },
            { type: "small", text: `Their unsubscribe link: ${unsubscribeUrl(values.email)}` },
          ],
        }),
      });
    } catch (mailErr) {
      console.error("[waitlist:mail]", mailErr);
    }
    return { status: "success" };
  } catch (err) {
    console.error("[waitlist]", err);
    return { status: "error", message: GENERIC_ERROR, values };
  }
}

/* ------------------------------------------------------------------ */
/* Unsubscribe                                                         */
/* ------------------------------------------------------------------ */

export async function unsubscribe(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email", 254).toLowerCase();
  const token = str(fd, "token", 200);
  if (!email || !token || !verifyUnsubscribeToken(email, token)) {
    return {
      status: "error",
      message: "This unsubscribe link is invalid or has expired. Please email us and we will remove you.",
    };
  }
  try {
    await update("waitlist", { email }, {
      subscribed: false,
      unsubscribedAt: new Date().toISOString(),
    });
    return { status: "success" };
  } catch (err) {
    console.error("[unsubscribe]", err);
    return { status: "error", message: GENERIC_ERROR };
  }
}
