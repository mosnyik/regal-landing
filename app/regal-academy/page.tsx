import type { Metadata } from "next";
import { Suspense } from "react";
import { ADMIN_PATH, isAdminConfigured, isAdminSession } from "@/lib/admin-session";
import { ENROLMENT_STATUS_KEY } from "@/lib/settings";
import { getSetting, readAll, type StoredRecord } from "@/lib/store";
import Link from "next/link";
import { connection } from "next/server";
import { LOGIN_EMAIL_MAX_ATTEMPTS } from "@/lib/login-email";
import { adminSignIn, adminSignOut, resendLoginEmail, setEnrolmentStatus } from "./actions";
import { ContentPanel } from "./content-panel";

export const metadata: Metadata = {
  title: "Admin | Regal Cyber Academy",
  robots: { index: false, follow: false },
};

export default function AdminPage({ searchParams }: PageProps<"/regal-academy">) {
  return (
    <main id="top" className="legal admin">
      <div className="wrap">
        <p className="kicker">Regal Cyber Academy · Admin</p>
        <Suspense fallback={<p>Loading…</p>}>
          <Panel searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

const STATUS_LABEL: Record<string, string> = {
  paid: "Paid in full",
  "instalment-1-paid": "Plan: instalment 1 paid",
};

function date(v: unknown) {
  if (!v) return "—";
  return new Date(String(v)).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/New_York",
  });
}

const text = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : String(v));

async function Panel({ searchParams }: Pick<PageProps<"/regal-academy">, "searchParams">) {
  // Request time only: never start database reads in a prerender or prefetch.
  await connection();
  const sp = await searchParams;

  if (!isAdminConfigured()) {
    return (
      <>
        <h1>Admin Is Not Set Up.</h1>
        <p className="notice">Add an ADMIN_TOKEN environment variable on Vercel, then redeploy.</p>
      </>
    );
  }

  if (!(await isAdminSession())) {
    return (
      <>
        <h1>Sign In.</h1>
        {sp.error === "1" && <p className="notice">That password is not correct.</p>}
        <form action={adminSignIn} className="form" style={{ maxWidth: 420, width: "100%" }}>
          <div className="field">
            <label htmlFor="admin-password">Admin password</label>
            <input id="admin-password" type="password" name="password" required autoComplete="current-password" />
          </div>
          <button className="btn" type="submit">
            Sign in
          </button>
        </form>
      </>
    );
  }

  if (sp.tab === "content") {
    return (
      <>
        <AdminHeader active="content" />
        <ContentPanel searchParams={sp} />
      </>
    );
  }

  let status: "open" | "closed" | null = null;
  let enrollments: StoredRecord[] = [];
  let waitlist: StoredRecord[] = [];
  let loadError = false;
  try {
    [status, enrollments, waitlist] = await Promise.all([
      getSetting(ENROLMENT_STATUS_KEY).then((v) => (v === "closed" ? "closed" : "open")),
      readAll("enrollments"),
      readAll("waitlist"),
    ]);
  } catch (err) {
    console.error("[admin] could not load data", err);
    loadError = true;
  }

  const isOpen = status === "open";
  // Paid = Stripe confirmed it (the webhook sets paidAt). Nothing else counts.
  const enrolled = enrollments.filter((r) => r.paidAt);
  const unpaid = enrollments.filter((r) => !r.paidAt);
  const subscribed = waitlist.filter((r) => r.subscribed !== false);

  return (
    <>
      <AdminHeader active="students" />

      {(sp.saved === "open" || sp.saved === "closed") && (
        <p className="notice">Saved. Enrollment is now {sp.saved} across the site.</p>
      )}
      {typeof sp.login === "string" && LOGIN_NOTICE[sp.login] && <p className="notice">{LOGIN_NOTICE[sp.login]}</p>}
      {(sp.error === "save" || loadError) && (
        <p className="notice">Could not reach the database. Check the Supabase settings and try again.</p>
      )}

      {status && (
        <>
          <h2>Enrollment</h2>
          <p>
            Enrollment is currently <strong>{isOpen ? "OPEN" : "CLOSED"}</strong>.{" "}
            {isOpen
              ? "Every button reads “Enroll Now” and opens the enrollment form."
              : "Every button reads “Join the Waitlist” and the enrollment form is turned off."}
          </p>
          <form action={setEnrolmentStatus}>
            <input type="hidden" name="status" value={isOpen ? "closed" : "open"} />
            <button className="btn" type="submit">
              {isOpen ? "Close enrollment" : "Open enrollment"}
            </button>
          </form>
        </>
      )}

      {!loadError && (
        <>
          <div className="admin-stats">
            <Stat n={enrolled.length} label="Enrolled (paid)" />
            <Stat n={enrolled.filter((r) => r.paymentStatus === "instalment-1-paid").length} label="On payment plan" />
            <Stat n={unpaid.length} label="Started, not paid" />
            <Stat n={subscribed.length} label="On waitlist" />
          </div>

          <Heading title="Enrolled Students" count={enrolled.length} exportName="enrolled" />
          <EnrollmentTable rows={enrolled} paid empty="No paid enrollments yet." />

          <Heading title="Started But Not Paid" count={unpaid.length} exportName="unpaid" />
          <p>Filled in the form but haven&apos;t finished paying. Worth a follow-up.</p>
          <EnrollmentTable rows={unpaid} paid={false} empty="Nobody is waiting to pay." />

          <Heading title="Waitlist" count={waitlist.length} exportName="waitlist" />
          {waitlist.length === 0 ? (
            <p className="admin-empty">Nobody on the waitlist yet.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Joined</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Emails</th>
                  </tr>
                </thead>
                <tbody>
                  {waitlist.map((r) => (
                    <tr key={r.id}>
                      <td>{date(r.createdAt)}</td>
                      <td>{text(r.fullName)}</td>
                      <td>
                        <a href={`mailto:${text(r.email)}`}>{text(r.email)}</a>
                      </td>
                      <td>{r.subscribed === false ? `Unsubscribed ${date(r.unsubscribedAt)}` : "Subscribed"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}

function AdminHeader({ active }: { active: "students" | "content" }) {
  return (
    <>
      <div className="admin-row" style={{ justifyContent: "space-between", width: "100%" }}>
        <h1>Dashboard.</h1>
        <form action={adminSignOut}>
          <button className="btn btn-outline" type="submit">
            Sign out
          </button>
        </form>
      </div>
      <nav className="admin-tabs" aria-label="Admin sections">
        <Link href={ADMIN_PATH} aria-current={active === "students" ? "page" : undefined}>
          Students &amp; enrollment
        </Link>
        <Link href={`${ADMIN_PATH}?tab=content`} aria-current={active === "content" ? "page" : undefined}>
          Site content
        </Link>
      </nav>
    </>
  );
}

const LOGIN_NOTICE: Record<string, string> = {
  sent: "Login email sent. The student received a new temporary password.",
  failed: `The login email failed again after ${LOGIN_EMAIL_MAX_ATTEMPTS} attempts. Check the email settings (Resend) and try again.`,
  "not-allowed": "That student's login email has already been sent or is still being retried.",
  db: "Could not reach the database. Try again.",
};

/** Sent, being retried, or failed after every attempt (then: Resend button). */
function LoginEmailStatus({ r }: { r: StoredRecord }) {
  if (r.loginSentAt) return <>Sent {date(r.loginSentAt)}</>;
  const failures = Number(r.loginEmailAttempts ?? 0);
  if (failures < LOGIN_EMAIL_MAX_ATTEMPTS) {
    return <>{failures ? `Retrying (${failures} of ${LOGIN_EMAIL_MAX_ATTEMPTS} failed)` : "Not sent"}</>;
  }
  return (
    <form action={resendLoginEmail}>
      <span className="admin-hint" title={text(r.loginEmailError)}>
        Failed {failures} times
      </span>
      <input type="hidden" name="id" value={r.id} />
      <button className="btn btn-outline btn-sm" type="submit">
        Resend login email
      </button>
    </form>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="admin-stat">
      <b>{n}</b>
      <span>{label}</span>
    </div>
  );
}

function Heading({ title, count, exportName }: { title: string; count: number; exportName: string }) {
  return (
    <div className="admin-row">
      <h2>
        {title} ({count})
      </h2>
      {count > 0 && (
        <a className="btn btn-outline btn-sm" href={`${ADMIN_PATH}/export/${exportName}`} style={{ marginTop: "1.6rem" }}>
          Download CSV
        </a>
      )}
    </div>
  );
}

function EnrollmentTable({ rows, paid, empty }: { rows: StoredRecord[]; paid: boolean; empty: string }) {
  if (rows.length === 0) return <p className="admin-empty">{empty}</p>;
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Form filled</th>
            <th>Name</th>
            <th>Email</th>
            {paid && (
              <>
                <th>Paid</th>
                <th>Payment</th>
                <th>Amount</th>
                <th>Cohort</th>
                <th>Login email</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{date(r.createdAt)}</td>
              <td>{text(r.fullName)}</td>
              <td>
                <a href={`mailto:${text(r.email)}`}>{text(r.email)}</a>
              </td>
              {paid && (
                <>
                  <td>{date(r.paidAt)}</td>
                  <td>{STATUS_LABEL[String(r.paymentStatus)] ?? text(r.paymentStatus)}</td>
                  <td>{r.amountPaid ? `$${Number(r.amountPaid).toLocaleString("en-US")}` : "—"}</td>
                  <td>{text(r.cohort)}</td>
                  <td>
                    <LoginEmailStatus r={r} />
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
