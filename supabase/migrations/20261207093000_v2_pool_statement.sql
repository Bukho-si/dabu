-- Dabu v2 — member statement (P2)
--
-- Server-computed balances. Members never sum journal lines in the client:
-- savings, credit, arrears and verified contributions come from here.
-- Apply after 20261207091000_v2_pool.sql.

create or replace function public.member_statement(p_organization uuid)
returns table (
  savings_minor bigint,
  credit_minor bigint,
  arrears_minor bigint,
  contributions_minor bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select coalesce(sum(l.credit_minor - l.debit_minor), 0)::bigint
       from public.journal_lines l
       join public.accounts a on a.id = l.account_id
      where l.organization_id = p_organization
        and l.member_id = private.my_membership_id(p_organization)
        and a.code = '2010'),
    (select coalesce(sum(l.credit_minor - l.debit_minor), 0)::bigint
       from public.journal_lines l
       join public.accounts a on a.id = l.account_id
      where l.organization_id = p_organization
        and l.member_id = private.my_membership_id(p_organization)
        and a.code = '2020'),
    (select coalesce(sum(o.amount_due_minor), 0)::bigint
        - coalesce((select sum(pa.amount_minor)
                      from public.payment_allocations pa
                      join public.obligations o2 on o2.id = pa.obligation_id
                     where o2.organization_id = p_organization
                       and o2.member_id = private.my_membership_id(p_organization)), 0)::bigint
       from public.obligations o
      where o.organization_id = p_organization
        and o.member_id = private.my_membership_id(p_organization)
        and o.status = 'open'),
    (select coalesce(sum(p.amount_minor), 0)::bigint
       from public.org_payments p
      where p.organization_id = p_organization
        and p.member_id = private.my_membership_id(p_organization)
        and p.status = 'verified');
$$;

revoke all on function public.member_statement(uuid) from public;
grant execute on function public.member_statement(uuid) to authenticated;
grant execute on function public.member_statement(uuid) to service_role;
