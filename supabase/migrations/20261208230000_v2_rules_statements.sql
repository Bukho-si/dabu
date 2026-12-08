-- Dabu v2 — rules, statements and the arrears register
--
-- 1. group_rules gains the interest model, late penalty and funeral benefit.
-- 2. member_statement returns separate savings / advance / active-loan blocks
--    (loan interest is computed on the group's chosen model).
-- 3. record_loan_penalty records a committee-approved late penalty.
-- 4. treasurer_arrears_register lists defaulting members per line.
--
-- Apply after 20261208220000_v2_member_statuses.sql.

alter table public.group_rules
  add column if not exists loan_interest_model text not null default 'flat_simple'
    check (loan_interest_model in ('flat_simple', 'monthly_accruing'));
alter table public.group_rules
  add column if not exists loan_late_penalty_minor bigint not null default 0
    check (loan_late_penalty_minor >= 0);
alter table public.group_rules
  add column if not exists funeral_benefit_minor bigint not null default 0
    check (funeral_benefit_minor >= 0);
alter table public.group_rules
  add column if not exists funeral_waiting_period_days integer not null default 90
    check (funeral_waiting_period_days >= 0);

-- get_group_rules gains four columns; drop then recreate.
drop function if exists public.get_group_rules(uuid);
create or replace function public.get_group_rules(p_organization uuid)
returns table (
  cycle_frequency text,
  amount_per_member_minor bigint,
  due_day integer,
  grace_days integer,
  late_penalty_minor bigint,
  benefit_minor bigint,
  beneficiary_required boolean,
  max_loan_pct_bps integer,
  max_loan_term_days integer,
  loan_interest_model text,
  loan_late_penalty_minor bigint,
  funeral_benefit_minor bigint,
  funeral_waiting_period_days integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_org_member(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select r.cycle_frequency, r.amount_per_member_minor, r.due_day, r.grace_days,
         r.late_penalty_minor, r.benefit_minor, r.beneficiary_required,
         r.max_loan_pct_bps, r.max_loan_term_days,
         r.loan_interest_model, r.loan_late_penalty_minor,
         r.funeral_benefit_minor, r.funeral_waiting_period_days
  from public.group_rules r
  where r.organization_id = p_organization;
end;
$$;

drop function if exists public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean, integer, integer);
create or replace function public.set_group_rules(
  p_organization uuid,
  p_cycle_frequency text,
  p_amount_per_member_minor bigint,
  p_due_day integer,
  p_grace_days integer,
  p_late_penalty_minor bigint,
  p_benefit_minor bigint,
  p_beneficiary_required boolean,
  p_max_loan_pct_bps integer default null,
  p_max_loan_term_days integer default null,
  p_loan_interest_model text default 'flat_simple',
  p_loan_late_penalty_minor bigint default 0,
  p_funeral_benefit_minor bigint default 0,
  p_funeral_waiting_period_days integer default 90
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.has_org_role(p_organization, array['owner', 'chairperson']::public.org_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_loan_interest_model not in ('flat_simple', 'monthly_accruing') then
    raise exception 'invalid interest model' using errcode = '22023';
  end if;

  insert into public.group_rules (
    organization_id, cycle_frequency, amount_per_member_minor, due_day, grace_days,
    late_penalty_minor, benefit_minor, beneficiary_required, max_loan_pct_bps, max_loan_term_days,
    loan_interest_model, loan_late_penalty_minor, funeral_benefit_minor, funeral_waiting_period_days, updated_by
  )
  values (
    p_organization,
    coalesce(p_cycle_frequency, 'monthly'),
    coalesce(p_amount_per_member_minor, 0),
    p_due_day,
    coalesce(p_grace_days, 0),
    coalesce(p_late_penalty_minor, 0),
    coalesce(p_benefit_minor, 0),
    coalesce(p_beneficiary_required, true),
    p_max_loan_pct_bps,
    p_max_loan_term_days,
    p_loan_interest_model,
    coalesce(p_loan_late_penalty_minor, 0),
    coalesce(p_funeral_benefit_minor, 0),
    coalesce(p_funeral_waiting_period_days, 90),
    v_uid
  )
  on conflict (organization_id) do update set
    cycle_frequency = excluded.cycle_frequency,
    amount_per_member_minor = excluded.amount_per_member_minor,
    due_day = excluded.due_day,
    grace_days = excluded.grace_days,
    late_penalty_minor = excluded.late_penalty_minor,
    benefit_minor = excluded.benefit_minor,
    beneficiary_required = excluded.beneficiary_required,
    max_loan_pct_bps = excluded.max_loan_pct_bps,
    max_loan_term_days = excluded.max_loan_term_days,
    loan_interest_model = excluded.loan_interest_model,
    loan_late_penalty_minor = excluded.loan_late_penalty_minor,
    funeral_benefit_minor = excluded.funeral_benefit_minor,
    funeral_waiting_period_days = excluded.funeral_waiting_period_days,
    updated_at = now(),
    updated_by = excluded.updated_by;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id)
  values (p_organization, v_uid, 'group.rules_updated', 'group_rules', p_organization::text);
end;
$$;

-- member_statement reshaped: separate savings / advance / loan blocks.
drop function if exists public.member_statement(uuid);
create or replace function public.member_statement(p_organization uuid)
returns table (
  savings_balance_minor bigint,
  advance_credit_minor bigint,
  arrears_minor bigint,
  contributions_minor bigint,
  up_to_date boolean,
  principal_outstanding_minor bigint,
  interest_outstanding_minor bigint,
  loan_due_on date,
  loan_is_overdue boolean,
  loan_status text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_self uuid := private.my_membership_id(p_organization);
  v_loan public.org_loans;
  v_principal bigint := 0;
  v_interest bigint := 0;
  v_due date;
  v_overdue boolean := false;
  v_status text := null;
  v_model text := 'flat_simple';
  v_months integer;
begin
  if not private.is_org_member(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select
    coalesce((select sum(l.credit_minor - l.debit_minor) from public.journal_lines l
      join public.accounts a on a.id = l.account_id
      where l.organization_id = p_organization and l.member_id = v_self and a.code = '2010'), 0)::bigint,
    coalesce((select sum(l.credit_minor - l.debit_minor) from public.journal_lines l
      join public.accounts a on a.id = l.account_id
      where l.organization_id = p_organization and l.member_id = v_self and a.code = '2020'), 0)::bigint,
    coalesce((select sum(o.amount_due_minor) from public.obligations o
      where o.organization_id = p_organization and o.member_id = v_self and o.status = 'open'), 0)::bigint
      - coalesce((select sum(pa.amount_minor) from public.payment_allocations pa
        join public.obligations o2 on o2.id = pa.obligation_id
        where o2.organization_id = p_organization and o2.member_id = v_self), 0)::bigint,
    coalesce((select sum(p.amount_minor) from public.org_payments p
      where p.organization_id = p_organization and p.member_id = v_self and p.status = 'verified'), 0)::bigint
  into savings_balance_minor, advance_credit_minor, arrears_minor, contributions_minor;

  up_to_date := (arrears_minor <= 0);

  select * into v_loan
  from public.org_loans
  where organization_id = p_organization and member_id = v_self and status = 'active'
  order by created_at desc
  limit 1;

  if v_loan.id is not null then
    v_principal := v_loan.principal_minor - v_loan.repaid_principal_minor;
    select coalesce(r.loan_interest_model, 'flat_simple') into v_model
    from public.group_rules r where r.organization_id = p_organization;

    if v_model = 'monthly_accruing' then
      v_months := greatest(0, (extract(year from age(current_date, v_loan.issued_on))::int * 12
                             + extract(month from age(current_date, v_loan.issued_on))::int));
      v_interest := greatest(0, ((v_principal * v_loan.interest_rate_bps) / 10000) * v_months - v_loan.repaid_interest_minor);
    else
      v_interest := v_loan.total_interest_minor - v_loan.repaid_interest_minor;
    end if;

    v_due := v_loan.due_on;
    v_status := v_loan.status;
    v_overdue := (v_due < current_date and (v_principal > 0 or v_interest > 0));
  end if;

  principal_outstanding_minor := v_principal;
  interest_outstanding_minor := v_interest;
  loan_due_on := v_due;
  loan_is_overdue := v_overdue;
  loan_status := v_status;

  return next;
end;
$$;

-- Committee-approved late penalty on a loan (money officers only).
create or replace function public.record_loan_penalty(
  p_organization uuid,
  p_loan uuid,
  p_penalty_minor bigint,
  p_memo text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_lines jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_penalty_minor is null or p_penalty_minor <= 0 then
    raise exception 'penalty must be positive' using errcode = '22023';
  end if;

  if not exists (select 1 from public.org_loans where id = p_loan and organization_id = p_organization and status = 'active') then
    raise exception 'active loan not found' using errcode = '22023';
  end if;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', '1310', 'debit_minor', p_penalty_minor, 'credit_minor', 0, 'memo', 'Loan penalty'),
    jsonb_build_object('account_code', '4020', 'debit_minor', 0, 'credit_minor', p_penalty_minor, 'memo', 'Loan penalty')
  );

  perform private.post_entry(
    p_organization, current_date, 'Loan penalty', 'org_loan', p_loan,
    'loan_penalty:' || gen_random_uuid()::text, v_uid, v_lines
  );

  update public.org_loans
  set total_interest_minor = total_interest_minor + p_penalty_minor, updated_at = now()
  where id = p_loan;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'loan.penalty', 'org_loan', p_loan::text,
          jsonb_build_object('penalty_minor', p_penalty_minor, 'memo', p_memo));
end;
$$;

-- Defaulting members per line, oldest gap first.
create or replace function public.treasurer_arrears_register(
  p_organization uuid,
  p_cycle uuid default null
)
returns table (
  member_id uuid,
  full_name text,
  line_id uuid,
  line_name text,
  slots integer,
  missed_cycles_count integer,
  unpaid_cycle_sequences text[],
  total_arrears_minor bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_committee(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select
    m.id,
    m.display_name,
    m.line_id,
    ln.name,
    m.slots,
    count(o.id)::integer,
    array_agg(c.sequence::text order by c.sequence),
    coalesce(sum(greatest(0, o.amount_due_minor - coalesce(pa.paid, 0))), 0)::bigint
  from public.organization_members m
  join public.obligations o on o.organization_id = m.organization_id and o.member_id = m.id
  join public.cycles c on c.id = o.cycle_id
  left join public.lines ln on ln.id = m.line_id and ln.organization_id = m.organization_id
  left join lateral (
    select coalesce(sum(a.amount_minor), 0)::bigint as paid
    from public.payment_allocations a
    where a.obligation_id = o.id
  ) pa on true
  where m.organization_id = p_organization
    and m.status in ('active', 'suspended')
    and o.status = 'open'
    and o.due_on < current_date
    and (p_cycle is null or o.cycle_id = p_cycle)
  group by m.id, m.display_name, m.line_id, ln.name, m.slots
  having coalesce(sum(greatest(0, o.amount_due_minor - coalesce(pa.paid, 0))), 0) > 0
  order by ln.name nulls last, m.display_name;
end;
$$;

revoke all on function public.get_group_rules(uuid) from public;
revoke all on function public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean, integer, integer, text, bigint, bigint, integer) from public;
revoke all on function public.member_statement(uuid) from public;
revoke all on function public.record_loan_penalty(uuid, uuid, bigint, text) from public;
revoke all on function public.treasurer_arrears_register(uuid, uuid) from public;

grant execute on function public.get_group_rules(uuid) to authenticated;
grant execute on function public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean, integer, integer, text, bigint, bigint, integer) to authenticated;
grant execute on function public.member_statement(uuid) to authenticated;
grant execute on function public.record_loan_penalty(uuid, uuid, bigint, text) to authenticated;
grant execute on function public.treasurer_arrears_register(uuid, uuid) to authenticated;

grant execute on function public.get_group_rules(uuid) to service_role;
grant execute on function public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean, integer, integer, text, bigint, bigint, integer) to service_role;
grant execute on function public.member_statement(uuid) to service_role;
grant execute on function public.record_loan_penalty(uuid, uuid, bigint, text) to service_role;
grant execute on function public.treasurer_arrears_register(uuid, uuid) to service_role;
