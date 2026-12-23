-- Deposit plan: $1,000 non-refundable deposit now, then 2 x $2,500 every 4 weeks.
-- Apply once in the Supabase SQL editor before deploying the webhook change.
begin;
-- Drop the old checks whatever Postgres named them, then add the wider ones.
do $$
declare c record;
begin
  for c in select conrelid::regclass as tbl, conname from pg_constraint
    where contype = 'c' and (
      (conrelid = 'public.enrollments'::regclass and pg_get_constraintdef(oid) like '%payment_plan%')
      or (conrelid = 'public.payments'::regclass and pg_get_constraintdef(oid) like '%installment%'))
  loop
    execute format('alter table %s drop constraint %I', c.tbl, c.conname);
  end loop;
end $$;
alter table public.enrollments add constraint enrollments_payment_plan_check
  check (payment_plan in ('full', 'plan', 'deposit'));
alter table public.payments add constraint payments_installment_check
  check (installment in (1,2,3));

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
  -- Deposit plan: $1,000 non-refundable deposit, then 2 x $2,500 every 4 weeks.
  deposit boolean := p->>'plan' = 'deposit';
begin
  if p->>'currency' is distinct from 'usd' then raise exception 'Invalid tuition payment'; end if;
  if deposit then
    if source_name <> 'website' or sub is null or inv is null or part not in (1,2,3)
       or value_usd <> (case when part = 1 then 1000 else 2500 end)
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
        expected_amount = case when deposit then 6000 when sub is null then value_usd else 2 * value_usd end,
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
