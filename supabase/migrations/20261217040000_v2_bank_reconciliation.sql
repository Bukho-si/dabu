-- Dabu v2 — bank reconciliation
--
-- Makes the books tie 1:1 to the bank statement ("received minus bank charges"):
--   1010 Bank mirrors the actual bank balance;
--   5010 holds fees; 4040 holds bank interest; 2090 holds unidentified credits.
--
-- RPCs: record_bank_charge, record_bank_interest, record_unallocated_deposit,
--        reconcile_deposit (matches an entry and auto-posts its fee).
--
-- Apply after 20261217030000_v2_exit_transfer_recovery.sql.

create table if not exists public.bank_reconciliations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  kind text not null check (kind in ('deposit', 'charge', 'interest', 'unallocated')),
  statement_date date not null default current_date,
  gross_minor bigint not null default 0,
  charges_minor bigint not null default 0,
  net_minor bigint not null default 0,
  entry_type text,
  entry_id uuid,
  reference text,
  status text not null default 'matched' check (status in ('matched', 'unmatched')),
  created_by uuid,
  created_at timestamptz not null default now()
);

grant select on public.bank_reconciliations to authenticated;
grant all on public.bank_reconciliations to service_role;

create index if not exists bank_reconciliations_org_idx on public.bank_reconciliations (organization_id);

alter table public.bank_reconciliations enable row level security;

create policy "org members read bank reconciliations" on public.bank_reconciliations
  for select using (private.is_org_member(organization_id));

create or replace function public.record_bank_charge(
  p_organization uuid,
  p_amount_minor bigint,
  p_reason text,
  p_reference text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_lines jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'amount must be positive' using errcode = '22023';
  end if;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', '5010', 'debit_minor', p_amount_minor, 'credit_minor', 0, 'memo', 'Bank charge: ' || coalesce(p_reason, '')),
    jsonb_build_object('account_code', '1010', 'debit_minor', 0, 'credit_minor', p_amount_minor, 'memo', 'Bank charge paid')
  );

  perform private.post_entry(
    p_organization, current_date, 'Bank charge', 'bank_reconciliation', null,
    'bank_charge:' || gen_random_uuid()::text, v_uid, v_lines
  );

  insert into public.bank_reconciliations (organization_id, kind, statement_date, charges_minor, net_minor, reference, created_by)
  values (p_organization, 'charge', current_date, p_amount_minor, -p_amount_minor, p_reference, v_uid)
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.record_bank_interest(
  p_organization uuid,
  p_amount_minor bigint,
  p_reference text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_lines jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'amount must be positive' using errcode = '22023';
  end if;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', '1010', 'debit_minor', p_amount_minor, 'credit_minor', 0, 'memo', 'Bank interest earned'),
    jsonb_build_object('account_code', '4040', 'debit_minor', 0, 'credit_minor', p_amount_minor, 'memo', 'Bank interest income')
  );

  perform private.post_entry(
    p_organization, current_date, 'Bank interest', 'bank_reconciliation', null,
    'bank_interest:' || gen_random_uuid()::text, v_uid, v_lines
  );

  insert into public.bank_reconciliations (organization_id, kind, statement_date, net_minor, reference, created_by)
  values (p_organization, 'interest', current_date, p_amount_minor, p_reference, v_uid)
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.record_unallocated_deposit(
  p_organization uuid,
  p_amount_minor bigint,
  p_reference text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_lines jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'amount must be positive' using errcode = '22023';
  end if;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', '1010', 'debit_minor', p_amount_minor, 'credit_minor', 0, 'memo', 'Unidentified deposit'),
    jsonb_build_object('account_code', '2090', 'debit_minor', 0, 'credit_minor', p_amount_minor, 'memo', 'Held in suspense')
  );

  perform private.post_entry(
    p_organization, current_date, 'Unidentified deposit', 'bank_reconciliation', null,
    'unallocated:' || gen_random_uuid()::text, v_uid, v_lines
  );

  insert into public.bank_reconciliations (organization_id, kind, statement_date, net_minor, reference, status, created_by)
  values (p_organization, 'unallocated', current_date, p_amount_minor, p_reference, 'unmatched', v_uid)
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.reconcile_deposit(
  p_organization uuid,
  p_statement_date date,
  p_gross_minor bigint,
  p_charges_minor bigint,
  p_entry_type text default null,
  p_entry_id uuid default null,
  p_reference text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_lines jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_gross_minor is null or p_gross_minor <= 0 then
    raise exception 'gross must be positive' using errcode = '22023';
  end if;

  if coalesce(p_charges_minor, 0) > 0 then
    v_lines := jsonb_build_array(
      jsonb_build_object('account_code', '5010', 'debit_minor', p_charges_minor, 'credit_minor', 0, 'memo', 'Deposit fee'),
      jsonb_build_object('account_code', '1010', 'debit_minor', 0, 'credit_minor', p_charges_minor, 'memo', 'Bank corrected to net received')
    );

    perform private.post_entry(
      p_organization, p_statement_date, 'Deposit reconciled', 'bank_reconciliation', null,
      'reconcile:' || gen_random_uuid()::text, v_uid, v_lines
    );
  end if;

  insert into public.bank_reconciliations (
    organization_id, kind, statement_date, gross_minor, charges_minor, net_minor, entry_type, entry_id, reference, created_by
  )
  values (
    p_organization, 'deposit', p_statement_date, p_gross_minor, coalesce(p_charges_minor, 0),
    p_gross_minor - coalesce(p_charges_minor, 0), p_entry_type, p_entry_id, p_reference, v_uid
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.record_bank_charge(uuid, bigint, text, text) from public;
revoke all on function public.record_bank_interest(uuid, bigint, text) from public;
revoke all on function public.record_unallocated_deposit(uuid, bigint, text) from public;
revoke all on function public.reconcile_deposit(uuid, date, bigint, bigint, text, uuid, text) from public;

grant execute on function public.record_bank_charge(uuid, bigint, text, text) to authenticated;
grant execute on function public.record_bank_interest(uuid, bigint, text) to authenticated;
grant execute on function public.record_unallocated_deposit(uuid, bigint, text) to authenticated;
grant execute on function public.reconcile_deposit(uuid, date, bigint, bigint, text, uuid, text) to authenticated;

grant execute on function public.record_bank_charge(uuid, bigint, text, text) to service_role;
grant execute on function public.record_bank_interest(uuid, bigint, text) to service_role;
grant execute on function public.record_unallocated_deposit(uuid, bigint, text) to service_role;
grant execute on function public.reconcile_deposit(uuid, date, bigint, bigint, text, uuid, text) to service_role;
