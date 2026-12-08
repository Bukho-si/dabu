-- Dabu v2 — loan policy rules (gain side)
--
-- Adds lending limits to group_rules and enforces them in issue_loan:
--   max_loan_pct_bps   — largest share of the pool one member may borrow (basis
--                        points; null/0 = no cap)
--   max_loan_term_days — longest allowed term (null/0 = no cap)
--
-- The pool is the group's total member savings (account 2010).
--
-- Apply after 20261208161000_v2_stokfella.sql.

alter table public.group_rules
  add column if not exists max_loan_pct_bps integer check (max_loan_pct_bps is null or max_loan_pct_bps >= 0);
alter table public.group_rules
  add column if not exists max_loan_term_days integer check (max_loan_term_days is null or max_loan_term_days >= 0);

-- get_group_rules gains two columns; drop then recreate (return shape changed).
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
  max_loan_term_days integer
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
         r.max_loan_pct_bps, r.max_loan_term_days
  from public.group_rules r
  where r.organization_id = p_organization;
end;
$$;

-- set_group_rules gains two parameters; drop the old signature, create the new.
drop function if exists public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean);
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
  p_max_loan_term_days integer default null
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

  insert into public.group_rules (
    organization_id, cycle_frequency, amount_per_member_minor, due_day, grace_days,
    late_penalty_minor, benefit_minor, beneficiary_required, max_loan_pct_bps, max_loan_term_days, updated_by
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
    updated_at = now(),
    updated_by = excluded.updated_by;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id)
  values (p_organization, v_uid, 'group.rules_updated', 'group_rules', p_organization::text);
end;
$$;

-- Enforce the limits in issue_loan.
create or replace function public.issue_loan(
  p_organization uuid,
  p_member uuid,
  p_principal_minor bigint,
  p_interest_rate_bps integer,
  p_due_on date,
  p_channel text default 'cash'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_loan uuid;
  v_interest bigint;
  v_account text;
  v_lines jsonb;
  v_pct integer;
  v_term integer;
  v_pool bigint;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_principal_minor is null or p_principal_minor <= 0 then
    raise exception 'principal must be positive' using errcode = '22023';
  end if;

  if p_interest_rate_bps is null or p_interest_rate_bps < 0 then
    raise exception 'interest rate must not be negative' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.organization_members
    where organization_id = p_organization and id = p_member and status = 'active'
  ) then
    raise exception 'member not found' using errcode = '22023';
  end if;

  select r.max_loan_pct_bps, r.max_loan_term_days into v_pct, v_term
  from public.group_rules r where r.organization_id = p_organization;

  if v_term is not null and v_term > 0 and (p_due_on - current_date) > v_term then
    raise exception 'loan term exceeds the group limit' using errcode = '22023';
  end if;

  if v_pct is not null and v_pct > 0 then
    select coalesce(sum(l.credit_minor - l.debit_minor), 0)
      into v_pool
    from public.journal_lines l
    join public.accounts a on a.id = l.account_id
    where l.organization_id = p_organization and a.code = '2010';

    if p_principal_minor > (v_pool * v_pct) / 10000 then
      raise exception 'principal exceeds the group borrowing limit' using errcode = '22023';
    end if;
  end if;

  v_interest := (p_principal_minor * p_interest_rate_bps) / 10000;

  insert into public.org_loans (
    organization_id, member_id, principal_minor, interest_rate_bps, total_interest_minor, due_on, created_by
  )
  values (p_organization, p_member, p_principal_minor, p_interest_rate_bps, v_interest, p_due_on, v_uid)
  returning id into v_loan;

  v_account := case p_channel when 'cash' then '1020' else '1010' end;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', '1300', 'debit_minor', p_principal_minor, 'credit_minor', 0, 'member_id', p_member, 'memo', 'Loan issued'),
    jsonb_build_object('account_code', v_account, 'debit_minor', 0, 'credit_minor', p_principal_minor, 'member_id', p_member, 'memo', 'Loan disbursed')
  );

  perform private.post_entry(
    p_organization, current_date, 'Loan issued', 'loan', v_loan,
    'loan_issue:' || v_loan::text, v_uid, v_lines
  );

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'loan.issued', 'org_loan', v_loan::text,
          jsonb_build_object('member_id', p_member, 'principal_minor', p_principal_minor, 'interest_minor', v_interest));

  return v_loan;
end;
$$;

revoke all on function public.get_group_rules(uuid) from public;
revoke all on function public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean, integer, integer) from public;

grant execute on function public.get_group_rules(uuid) to authenticated;
grant execute on function public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean, integer, integer) to authenticated;
grant execute on function public.get_group_rules(uuid) to service_role;
grant execute on function public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean, integer, integer) to service_role;
