-- Dabu v2 — settlement actions (Rule A and Rule B)
--
-- Rule A: settle_loan_from_savings — a member current on subs but defaulted on a
--   loan has the principal offset from savings, the interest waived, and is
--   disqualified from profit share. Any principal shortfall carries over.
-- Rule B: write_off_loan — a member defaulted on both sides is written off to
--   bad debt, evicted, and disqualified.
--
-- Apply after 20261217000000_v2_settlement_accounts.sql.

alter table public.org_loans
  drop constraint if exists org_loans_status_check;
alter table public.org_loans
  add constraint org_loans_status_check
  check (status in ('active', 'repaid', 'defaulted', 'settled', 'written_off'));

create or replace function public.settle_loan_from_savings(
  p_organization uuid,
  p_loan uuid
)
returns table (offset_minor bigint, remaining_principal_minor bigint, waived_interest_minor bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_loan public.org_loans;
  v_savings bigint := 0;
  v_principal bigint;
  v_interest bigint;
  v_offset bigint := 0;
  v_lines jsonb;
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

  select * into v_loan
  from public.org_loans
  where id = p_loan and organization_id = p_organization and status = 'active'
  for update;

  if v_loan.id is null then
    raise exception 'active loan not found' using errcode = '22023';
  end if;

  v_principal := v_loan.principal_minor - v_loan.repaid_principal_minor;
  v_interest := v_loan.total_interest_minor - v_loan.repaid_interest_minor;

  select coalesce(sum(l.credit_minor - l.debit_minor), 0) into v_savings
  from public.journal_lines l
  join public.accounts a on a.id = l.account_id
  where l.organization_id = p_organization and l.member_id = v_loan.member_id and a.code = '2010';

  v_offset := least(v_savings, v_principal);

  if v_offset > 0 then
    v_lines := jsonb_build_array(
      jsonb_build_object('account_code', '2010', 'debit_minor', v_offset, 'credit_minor', 0, 'member_id', v_loan.member_id, 'memo', 'Loan principal offset from savings'),
      jsonb_build_object('account_code', '1300', 'debit_minor', 0, 'credit_minor', v_offset, 'member_id', v_loan.member_id, 'memo', 'Loan principal settled')
    );

    perform private.post_entry(
      p_organization, current_date, 'Loan settled from savings', 'org_loan', p_loan,
      'loan_settle:' || p_loan::text, v_uid, v_lines
    );
  end if;

  update public.org_loans
  set repaid_principal_minor = repaid_principal_minor + v_offset,
      total_interest_minor = repaid_interest_minor,
      status = case when v_offset >= v_principal then 'settled' else 'active' end,
      updated_at = now()
  where id = p_loan;

  update public.organization_members
  set profit_share_eligible = false, updated_at = now()
  where organization_id = p_organization and id = v_loan.member_id;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'loan.settled_from_savings', 'org_loan', p_loan::text,
          jsonb_build_object('offset_minor', v_offset, 'remaining_principal_minor', greatest(v_principal - v_offset, 0), 'waived_interest_minor', v_interest));

  offset_minor := v_offset;
  remaining_principal_minor := greatest(v_principal - v_offset, 0);
  waived_interest_minor := v_interest;
  return next;
end;
$$;

create or replace function public.write_off_loan(
  p_organization uuid,
  p_loan uuid
)
returns table (written_off_minor bigint, recovered_from_savings_minor bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_loan public.org_loans;
  v_savings bigint := 0;
  v_principal bigint;
  v_interest bigint;
  v_offset bigint := 0;
  v_remaining bigint;
  v_lines jsonb;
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

  select * into v_loan
  from public.org_loans
  where id = p_loan and organization_id = p_organization and status in ('active', 'defaulted')
  for update;

  if v_loan.id is null then
    raise exception 'loan not found' using errcode = '22023';
  end if;

  v_principal := v_loan.principal_minor - v_loan.repaid_principal_minor;
  v_interest := v_loan.total_interest_minor - v_loan.repaid_interest_minor;

  select coalesce(sum(l.credit_minor - l.debit_minor), 0) into v_savings
  from public.journal_lines l
  join public.accounts a on a.id = l.account_id
  where l.organization_id = p_organization and l.member_id = v_loan.member_id and a.code = '2010';

  v_offset := least(v_savings, v_principal);
  v_remaining := v_principal - v_offset;

  v_lines := jsonb_build_array();

  if v_offset > 0 then
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object('account_code', '2010', 'debit_minor', v_offset, 'credit_minor', 0, 'member_id', v_loan.member_id, 'memo', 'Savings consumed against loan')
    );
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object('account_code', '1300', 'debit_minor', 0, 'credit_minor', v_offset, 'member_id', v_loan.member_id, 'memo', 'Loan principal reduced')
    );
  end if;

  if v_remaining > 0 then
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object('account_code', '6010', 'debit_minor', v_remaining, 'credit_minor', 0, 'member_id', v_loan.member_id, 'memo', 'Bad debt written off')
    );
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object('account_code', '1300', 'debit_minor', 0, 'credit_minor', v_remaining, 'member_id', v_loan.member_id, 'memo', 'Loan principal written off')
    );
  end if;

  if jsonb_array_length(v_lines) >= 2 then
    perform private.post_entry(
      p_organization, current_date, 'Loan written off', 'org_loan', p_loan,
      'loan_writeoff:' || p_loan::text, v_uid, v_lines
    );
  end if;

  update public.org_loans
  set status = 'written_off',
      repaid_principal_minor = repaid_principal_minor + v_offset,
      total_interest_minor = repaid_interest_minor,
      updated_at = now()
  where id = p_loan;

  update public.organization_members
  set status = 'expelled', profit_share_eligible = false, updated_at = now()
  where organization_id = p_organization and id = v_loan.member_id;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'loan.written_off', 'org_loan', p_loan::text,
          jsonb_build_object('written_off_minor', v_remaining, 'recovered_from_savings_minor', v_offset, 'waived_interest_minor', v_interest));

  written_off_minor := v_remaining;
  recovered_from_savings_minor := v_offset;
  return next;
end;
$$;

revoke all on function public.settle_loan_from_savings(uuid, uuid) from public;
revoke all on function public.write_off_loan(uuid, uuid) from public;
grant execute on function public.settle_loan_from_savings(uuid, uuid) to authenticated;
grant execute on function public.write_off_loan(uuid, uuid) to authenticated;
grant execute on function public.settle_loan_from_savings(uuid, uuid) to service_role;
grant execute on function public.write_off_loan(uuid, uuid) to service_role;
