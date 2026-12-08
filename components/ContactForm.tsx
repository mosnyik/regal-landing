"use client";

import { useActionState } from "react";
import { submitEnquiry } from "@/app/actions";
import { initialFormState } from "@/lib/validation";
import { Field, FormMessage, SpamGuard, SubmitButton } from "./FormBits";

export function ContactForm() {
  const [state, action] = useActionState(submitEnquiry, initialFormState);

  if (state.status === "success") {
    return (
      <div className="form-success" role="status">
        <span className="kicker">Message sent</span>
        <h3 className="form-title">Thank You.</h3>
        <p>
          Thank you for contacting Regal Cyber Academy. A real person on our team will get back to you
          by email.
        </p>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="form">
      <div className="form-head">
        <p className="sub">Leave us a message and our team will get back to you via email.</p>
      </div>
      <FormMessage state={state} />
      <div className="field-row">
        <Field id="ct-name" name="fullName" label="Full Name" state={state} required autoComplete="name" />
        <Field
          id="ct-email"
          name="email"
          label="Email Address"
          type="email"
          inputMode="email"
          state={state}
          required
          autoComplete="email"
        />
      </div>
      <Field id="ct-exp" name="experience" label="Work Experience, if any" state={state}>
        {(p) => <textarea {...p} rows={3} placeholder="e.g. 3 years in IT support, internal audit…" />}
      </Field>
      <Field
        id="ct-industry"
        name="industry"
        label="Current or Previous Professional Industry"
        state={state}
        autoComplete="organization-title"
      />
      <Field id="ct-message" name="message" label="Message" state={state} required>
        {(p) => <textarea {...p} rows={5} />}
      </Field>
      <SpamGuard />
      <SubmitButton pendingLabel="Sending…" className="btn btn-dark btn-block">
        Send
      </SubmitButton>
    </form>
  );
}
