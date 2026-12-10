-- Regal Cyber Academy: form submissions.
-- Run once in the Supabase Dashboard → SQL Editor → New query → Run.
--
-- Row Level Security is ON with no policies, so the public (anon) key can't
-- read or write these tables. Only the server, using the secret key, can.

create table if not exists public.enrollments (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  full_name         text not null,
  email             text not null,
  phone             text,
  experience        text,
  industry          text,
  consent           boolean not null default false,
  -- Payment columns stay empty until Stripe confirms the payment.
  cohort            text,
  payment_plan      text check (payment_plan in ('full', 'plan')),
  payment_status    text,
  paid_at           timestamptz,
  stripe_session_id text,
  amount_paid       numeric(10, 2),
  currency          text
);

create table if not exists public.inquiries (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name  text not null,
  email      text not null,
  message    text not null
);

create table if not exists public.waitlist (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  full_name       text not null,
  email           text not null unique, -- stored lowercase
  consent         boolean not null default false,
  subscribed      boolean not null default true,
  unsubscribed_at timestamptz
);

-- Site settings (no deploy needed). enrolment_status: 'open' | 'closed';
-- the site picks up a change within about a minute.
create table if not exists public.settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);
insert into public.settings (key, value) values ('enrolment_status', 'open')
on conflict (key) do nothing;

-- Upgrade from the first version of this file (safe to re-run).
alter table public.enrollments alter column payment_status drop default;
alter table public.enrollments alter column payment_status drop not null;
update public.enrollments set payment_status = null, payment_plan = null, cohort = null
  where paid_at is null;

-- Academy login, created when the payment is confirmed. Only a salted scrypt
-- hash of the password is stored; the password itself is emailed once.
alter table public.enrollments add column if not exists username text;
alter table public.enrollments add column if not exists password_hash text;
alter table public.enrollments add column if not exists must_change_password boolean not null default false;
alter table public.enrollments add column if not exists login_sent_at timestamptz;
-- Login email retries: failed tries are counted; after 3 the admin can resend.
alter table public.enrollments add column if not exists login_email_attempts integer not null default 0;
alter table public.enrollments add column if not exists login_email_error text;

-- Work experience and industry are asked on the Contact Us form.
alter table public.inquiries add column if not exists experience text;
alter table public.inquiries add column if not exists industry text;

-- Idempotency:
-- a Stripe payment (checkout session) can be recorded only once…
create unique index if not exists enrollments_stripe_session_uidx
  on public.enrollments (stripe_session_id) where stripe_session_id is not null;
-- …and each email has at most one unpaid enrollment (resubmitting reuses it).
create unique index if not exists enrollments_one_unpaid_per_email_uidx
  on public.enrollments (email) where paid_at is null;

create index if not exists enrollments_created_at_idx on public.enrollments (created_at desc);
create index if not exists enrollments_email_idx on public.enrollments (email);
create index if not exists inquiries_created_at_idx on public.inquiries (created_at desc);

alter table public.enrollments enable row level security;
alter table public.inquiries   enable row level security;
alter table public.waitlist    enable row level security;
alter table public.settings    enable row level security;
