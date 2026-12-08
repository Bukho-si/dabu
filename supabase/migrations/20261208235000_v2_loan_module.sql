-- Dabu v2 — loan sub-module: default marking and per-loan history
--
-- 1. mark_loan_defaulted: the treasurer manually marks an active loan defaulted
--    (decision B — "defaulted" is never automatic; it is a committee decision).
-- 2. loan_history: repayments and penalties for one loan in date order, so the
--    loan screen can show the full picture.
--
-- Apply after 20261208234000_v2_fixes.sql.

create or replace function public.mark_loan_defaulted(
  p_organization uuid,
  p_loan uuid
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

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  update public.org_loans
  set status = 'defaulted', updated_at = now()
  where id = p_loan and organization_id = p_organization and status = 'active';

  if not found then
    raise exception 'active loan not found' using errcode = '22023';
  end if;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id)
  values (p_organization, v_uid, 'loan.defaulted', 'org_loan', p_loan::text);
end;
$$;

create or replace function public.loan_history(
  p_organization uuid,
  p_loan uuid
)
returns table (
  event_date date,
  kind text,
  amount_minor bigint,
  principal_minor bigint,
  interest_minor bigint,
  memo text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_loan public.org_loans;
  v_self uuid;
begin
  if not private.is_org_member(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select * into v_loan
  from public.org_loans
  where id = p_loan and organization_id = p_organization;

  if v_loan.id is null then
    raise exception 'loan not found' using errcode = '22023';
  end if;

  v_self := private.my_membership_id(p_organization);
  if not private.is_committee(p_organization) and v_loan.member_id is distinct from v_self then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select r.paid_on, 'repayment'::text, r.amount_minor, r.principal_minor, r.interest_minor, null::text
  from public.org_loan_repayments r
  where r.organization_id = p_organization and r.loan_id = p_loan

  union all

  select (a.created_at)::date, 'penalty'::text,
         (a.after ->> 'penalty_minor')::bigint, 0::bigint, 0::bigint,
         (a.after ->> 'memo')::text
  from public.audit_events a
  where a.organization_id = p_organization
    and a.entity = 'org_loan'
    and a.entity_id = p_loan::text
    and a.action = 'loan.penalty'

  order by event_date;
end;
$$;

revoke all on function public.mark_loan_defaulted(uuid, uuid) from public;
revoke all on function public.loan_history(uuid, uuid) from public;

grant execute on function public.mark_loan_defaulted(uuid, uuid) to authenticated;
grant execute on function public.loan_history(uuid, uuid) to authenticated;

grant execute on function public.mark_loan_defaulted(uuid, uuid) to service_role;
grant execute on function public.loan_history(uuid, uuid) to service_role;
