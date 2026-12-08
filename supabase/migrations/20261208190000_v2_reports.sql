-- Dabu v2 — treasurer reports (committee, read-only)
--
-- Server-computed reporting so the client never sums money:
--   trial balance, cash book, outstanding loans, and the audit trail.
-- Committee (owner, officers, committee members) only.
--
-- Apply after 20261208180000_v2_loan_policy.sql.

create or replace function public.treasurer_trial_balance(p_organization uuid)
returns table (
  code text,
  name text,
  type public.account_type,
  debit_minor bigint,
  credit_minor bigint,
  balance_minor bigint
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
    a.code,
    a.name,
    a.type,
    coalesce(sum(l.debit_minor), 0)::bigint,
    coalesce(sum(l.credit_minor), 0)::bigint,
    (coalesce(sum(l.debit_minor), 0) - coalesce(sum(l.credit_minor), 0))::bigint
  from public.accounts a
  left join public.journal_lines l on l.organization_id = p_organization and l.account_id = a.id
  where a.organization_id = p_organization
  group by a.id, a.code, a.name, a.type
  order by a.code;
end;
$$;

create or replace function public.treasurer_cash_book(p_organization uuid)
returns table (
  entry_date date,
  memo text,
  account_code text,
  debit_minor bigint,
  credit_minor bigint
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
    e.entry_date,
    e.memo,
    a.code,
    coalesce(sum(l.debit_minor), 0)::bigint,
    coalesce(sum(l.credit_minor), 0)::bigint
  from public.journal_lines l
  join public.journal_entries e on e.id = l.entry_id
  join public.accounts a on a.id = l.account_id
  where l.organization_id = p_organization
    and a.code in ('1010', '1020')
  group by e.id, e.entry_date, e.memo, a.code
  order by e.entry_date, e.created_at;
end;
$$;

create or replace function public.treasurer_outstanding_loans(p_organization uuid)
returns table (
  loan_id uuid,
  display_name text,
  principal_minor bigint,
  total_interest_minor bigint,
  repaid_principal_minor bigint,
  repaid_interest_minor bigint,
  remaining_principal_minor bigint,
  remaining_interest_minor bigint,
  due_on date,
  status text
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
    l.id,
    m.display_name,
    l.principal_minor,
    l.total_interest_minor,
    l.repaid_principal_minor,
    l.repaid_interest_minor,
    (l.principal_minor - l.repaid_principal_minor)::bigint,
    (l.total_interest_minor - l.repaid_interest_minor)::bigint,
    l.due_on,
    l.status
  from public.org_loans l
  join public.organization_members m on m.id = l.member_id and m.organization_id = l.organization_id
  where l.organization_id = p_organization
  order by l.due_on, l.created_at;
end;
$$;

create or replace function public.treasurer_audit(p_organization uuid, p_limit integer default 200)
returns table (
  created_at timestamptz,
  actor_user_id uuid,
  action text,
  entity text,
  entity_id text,
  after jsonb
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
  select a.created_at, a.actor_user_id, a.action, a.entity, a.entity_id, a.after
  from public.audit_events a
  where a.organization_id = p_organization
  order by a.created_at desc
  limit p_limit;
end;
$$;

revoke all on function public.treasurer_trial_balance(uuid) from public;
revoke all on function public.treasurer_cash_book(uuid) from public;
revoke all on function public.treasurer_outstanding_loans(uuid) from public;
revoke all on function public.treasurer_audit(uuid, integer) from public;

grant execute on function public.treasurer_trial_balance(uuid) to authenticated;
grant execute on function public.treasurer_cash_book(uuid) to authenticated;
grant execute on function public.treasurer_outstanding_loans(uuid) to authenticated;
grant execute on function public.treasurer_audit(uuid, integer) to authenticated;

grant execute on function public.treasurer_trial_balance(uuid) to service_role;
grant execute on function public.treasurer_cash_book(uuid) to service_role;
grant execute on function public.treasurer_outstanding_loans(uuid) to service_role;
grant execute on function public.treasurer_audit(uuid, integer) to service_role;
