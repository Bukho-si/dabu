-- Dabu v2 — ledger foundation (P2a)
--
-- One journal per organisation. Every module posts here; module tables never
-- hold money balances. Money is integer minor units.
--
-- This migration adds:
--   accounts, org_sequences, journal_entries, journal_lines
--   a default chart of accounts seeded per organisation
--   private.post_entry() — the only balanced posting path
--   a deferred balance trigger as a backstop
--   RLS: members see their own lines, officers see the organisation's journal
--
-- Run after 20261206223000_v2_core.sql. Additive only.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_type where typname = 'account_type') then
    create type public.account_type as enum ('asset', 'liability', 'equity', 'income', 'expense');
  end if;
  if not exists (select 1 from pg_type where typname = 'journal_status') then
    create type public.journal_status as enum ('posted', 'reversed');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Accounts
-- ---------------------------------------------------------------------------

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  code text not null,
  name text not null,
  type public.account_type not null,
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  is_system boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, code),
  unique (organization_id, id)
);

create table if not exists public.org_sequences (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  next_value bigint not null default 1 check (next_value >= 1),
  primary key (organization_id, name)
);

-- ---------------------------------------------------------------------------
-- Journal
-- ---------------------------------------------------------------------------

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  entry_date date not null default current_date,
  memo text not null,
  source_type text not null,
  source_id uuid,
  idempotency_key text not null,
  status public.journal_status not null default 'posted',
  reversal_of uuid,
  posted_by uuid not null,
  created_at timestamptz not null default now(),
  unique (organization_id, idempotency_key),
  unique (organization_id, id),
  foreign key (organization_id, reversal_of) references public.journal_entries (organization_id, id)
);

create table if not exists public.journal_lines (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  entry_id uuid not null,
  account_id uuid not null,
  debit_minor bigint not null default 0 check (debit_minor >= 0),
  credit_minor bigint not null default 0 check (credit_minor >= 0),
  member_id uuid,
  payment_id uuid,
  obligation_id uuid,
  memo text,
  created_at timestamptz not null default now(),
  check ((debit_minor > 0) <> (credit_minor > 0)),
  unique (organization_id, id),
  foreign key (organization_id, entry_id) references public.journal_entries (organization_id, id),
  foreign key (organization_id, account_id) references public.accounts (organization_id, id),
  foreign key (organization_id, member_id) references public.organization_members (organization_id, id)
);

create index if not exists journal_lines_entry_idx on public.journal_lines (organization_id, entry_id);
create index if not exists journal_lines_member_idx on public.journal_lines (organization_id, member_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Default chart of accounts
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
    (_org, '2010', 'Member savings', 'liability', v_currency, true),
    (_org, '2020', 'Member credit', 'liability', v_currency, true),
    (_org, '4010', 'Interest income', 'income', v_currency, true),
    (_org, '4020', 'Penalties', 'income', v_currency, true),
    (_org, '4030', 'Joining fees', 'income', v_currency, true),
    (_org, '5010', 'Bank charges', 'expense', v_currency, true)
  on conflict (organization_id, code) do nothing;
end;
$$;

create or replace function private.on_organization_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.seed_accounts(new.id);
  return new;
end;
$$;

drop trigger if exists v2_seed_accounts on public.organizations;
create trigger v2_seed_accounts
  after insert on public.organizations
  for each row execute function private.on_organization_created();

-- Backfill organisations that already exist.
select private.seed_accounts(id) from public.organizations;

-- ---------------------------------------------------------------------------
-- Sequences (receipts, references)
-- ---------------------------------------------------------------------------

create or replace function private.next_sequence(_org uuid, _name text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_value bigint;
begin
  insert into public.org_sequences (organization_id, name, next_value)
  values (_org, _name, 1)
  on conflict (organization_id, name)
  do update set next_value = org_sequences.next_value + 1
  returning next_value into v_value;

  return v_value;
end;
$$;

-- The caller's membership in an organisation, used by member-scoped policies.
create or replace function private.my_membership_id(_org uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.id
  from public.organization_members m
  where m.organization_id = _org
    and m.user_id = (select auth.uid())
    and m.status = 'active';
$$;

grant execute on function private.my_membership_id(uuid) to authenticated;
grant execute on function private.my_membership_id(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Posting
-- ---------------------------------------------------------------------------

create or replace function private.assert_entry_balanced()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_debit bigint;
  v_credit bigint;
begin
  select coalesce(sum(debit_minor), 0), coalesce(sum(credit_minor), 0)
    into v_debit, v_credit
  from public.journal_lines
  where organization_id = new.organization_id
    and entry_id = new.entry_id;

  if v_debit <> v_credit then
    raise exception 'journal entry % is unbalanced: debit % credit %',
      new.entry_id, v_debit, v_credit;
  end if;

  return new;
end;
$$;

drop trigger if exists v2_journal_balanced on public.journal_lines;
create constraint trigger v2_journal_balanced
  after insert on public.journal_lines
  deferrable initially deferred
  for each row execute function private.assert_entry_balanced();

-- The only supported posting path.
-- Lines: [{"account_code":"1010","debit_minor":10000,"credit_minor":0,
--          "member_id":null,"payment_id":null,"obligation_id":null,"memo":null}]
create or replace function private.post_entry(
  _org uuid,
  _date date,
  _memo text,
  _source_type text,
  _source_id uuid,
  _idempotency text,
  _actor uuid,
  _lines jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry uuid;
  v_debit bigint;
  v_credit bigint;
  v_count integer;
  v_matched integer;
begin
  if _actor is null then
    raise exception 'posting actor is required' using errcode = '28000';
  end if;

  select id into v_entry
  from public.journal_entries
  where organization_id = _org and idempotency_key = _idempotency;

  if v_entry is not null then
    return v_entry;
  end if;

  if _lines is null or jsonb_typeof(_lines) <> 'array' or jsonb_array_length(_lines) < 2 then
    raise exception 'a journal entry needs at least two lines' using errcode = '22023';
  end if;

  select
    coalesce(sum(coalesce((l ->> 'debit_minor')::bigint, 0)), 0),
    coalesce(sum(coalesce((l ->> 'credit_minor')::bigint, 0)), 0),
    count(*)
  into v_debit, v_credit, v_count
  from jsonb_array_elements(_lines) l;

  if v_debit <> v_credit or v_debit = 0 then
    raise exception 'unbalanced entry: debit % credit %', v_debit, v_credit using errcode = '22023';
  end if;

  insert into public.journal_entries (
    organization_id, entry_date, memo, source_type, source_id, idempotency_key, posted_by
  )
  values (_org, coalesce(_date, current_date), _memo, _source_type, _source_id, _idempotency, _actor)
  returning id into v_entry;

  insert into public.journal_lines (
    organization_id, entry_id, account_id, debit_minor, credit_minor,
    member_id, payment_id, obligation_id, memo
  )
  select
    _org,
    v_entry,
    a.id,
    coalesce((l ->> 'debit_minor')::bigint, 0),
    coalesce((l ->> 'credit_minor')::bigint, 0),
    nullif(l ->> 'member_id', '')::uuid,
    nullif(l ->> 'payment_id', '')::uuid,
    nullif(l ->> 'obligation_id', '')::uuid,
    nullif(l ->> 'memo', '')
  from jsonb_array_elements(_lines) l
  join public.accounts a
    on a.organization_id = _org
   and a.code = (l ->> 'account_code')
   and a.active;

  get diagnostics v_matched = row_count;
  if v_matched <> v_count then
    raise exception 'unknown or inactive account code in entry' using errcode = '22023';
  end if;

  return v_entry;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.accounts enable row level security;
alter table public.org_sequences enable row level security;
alter table public.journal_entries enable row level security;
alter table public.journal_lines enable row level security;

drop policy if exists v2_accounts_select_member on public.accounts;
create policy v2_accounts_select_member on public.accounts
  for select to authenticated
  using (private.is_org_member(organization_id));

drop policy if exists v2_journal_entries_select_officer on public.journal_entries;
create policy v2_journal_entries_select_officer on public.journal_entries
  for select to authenticated
  using (private.has_org_role(organization_id, array['owner', 'treasurer', 'verifier']::public.org_role[]));

drop policy if exists v2_journal_lines_select on public.journal_lines;
create policy v2_journal_lines_select on public.journal_lines
  for select to authenticated
  using (
    private.has_org_role(organization_id, array['owner', 'treasurer', 'verifier']::public.org_role[])
    or member_id = private.my_membership_id(organization_id)
  );

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

revoke all on public.accounts, public.org_sequences, public.journal_entries, public.journal_lines
  from anon, authenticated;

grant select on public.accounts to authenticated;
grant select on public.journal_entries to authenticated;
grant select on public.journal_lines to authenticated;

grant all on public.accounts, public.org_sequences, public.journal_entries, public.journal_lines
  to service_role;

grant usage on schema private to service_role;
grant execute on function private.seed_accounts(uuid) to service_role;
grant execute on function private.next_sequence(uuid, text) to service_role;
grant execute on function private.post_entry(uuid, date, text, text, uuid, text, uuid, jsonb) to service_role;
