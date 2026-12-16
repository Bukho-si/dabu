-- Dabu v2 — settlement accounts, profit flag, flat-only interest, profit read
--
-- 1. New accounts: 1040 Recovery in transit, 2090 Unallocated deposits,
--    4040 Bank interest income, 6010 Bad debt / unrecoverable.
-- 2. organization_members.profit_share_eligible (default true) — flipped false
--    by Rule A / Rule B.
-- 3. Interest model is flat-only; monthly_accruing is removed.
-- 4. profit_earned reads the realised profit (interest + penalties + bank interest).
--
-- Apply after 20261209140000_v2_event_register.sql.

-- ---------------------------------------------------------------------------
-- Chart of accounts (add the settlement/reconciliation accounts).
-- ---------------------------------------------------------------------------
create or replace function private.seed_accounts(_org uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_currency text;
begin
  select currency into v_currency from public.organizations where id = _org;
  if v_currency is null then
    return;
  end if;

  insert into public.accounts (organization_id, code, name, type, currency, is_system)
  values
    (_org, '1010', 'Bank', 'asset', v_currency, true),
    (_org, '1020', 'Cash on hand', 'asset', v_currency, true),
    (_org, '1040', 'Recovery in transit', 'asset', v_currency, true),
    (_org, '1300', 'Loan receivable', 'asset', v_currency, true),
    (_org, '1310', 'Interest receivable', 'asset', v_currency, true),
    (_org, '2010', 'Member savings', 'liability', v_currency, true),
    (_org, '2020', 'Member credit', 'liability', v_currency, true),
    (_org, '2050', 'Funeral events held', 'liability', v_currency, true),
    (_org, '2090', 'Unallocated deposits', 'liability', v_currency, true),
    (_org, '4010', 'Interest income', 'income', v_currency, true),
    (_org, '4020', 'Penalties', 'income', v_currency, true),
    (_org, '4030', 'Joining fees', 'income', v_currency, true),
    (_org, '4040', 'Bank interest income', 'income', v_currency, true),
    (_org, '5010', 'Bank charges', 'expense', v_currency, true),
    (_org, '6010', 'Bad debt / unrecoverable', 'expense', v_currency, true)
  on conflict (organization_id, code) do nothing;
end;
$$;

insert into public.accounts (organization_id, code, name, type, currency, is_system)
select o.id, '1040', 'Recovery in transit', 'asset', o.currency, true
from public.organizations o
on conflict (organization_id, code) do nothing;

insert into public.accounts (organization_id, code, name, type, currency, is_system)
select o.id, '2090', 'Unallocated deposits', 'liability', o.currency, true
from public.organizations o
on conflict (organization_id, code) do nothing;

insert into public.accounts (organization_id, code, name, type, currency, is_system)
select o.id, '4040', 'Bank interest income', 'income', o.currency, true
from public.organizations o
on conflict (organization_id, code) do nothing;

insert into public.accounts (organization_id, code, name, type, currency, is_system)
select o.id, '6010', 'Bad debt / unrecoverable', 'expense', o.currency, true
from public.organizations o
on conflict (organization_id, code) do nothing;

-- ---------------------------------------------------------------------------
-- Profit-share eligibility.
-- ---------------------------------------------------------------------------
alter table public.organization_members
  add column if not exists profit_share_eligible boolean not null default true;

-- ---------------------------------------------------------------------------
-- Interest model: flat only.
-- ---------------------------------------------------------------------------
alter table public.group_rules
  drop constraint if exists group_rules_loan_interest_model_check;
alter table public.group_rules
  add constraint group_rules_loan_interest_model_check check (loan_interest_model = 'flat_simple');

-- ---------------------------------------------------------------------------
-- Profit read.
-- ---------------------------------------------------------------------------
create or replace function public.profit_earned(p_organization uuid)
returns table (interest_minor bigint, penalties_minor bigint, bank_interest_minor bigint, total_minor bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_i bigint;
  v_p bigint;
  v_b bigint;
begin
  if not private.is_committee(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select coalesce(sum(l.credit_minor - l.debit_minor), 0) into v_i
  from public.journal_lines l join public.accounts a on a.id = l.account_id
  where l.organization_id = p_organization and a.code = '4010';

  select coalesce(sum(l.credit_minor - l.debit_minor), 0) into v_p
  from public.journal_lines l join public.accounts a on a.id = l.account_id
  where l.organization_id = p_organization and a.code = '4020';

  select coalesce(sum(l.credit_minor - l.debit_minor), 0) into v_b
  from public.journal_lines l join public.accounts a on a.id = l.account_id
  where l.organization_id = p_organization and a.code = '4040';

  interest_minor := v_i;
  penalties_minor := v_p;
  bank_interest_minor := v_b;
  total_minor := v_i + v_p + v_b;
  return next;
end;
$$;

revoke all on function public.profit_earned(uuid) from public;
grant execute on function public.profit_earned(uuid) to authenticated;
grant execute on function public.profit_earned(uuid) to service_role;
