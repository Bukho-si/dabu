-- Dabu v2 — fixes: arrears math and loan-penalty accounting
--
-- 1. member_statement arrears now sums per-obligation outstanding (amount_due
--    minus that obligation's own allocations) instead of subtracting ALL of a
--    member's allocations from only the open obligations. This was the bug
--    where a member who had paid before but was now behind could still read
--    "up to date".
-- 2. record_loan_penalty no longer posts Dr 1310 / Cr 4020. A penalty is extra
--    interest the member owes: it is added to the loan's outstanding interest
--    and recognised as interest income (Cr 4010) when the member pays or the
--    loan is offset — the same path as normal interest. This removes the stuck
--    Dr balance left in 1310 when a penalised loan was offset.
--
-- Apply after 20261208233000_v2_fifo_exit.sql.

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
    coalesce((
      select sum(o.amount_due_minor - coalesce(pa.paid, 0))
      from public.obligations o
      left join lateral (
        select coalesce(sum(a.amount_minor), 0)::bigint as paid
        from public.payment_allocations a
        where a.obligation_id = o.id
      ) pa on true
      where o.organization_id = p_organization and o.member_id = v_self and o.status = 'open'
    ), 0)::bigint,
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

  update public.org_loans
  set total_interest_minor = total_interest_minor + p_penalty_minor, updated_at = now()
  where id = p_loan;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'loan.penalty', 'org_loan', p_loan::text,
          jsonb_build_object('penalty_minor', p_penalty_minor, 'memo', p_memo));
end;
$$;

revoke all on function public.member_statement(uuid) from public;
revoke all on function public.record_loan_penalty(uuid, uuid, bigint, text) from public;

grant execute on function public.member_statement(uuid) to authenticated;
grant execute on function public.record_loan_penalty(uuid, uuid, bigint, text) to authenticated;

grant execute on function public.member_statement(uuid) to service_role;
grant execute on function public.record_loan_penalty(uuid, uuid, bigint, text) to service_role;
