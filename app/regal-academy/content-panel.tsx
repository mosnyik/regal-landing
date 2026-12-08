import { site, type Webinar } from "@/content/site";
import { DEFAULT_CONTENT, loadContentFresh, type EditableTestimonial, type SiteContent } from "@/lib/content";
import { utcIsoToZoned } from "@/lib/zoned-time";
import {
  deleteEvent,
  deleteTestimonial,
  saveCohort,
  saveContact,
  saveEvent,
  saveTestimonial,
  setEventsEnabled,
} from "./content-actions";

/** "Site content" tab of /regal-academy: cohort dates, events, testimonials, contact details. */

const SAVED: Record<string, string> = {
  cohort: "Cohort details saved.",
  contact: "Contact details saved.",
  events: "Events saved.",
  testimonials: "Testimonials saved.",
};
const ERRORS: Record<string, string> = {
  db: "Could not reach the database. Check the Supabase settings and try again.",
  cohort: "Cohort not saved: the name and both dates are required.",
  contact: "Contact details not saved: please enter two valid email addresses.",
  event: "Event not saved: it needs a title, a start date and time, and a registration link (https://… or /page).",
  "event-end": "Event not saved: the end must be after the start.",
  testimonial: "Testimonial not saved: the name is required.",
};

type SP = Record<string, string | string[] | undefined>;

export async function ContentPanel({ searchParams: sp }: { searchParams: SP }) {
  let content: SiteContent = DEFAULT_CONTENT;
  let loadError = false;
  try {
    content = await loadContentFresh();
  } catch (err) {
    console.error("[admin] could not load content", err);
    loadError = true;
  }
  const { cohort, contact, events, testimonials } = content;
  const saved = typeof sp.saved === "string" ? SAVED[sp.saved] : undefined;
  const error = loadError ? ERRORS.db : typeof sp.error === "string" ? ERRORS[sp.error] : undefined;

  return (
    <>
      <p>
        Changes here appear on the website straight away. Nothing else on the page (design, wording of the
        sections) is affected.
      </p>
      {saved && <p className="notice">{saved}</p>}
      {error && <p className="notice notice-error">{error}</p>}

      {/* ---------------- Cohort ---------------- */}
      <h2>Cohort</h2>
      <form action={saveCohort} className="form admin-form">
        <div className="field-row">
          <Text name="name" label="Cohort name" value={cohort.name} required />
          <Text name="format" label="Format" value={cohort.format} hint="e.g. Live online" />
        </div>
        <div className="field-row">
          <Text name="trainingStarts" label="Training starts" type="date" value={cohort.trainingStarts} required />
          <Text
            name="lateEnrolmentCloses"
            label="Late enrollment closes"
            type="date"
            value={cohort.lateEnrolmentCloses}
            required
          />
        </div>
        <Text name="duration" label="Duration" value={cohort.duration} hint="e.g. 12 weeks" />
        <Save label="Save cohort" />
      </form>

      {/* ---------------- Contact ---------------- */}
      <h2>Contact details</h2>
      <form action={saveContact} className="form admin-form">
        <div className="field-row">
          <Text
            name="contactEmail"
            label="Public contact email"
            type="email"
            value={contact.contactEmail}
            hint="Shown on the site; replies to student emails go here."
            required
          />
          <Text
            name="enrolmentEmail"
            label="Staff notification email"
            type="email"
            value={contact.enrolmentEmail}
            hint="Receives new enrollment and payment alerts."
            required
          />
        </div>
        <Save label="Save contact details" />
      </form>

      {/* ---------------- Events ---------------- */}
      <h2>Events &amp; webinars</h2>
      <form action={setEventsEnabled} className="admin-row">
        <label className="admin-check">
          <input type="checkbox" name="enabled" defaultChecked={events.enabled} /> Show events on the site (top
          banner, hero card, menu link and the Events page)
        </label>
        <button className="btn btn-sm btn-outline" type="submit">
          Save
        </button>
      </form>
      <p className="admin-hint">
        Times are {site.timeZone.replace("_", " ")} time. Past events hide themselves automatically.
      </p>
      {events.items.length === 0 && <p className="admin-empty">No events yet.</p>}
      {events.items.map((e) => (
        <details key={e.id} className="admin-item">
          <summary>
            <strong>{e.title}</strong> <span>{new Date(e.start).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: site.timeZone })}</span>
          </summary>
          <EventForm event={e} />
          <form action={deleteEvent}>
            <input type="hidden" name="id" value={e.id} />
            <button className="btn btn-sm btn-outline admin-danger" type="submit">
              Delete this event
            </button>
          </form>
        </details>
      ))}
      <details className="admin-item admin-add">
        <summary>
          <strong>+ Add an event</strong>
        </summary>
        <EventForm />
      </details>

      {/* ---------------- Testimonials ---------------- */}
      <h2>Testimonials</h2>
      <p className="admin-hint">
        Shown in the Testimonials section and the closing call to action. An entry whose name starts with “[” is
        treated as a placeholder and hidden.
      </p>
      {testimonials.length === 0 && <p className="admin-empty">No testimonials yet.</p>}
      {testimonials.map((t) => (
        <details key={t.id} className="admin-item">
          <summary>
            <strong>{t.name}</strong> <span>{t.detail}</span>
          </summary>
          <TestimonialForm item={t} />
          <form action={deleteTestimonial}>
            <input type="hidden" name="id" value={t.id} />
            <button className="btn btn-sm btn-outline admin-danger" type="submit">
              Delete this testimonial
            </button>
          </form>
        </details>
      ))}
      <details className="admin-item admin-add">
        <summary>
          <strong>+ Add a testimonial</strong>
        </summary>
        <TestimonialForm />
      </details>
    </>
  );
}

function EventForm({ event }: { event?: Webinar }) {
  return (
    <form action={saveEvent} className="form admin-form">
      <input type="hidden" name="id" value={event?.id ?? ""} />
      <div className="field-row">
        <Text name="title" label="Title" value={event?.title} required />
        <Text name="label" label="Small label above the title" value={event?.label} hint="e.g. Free live webinar" />
      </div>
      <TextArea name="description" label="Description" value={event?.description} />
      <div className="field-row">
        <Text
          name="start"
          label="Starts"
          type="datetime-local"
          value={utcIsoToZoned(event?.start, site.timeZone)}
          required
        />
        <Text
          name="end"
          label="Ends (optional)"
          type="datetime-local"
          value={utcIsoToZoned(event?.end, site.timeZone)}
          hint="Defaults to 2 hours after the start."
        />
      </div>
      <div className="field-row">
        <Text name="timeLabel" label="Time as shown on the site" value={event?.timeLabel} hint="e.g. 7:00 PM – 8:30 PM ET" />
        <Text
          name="registrationUrl"
          label="Registration link"
          value={event?.registrationUrl}
          hint="Zoom, Eventbrite, Google Form… (https://…)"
          required
        />
      </div>
      <Save label={event ? "Save event" : "Add event"} />
    </form>
  );
}

function TestimonialForm({ item }: { item?: EditableTestimonial }) {
  return (
    <form action={saveTestimonial} className="form admin-form">
      <input type="hidden" name="id" value={item?.id ?? ""} />
      <div className="field-row">
        <Text name="name" label="Name" value={item?.name} required />
        <Text name="initials" label="Initials (avatar)" value={item?.initials} hint="Left empty: made from the name." />
      </div>
      <Text name="detail" label="Now / cohort" value={item?.detail} hint="e.g. GRC Analyst, Acme · Spring 2026" />
      <TextArea name="startingPoint" label="Starting point" value={item?.startingPoint} />
      <TextArea name="built" label="What they built" value={item?.built} />
      <TextArea name="advice" label="Their advice" value={item?.advice} />
      <Save label={item ? "Save testimonial" : "Add testimonial"} />
    </form>
  );
}

let fieldSeq = 0;

function Text(p: { name: string; label: string; value?: string; type?: string; hint?: string; required?: boolean }) {
  const id = `c-${p.name}-${++fieldSeq}`;
  return (
    <div className="field">
      <label htmlFor={id}>{p.label}</label>
      <input id={id} name={p.name} type={p.type ?? "text"} defaultValue={p.value ?? ""} required={p.required} />
      {p.hint && <p className="field-hint">{p.hint}</p>}
    </div>
  );
}

function TextArea(p: { name: string; label: string; value?: string }) {
  const id = `c-${p.name}-${++fieldSeq}`;
  return (
    <div className="field">
      <label htmlFor={id}>{p.label}</label>
      <textarea id={id} name={p.name} rows={3} defaultValue={p.value ?? ""} />
    </div>
  );
}

function Save({ label }: { label: string }) {
  return (
    <div>
      <button className="btn" type="submit">
        {label}
      </button>
    </div>
  );
}
