-- Dabu v2 — loans (gain side, used by the cash-pool stokfella)
--
-- Record-only. Flat simple interest for now (documented, review before prod).
-- Tables are `org_loans` / `org_loan_repayments` to avoid the legacy Hustlers
-- Fund tables `loans` / `loan_repayments`, which are preserved untouched.
--
-- Posting:
--   issue     Dr 1300 Loan receivable   Cr 1020/1010 Cash/Bank
--   repayment Dr 1020/1010 Cash/Bank    Cr 1300 (principal) + Cr 4010 (interest)
-- Money officers only.
--
-- Apply after 20261208150000_v2_housekeeping.sql.

-- ---------------------------------------------------------------------------
-- Chart of accounts (add loan receivables).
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
    (_org, '1300', 'Loan receivable', 'asset', v_currency, true),
    (_org, '1310', 'Interest receivable', 'asset', v_currency, true),
    (_org, '2010', 'Member savings', 'liability', v_currency, true),
    (_org, '2020', 'Member credit', 'liability', v_currency, true),
    (_org, '2050', 'Funeral events held', 'liability', v_currency, true),
    (_org, '4010', 'Interest income', 'income', v_currency, true),
    (_org, '4020', 'Penalties', 'income', v_currency, true),
    (_org, '4030', 'Joining fees', 'income', v_currency, true),
    (_org, '5010', 'Bank charges', 'expense', v_currency, true)
  on conflict (organization_id, code) do nothing;
end;
$$;

insert into public.accounts (organization_id, code, name, type, currency, is_system)
select o.id, '1300', 'Loan receivable', 'asset', o.currency, true
from public.organizations o
on conflict (organization_id, code) do nothing;

insert into public.accounts (organization_id, code, name, type, currency, is_system)
select o.id, '1310', 'Interest receivable', 'asset', o.currency, true
from public.organizations o
on conflict (organization_id, code) do nothing;

-- ---------------------------------------------------------------------------
-- Tables.
-- ---------------------------------------------------------------------------

create table if not exists public.org_loans (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  member_id uuid not null,
  principal_minor bigint not null check (principal_minor > 0),
  interest_rate_bps integer not null default 0 check (interest_rate_bps >= 0),
  total_interest_minor bigint not null default 0 check (total_interest_minor >= 0),
  issued_on date not null default current_date,
  due_on date not null,
  status text not null default 'active' check (status in ('active', 'repaid', 'defaulted')),
  repaid_principal_minor bigint not null default 0 check (repaid_principal_minor >= 0),
  repaid_interest_minor bigint not null default 0 check (repaid_interest_minor >= 0),
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, member_id) references public.organization_members (organization_id, id)
);

create table if not exists public.org_loan_repayments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  loan_id uuid not null,
  amount_minor bigint not null check (amount_minor > 0),
  principal_minor bigint not null check (principal_minor >= 0),
  interest_minor bigint not null check (interest_minor >= 0),
  paid_on date not null default current_date,
  recorded_by uuid not null,
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, loan_id) references public.org_loans (organization_id, id) on delete cascade,
  check (principal_minor + interest_minor = amount_minor)
);

create index if not exists org_loans_member_idx on public.org_loans (organization_id, member_id, status);
create index if not exists org_loan_repayments_loan_idx on public.org_loan_repayments (organization_id, loan_id);

alter table public.org_loans enable row level security;
alter table public.org_loan_repayments enable row level security;

drop policy if exists v2_org_loans_select on public.org_loans;
create policy v2_org_loans_select on public.org_loans
  for select to authenticated
  using (
    member_id = private.my_membership_id(organization_id)
    or private.is_committee(organization_id)
  );

drop policy if exists v2_org_loan_repayments_select on public.org_loan_repayments;
create policy v2_org_loan_repayments_select on public.org_loan_repayments
  for select to authenticated
  using (private.is_committee(organization_id));

revoke all on public.org_loans, public.org_loan_repayments from anon, authenticated;
grant select on public.org_loans to authenticated;
grant select on public.org_loan_repayments to authenticated;
grant all on public.org_loans, public.org_loan_repayments to service_role;

-- ---------------------------------------------------------------------------
-- RPCs.
-- ---------------------------------------------------------------------------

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

create or replace function public.record_loan_repayment(
  p_organization uuid,
  p_loan uuid,
  p_amount_minor bigint,
  p_principal_minor bigint,
  p_interest_minor bigint,
  p_channel text default 'cash'
)
returns table (receipt_no text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_loan public.org_loans;
  v_repay uuid;
  v_account text;
  v_lines jsonb;
  v_receipt text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_principal_minor is null or p_interest_minor is null
     or p_principal_minor < 0 or p_interest_minor < 0
     or p_amount_minor is null or p_amount_minor <= 0
     or p_principal_minor + p_interest_minor <> p_amount_minor then
    raise exception 'principal plus interest must equal the amount' using errcode = '22023';
  end if;

  select * into v_loan from public.org_loans where id = p_loan and organization_id = p_organization for update;
  if v_loan.id is null then
    raise exception 'loan not found' using errcode = '22023';
  end if;

  if v_loan.status <> 'active' then
    raise exception 'loan is not active' using errcode = '22023';
  end if;

  if p_principal_minor > (v_loan.principal_minor - v_loan.repaid_principal_minor) then
    raise exception 'principal exceeds the remaining balance' using errcode = '22023';
  end if;

  if p_interest_minor > (v_loan.total_interest_minor - v_loan.repaid_interest_minor) then
    raise exception 'interest exceeds the remaining balance' using errcode = '22023';
  end if;

  insert into public.org_loan_repayments (
    organization_id, loan_id, amount_minor, principal_minor, interest_minor, recorded_by
  )
  values (p_organization, p_loan, p_amount_minor, p_principal_minor, p_interest_minor, v_uid)
  returning id into v_repay;

  v_account := case p_channel when 'cash' then '1020' else '1010' end;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', v_account, 'debit_minor', p_amount_minor, 'credit_minor', 0, 'member_id', v_loan.member_id, 'memo', 'Loan repayment')
  );

  if p_principal_minor > 0 then
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object('account_code', '1300', 'debit_minor', 0, 'credit_minor', p_principal_minor, 'member_id', v_loan.member_id, 'memo', 'Principal repaid')
    );
  end if;

  if p_interest_minor > 0 then
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object('account_code', '4010', 'debit_minor', 0, 'credit_minor', p_interest_minor, 'member_id', v_loan.member_id, 'memo', 'Interest')
    );
  end if;

  perform private.post_entry(
    p_organization, current_date, 'Loan repayment', 'loan', p_loan,
    'loan_repayment:' || v_repay::text, v_uid, v_lines
  );

  v_receipt := 'R-' || lpad(private.next_sequence(p_organization, 'receipt')::text, 5, '0');

  update public.org_loans
  set repaid_principal_minor = repaid_principal_minor + p_principal_minor,
      repaid_interest_minor = repaid_interest_minor + p_interest_minor,
      status = case
        when (repaid_principal_minor + p_principal_minor >= principal_minor)
         and (repaid_interest_minor + p_interest_minor >= total_interest_minor)
        then 'repaid'
        else status
      end,
      updated_at = now()
  where id = p_loan;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'loan.repayment', 'org_loan', p_loan::text,
          jsonb_build_object('amount_minor', p_amount_minor, 'principal_minor', p_principal_minor, 'interest_minor', p_interest_minor, 'receipt_no', v_receipt));

  return query select v_receipt;
end;
$$;

revoke all on function public.issue_loan(uuid, uuid, bigint, integer, date, text) from public;
revoke all on function public.record_loan_repayment(uuid, uuid, bigint, bigint, bigint, text) from public;
grant execute on function public.issue_loan(uuid, uuid, bigint, integer, date, text) to authenticated;
grant execute on function public.record_loan_repayment(uuid, uuid, bigint, bigint, bigint, text) to authenticated;
grant execute on function public.issue_loan(uuid, uuid, bigint, integer, date, text) to service_role;
grant execute on function public.record_loan_repayment(uuid, uuid, bigint, bigint, bigint, text) to service_role;
