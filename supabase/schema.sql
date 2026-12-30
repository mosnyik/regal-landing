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
  payment_plan      text check (payment_plan in ('full', 'plan', 'deposit')),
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

-- Apply once to an existing Regal database before deploying the webhook.
begin;
alter table public.enrollments
  add column if not exists payment_source text check (payment_source in ('website','systeme_io')),
  add column if not exists stripe_subscription_id text,
  add column if not exists expected_amount numeric(10,2),
  add column if not exists balance_due numeric(10,2) generated always as (expected_amount - amount_paid) stored;

create unique index if not exists enrollment_subscription_uidx
  on public.enrollments(stripe_subscription_id) where stripe_subscription_id is not null;

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid references public.enrollments(id),
  payment_source text not null check (payment_source in ('website','systeme_io')),
  stripe_subscription_id text,
  stripe_invoice_id text unique,
  stripe_payment_intent_id text unique,
  stripe_event_id text not null unique,
  installment smallint not null check (installment in (1,2,3)),
  amount numeric(10,2) not null check (amount > 0),
  currency text not null check (currency = 'usd'),
  status text not null check (status in ('failed','paid')),
  failed_at timestamptz,
  paid_at timestamptz,
  check (stripe_invoice_id is not null or stripe_payment_intent_id is not null),
  check (status <> 'paid' or (paid_at is not null and enrollment_id is not null))
);
alter table public.payments enable row level security;
create unique index if not exists enrollment_paid_installment_uidx
  on public.payments(enrollment_id, installment) where status = 'paid';

-- One transaction per payment. Serialize requests for the same subscription
-- and email, including concurrent first purchases with no existing form.
create or replace function public.apply_regal_payment(p jsonb)
returns jsonb language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  student public.enrollments%rowtype;
  prior public.payments%rowtype;
  sub text := p->>'subscription';
  inv text := p->>'invoice';
  intent text := p->>'intent';
  source_name text := p->>'source';
  address text := lower(trim(p->>'email'));
  part int := (p->>'installment')::int;
  value_usd numeric := (p->>'cents')::int / 100.0;
  happened timestamptz := (p->>'at')::timestamptz;
  failed boolean := (p->>'failed')::boolean;
  target uuid := (p->>'enrollmentId')::uuid;
  -- Deposit plans: $1,500 then 2 x $2,000 ($5,500), or the earlier $1,000 then 2 x $2,500 ($6,000).
  -- The deposit is non-refundable; the equal payments are 4 weeks apart.
  deposit boolean := p->>'plan' = 'deposit';
begin
  if p->>'currency' is distinct from 'usd' then raise exception 'Invalid tuition payment'; end if;
  if deposit then
    if source_name <> 'website' or sub is null or inv is null or part not in (1,2,3)
       or (part = 1 and value_usd not in (1500, 1000)) or (part > 1 and value_usd not in (2000, 2500))
    then raise exception 'Invalid deposit plan payment'; end if;
  elsif part not in (1,2)
     or (sub is null and part <> 1) or (sub is not null and inv is null)
     or value_usd <> (case when source_name = 'website' then
        case when sub is null then 5500 else 3000 end
        else case when sub is null then 4500 else 2400 end end)
  then raise exception 'Invalid tuition payment'; end if;

  perform pg_advisory_xact_lock(hashtextextended(coalesce(sub, intent, inv), 1));
  if sub is not null then
    select * into student from public.enrollments where stripe_subscription_id = sub for update;
  end if;
  if deposit and part > 1 and student.id is not null
     and value_usd is distinct from (case student.expected_amount when 5500 then 2000 when 6000 then 2500 end) then
    raise exception 'Payment does not match the deposit plan';
  end if;
  select * into prior from public.payments
    where stripe_invoice_id = inv or stripe_payment_intent_id = intent or stripe_event_id = p->>'event'
    for update;
  if prior.status = 'paid' or (failed and prior.id is not null) then
    return '{"action":"ignored"}';
  end if;
  if prior.id is not null and (prior.stripe_subscription_id is distinct from sub
    or prior.installment <> part or prior.payment_source <> source_name) then
    raise exception 'Inconsistent invoice identity';
  end if;

  if not failed then
    if deposit and part > 1 then
      if student.id is null then raise exception 'Deposit not yet recorded'; end if;
      if student.payment_plan is distinct from 'deposit'
         or student.payment_status <> (case when part = 2 then 'deposit-paid' else 'instalment-2-paid' end) then
        return '{"action":"duplicate"}';
      end if;
      update public.enrollments set
        amount_paid = amount_paid + value_usd,
        payment_status = case when part = 2 then 'instalment-2-paid' else 'paid' end
        where id = student.id;
    elsif part = 2 then
      if student.id is null then raise exception 'First installment not yet recorded'; end if;
      if student.payment_source <> source_name or student.payment_status <> 'instalment-1-paid'
         or student.amount_paid <> value_usd or student.expected_amount <> value_usd * 2 then
        return '{"action":"duplicate"}';
      end if;
      update public.enrollments set amount_paid = expected_amount, payment_status = 'paid'
        where id = student.id;
    else
      if student.id is not null then return '{"action":"duplicate"}'; end if;
      if coalesce(address,'') = '' then raise exception 'Missing student email'; end if;
      perform pg_advisory_xact_lock(hashtextextended(address, 2));
      if exists(select 1 from public.enrollments where email = address and paid_at is not null
                and cohort is not distinct from (p->>'cohort')) then
        return '{"action":"duplicate"}';
      end if;
      select * into student from public.enrollments where email = address and paid_at is null
        and (target is null or id = target) for update;
      if student.id is null then
        if target is not null then raise exception 'Enrollment reference or email mismatch'; end if;
        insert into public.enrollments(full_name,email,phone)
          values(coalesce(nullif(p->>'name',''),address),address,p->>'phone') returning * into student;
      end if;
      update public.enrollments set
        payment_source = source_name, stripe_subscription_id = sub, stripe_session_id = p->>'session',
        payment_plan = case when deposit then 'deposit' when sub is null then 'full' else 'plan' end,
        payment_status = case when deposit then 'deposit-paid' when sub is null then 'paid' else 'instalment-1-paid' end,
        cohort = p->>'cohort', paid_at = happened, currency = 'usd', amount_paid = value_usd,
        expected_amount = case when deposit and value_usd = 1500 then 5500 when deposit then 6000 when sub is null then value_usd else 2 * value_usd end,
        username = address, password_hash = p->>'passwordHash', must_change_password = true
        where id = student.id;
    end if;
  end if;

  insert into public.payments(enrollment_id,payment_source,stripe_subscription_id,stripe_invoice_id,
    stripe_payment_intent_id,stripe_event_id,installment,amount,currency,status,failed_at,paid_at)
  values(student.id,source_name,sub,inv,intent,p->>'event',part,value_usd,'usd',
    case when failed then 'failed' else 'paid' end,
    case when failed then happened end,case when not failed then happened end)
  on conflict (stripe_invoice_id) do update set
    enrollment_id = excluded.enrollment_id, stripe_payment_intent_id = excluded.stripe_payment_intent_id,
    stripe_event_id = excluded.stripe_event_id, status = excluded.status, paid_at = excluded.paid_at;
  return jsonb_build_object('action',case when failed then 'failed' when part > 1 then 'completed' else 'registered' end,
    'id',student.id,'name',student.full_name);
end;
$$;
revoke all on function public.apply_regal_payment(jsonb) from public, anon, authenticated;
grant execute on function public.apply_regal_payment(jsonb) to service_role;
commit;

-- Both apps must use this same Supabase project. No row means OFF.
begin;
alter table public.enrollments
  add column if not exists login_email_attempts integer not null default 0,
  add column if not exists login_email_error text,
  add column if not exists login_claim_id uuid,
  add column if not exists login_claimed_at timestamptz,
  add column if not exists second_payment_on date;

create table if not exists public.welcome_email_controls (
  cohort text primary key,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.welcome_email_controls enable row level security;
revoke all on public.welcome_email_controls from public, anon, authenticated;
grant select, insert, update on public.welcome_email_controls to service_role;

-- The same atomic claim protects webhook, student imports and admin releases.
-- Eligibility and the switch are checked again for each student, not just on page load.
create or replace function public.claim_welcome_email(
  student_id uuid, cohort_name text, new_hash text, previous_send timestamptz default null
) returns uuid language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare
  claim uuid := gen_random_uuid();
begin
  if not exists (select 1 from public.welcome_email_controls
                 where cohort = cohort_name and enabled for share) then return null; end if;
  if exists (select 1 from public.cohort_members m join public.users u on u.id = m.user_id
             join public.enrollments e on e.id = student_id
             where m.application_id = student_id or lower(u.email) = lower(e.username)) then
    return null;
  end if;
  update public.enrollments
  set login_claim_id = claim, login_claimed_at = now(),
      password_hash = new_hash, must_change_password = true
  where id = student_id and cohort = cohort_name and paid_at is not null
    and must_change_password is true
    and login_sent_at is not distinct from previous_send
    and (login_claim_id is null or login_claimed_at < now() - interval '30 minutes')
    and nullif(trim(username),'') is not null;
  if not found then return null; end if;
  return claim;
end;
$$;
revoke all on function public.claim_welcome_email(uuid,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.claim_welcome_email(uuid,text,text,timestamptz) to service_role;
notify pgrst, 'reload schema';
commit;
