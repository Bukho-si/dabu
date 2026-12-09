-- Dabu v2 — shell read RPCs + catch-up freeze
--
-- Server-computed reads for the bank-style shell (Home cards, Activity feed,
-- member catch-up, officer workstation) and the statement export. No client
-- sums anywhere.
--
-- Apply after 20261209100000_v2_import.sql.

alter table public.organizations
  add column if not exists catch_up_freeze boolean not null default false;

create or replace function public.set_catch_up_freeze(p_organization uuid, p_frozen boolean)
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

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if not private.is_org_active(p_organization) then
    raise exception 'organization is not active' using errcode = '42501';
  end if;

  update public.organizations set catch_up_freeze = coalesce(p_frozen, false) where id = p_organization;
end;
$$;

-- Home card carousel: one row per membership of the caller.
create or replace function public.my_groups_summary()
returns table (
  organization_id uuid,
  organization_name text,
  template text,
  role text,
  status text,
  weeks_behind integer,
  savings_minor bigint,
  benefit_minor bigint,
  open_events integer,
  catch_up_freeze boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_row record;
  v_weeks integer;
  v_savings bigint;
  v_benefit bigint;
  v_events integer;
begin
  for v_row in
    select m.id, m.organization_id, o.name, o.template::text, m.role::text, m.status::text, o.catch_up_freeze
    from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    where m.user_id = (select auth.uid()) and m.status = 'active'
  loop
    select count(*) into v_weeks
    from public.obligations ob
    left join lateral (
      select coalesce(sum(a.amount_minor), 0)::bigint as paid
      from public.payment_allocations a where a.obligation_id = ob.id
    ) pa on true
    where ob.organization_id = v_row.organization_id
      and ob.member_id = v_row.id
      and ob.status = 'open'
      and ob.due_on < current_date
      and (ob.amount_due_minor - coalesce(pa.paid, 0)) > 0;

    select coalesce(sum(l.credit_minor - l.debit_minor), 0) into v_savings
    from public.journal_lines l
    join public.accounts a on a.id = l.account_id
    where l.organization_id = v_row.organization_id and l.member_id = v_row.id and a.code = '2010';

    select coalesce(r.funeral_benefit_minor, 0) into v_benefit
    from public.group_rules r where r.organization_id = v_row.organization_id;

    select count(*) into v_events
    from public.funeral_events fe
    where fe.organization_id = v_row.organization_id and fe.status = 'collecting';

    organization_id := v_row.organization_id;
    organization_name := v_row.name;
    template := v_row.template;
    role := v_row.role;
    status := v_row.status;
    weeks_behind := v_weeks;
    savings_minor := v_savings;
    benefit_minor := v_benefit;
    open_events := v_events;
    catch_up_freeze := v_row.catch_up_freeze;
    return next;
  end loop;
end;
$$;

-- Unified feed for the caller in one group.
create or replace function public.member_activity(
  p_organization uuid,
  p_from date default null,
  p_to date default null
)
returns table (activity_date date, kind text, direction text, amount_minor bigint, receipt_no text, proof_available boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_self uuid := private.my_membership_id(p_organization);
begin
  if not private.is_org_member(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select p.created_at::date as activity_date, 'contribution'::text as kind, 'in'::text as direction,
         p.amount_minor, p.receipt_no, (p.proof_path is not null) as proof_available
  from public.org_payments p
  where p.organization_id = p_organization and p.member_id = v_self and p.status = 'verified'
    and (p_from is null or p.created_at::date >= p_from)
    and (p_to is null or p.created_at::date <= p_to)

  union all

  select fc.created_at::date, 'event contribution', 'out', fc.amount_minor, fc.receipt_no, false
  from public.funeral_contributions fc
  where fc.organization_id = p_organization and fc.member_id = v_self
    and (p_from is null or fc.created_at::date >= p_from)
    and (p_to is null or fc.created_at::date <= p_to)

  union all

  select l.issued_on, 'loan issued', 'in', l.principal_minor, null, false
  from public.org_loans l
  where l.organization_id = p_organization and l.member_id = v_self
    and (p_from is null or l.issued_on >= p_from)
    and (p_to is null or l.issued_on <= p_to)

  union all

  select r.paid_on, 'loan repayment', 'out', r.amount_minor, null, false
  from public.org_loan_repayments r
  join public.org_loans l on l.id = r.loan_id
  where r.organization_id = p_organization and l.member_id = v_self
    and (p_from is null or r.paid_on >= p_from)
    and (p_to is null or r.paid_on <= p_to)

  order by activity_date desc;
end;
$$;

-- Caller's missed weeks, oldest first.
create or replace function public.member_catch_up(p_organization uuid)
returns table (cycle_sequence integer, due_on date, amount_due_minor bigint, paid_minor bigint, outstanding_minor bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_self uuid := private.my_membership_id(p_organization);
begin
  if not private.is_org_member(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select c.sequence, o.due_on, o.amount_due_minor,
         coalesce(pa.paid, 0)::bigint,
         (o.amount_due_minor - coalesce(pa.paid, 0))::bigint
  from public.obligations o
  join public.cycles c on c.id = o.cycle_id
  left join lateral (
    select coalesce(sum(a.amount_minor), 0)::bigint as paid
    from public.payment_allocations a where a.obligation_id = o.id
  ) pa on true
  where o.organization_id = p_organization
    and o.member_id = v_self
    and o.status = 'open'
    and o.due_on < current_date
    and (o.amount_due_minor - coalesce(pa.paid, 0)) > 0
  order by c.sequence;
end;
$$;

-- Officer workstation headline numbers.
create or replace function public.officer_overview(p_organization uuid)
returns table (verify_queue integer, collected_this_cycle_minor bigint, arrears_total_minor bigint, open_events integer, catch_up_freeze boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_queue integer;
  v_collected bigint;
  v_arrears bigint;
  v_events integer;
  v_freeze boolean;
begin
  if not private.is_committee(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select count(*) into v_queue
  from public.org_payments p where p.organization_id = p_organization and p.status = 'submitted';

  select coalesce(sum(pa.amount_minor), 0) into v_collected
  from public.payment_allocations pa
  join public.obligations o on o.id = pa.obligation_id
  join public.cycles c on c.id = o.cycle_id
  where pa.organization_id = p_organization
    and c.sequence = (select max(c2.sequence) from public.cycles c2 where c2.organization_id = p_organization);

  select coalesce(sum(o.amount_due_minor - coalesce(pa.paid, 0)), 0) into v_arrears
  from public.obligations o
  left join lateral (
    select coalesce(sum(a.amount_minor), 0)::bigint as paid
    from public.payment_allocations a where a.obligation_id = o.id
  ) pa on true
  where o.organization_id = p_organization and o.status = 'open' and o.due_on < current_date;

  select count(*) into v_events
  from public.funeral_events fe where fe.organization_id = p_organization and fe.status = 'collecting';

  select coalesce(catch_up_freeze, false) into v_freeze from public.organizations where id = p_organization;

  verify_queue := v_queue;
  collected_this_cycle_minor := v_collected;
  arrears_total_minor := v_arrears;
  open_events := v_events;
  catch_up_freeze := v_freeze;
  return next;
end;
$$;

-- Per-member export for PDF / WhatsApp statements.
create or replace function public.statement_export(p_organization uuid, p_from date default null, p_to date default null)
returns table (member_id uuid, display_name text, line_name text, contributions_minor bigint, payouts_minor bigint, savings_minor bigint)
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
  select m.id, m.display_name, coalesce(ln.name, 'Unassigned'),
    coalesce((
      select sum(l.credit_minor) from public.journal_lines l
      join public.journal_entries e on e.id = l.entry_id
      join public.accounts a on a.id = l.account_id
      where l.organization_id = p_organization and l.member_id = m.id and a.code = '2010'
        and (p_from is null or e.entry_date >= p_from) and (p_to is null or e.entry_date <= p_to)
    ), 0)::bigint,
    coalesce((
      select sum(l.debit_minor) from public.journal_lines l
      join public.journal_entries e on e.id = l.entry_id
      join public.accounts a on a.id = l.account_id
      where l.organization_id = p_organization and l.member_id = m.id and a.code = '2010'
        and (p_from is null or e.entry_date >= p_from) and (p_to is null or e.entry_date <= p_to)
    ), 0)::bigint,
    coalesce((
      select sum(l.credit_minor - l.debit_minor) from public.journal_lines l
      join public.accounts a on a.id = l.account_id
      where l.organization_id = p_organization and l.member_id = m.id and a.code = '2010'
    ), 0)::bigint
  from public.organization_members m
  left join public.lines ln on ln.id = m.line_id and ln.organization_id = m.organization_id
  where m.organization_id = p_organization and m.status in ('active', 'suspended')
  order by ln.name nulls last, m.display_name;
end;
$$;

revoke all on function public.set_catch_up_freeze(uuid, boolean) from public;
revoke all on function public.my_groups_summary() from public;
revoke all on function public.member_activity(uuid, date, date) from public;
revoke all on function public.member_catch_up(uuid) from public;
revoke all on function public.officer_overview(uuid) from public;
revoke all on function public.statement_export(uuid, date, date) from public;

grant execute on function public.set_catch_up_freeze(uuid, boolean) to authenticated;
grant execute on function public.my_groups_summary() to authenticated;
grant execute on function public.member_activity(uuid, date, date) to authenticated;
grant execute on function public.member_catch_up(uuid) to authenticated;
grant execute on function public.officer_overview(uuid) to authenticated;
grant execute on function public.statement_export(uuid, date, date) to authenticated;

grant execute on function public.set_catch_up_freeze(uuid, boolean) to service_role;
grant execute on function public.my_groups_summary() to service_role;
grant execute on function public.member_activity(uuid, date, date) to service_role;
grant execute on function public.member_catch_up(uuid) to service_role;
grant execute on function public.officer_overview(uuid) to service_role;
grant execute on function public.statement_export(uuid, date, date) to service_role;
