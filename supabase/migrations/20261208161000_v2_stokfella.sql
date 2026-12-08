-- Dabu v2 — stokfella: rounds and payout (distribution)
--
-- Two kinds of round, one engine:
--   cash_pool — members contribute, the pool is shared later, loans against it
--   rotating  — one member receives the lump sum each period
-- `purpose` labels the round (grocery, livestock, meat, cash, ...).
--
-- Payouts are a DISTRIBUTION of the member's own savings: the treasurer can pay
-- out only up to what the member has saved, so balances never go negative and
-- no debt is created by a round.
--
-- Posting:
--   payout  Dr 2010 Member savings   Cr 1020/1010 Cash/Bank
--
-- Apply after 20261208160000_v2_loans.sql.

create table if not exists public.rounds (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('cash_pool', 'rotating')),
  purpose text not null default 'cash',
  frequency text not null default 'weekly',
  amount_minor bigint not null check (amount_minor > 0),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id)
);

alter table public.rounds enable row level security;

drop policy if exists v2_rounds_select on public.rounds;
create policy v2_rounds_select on public.rounds
  for select to authenticated
  using (private.is_org_member(organization_id));

revoke all on public.rounds from anon, authenticated;
grant select on public.rounds to authenticated;
grant all on public.rounds to service_role;

-- ---------------------------------------------------------------------------
-- RPCs.
-- ---------------------------------------------------------------------------

create or replace function public.create_round(
  p_organization uuid,
  p_name text,
  p_kind text,
  p_purpose text default 'cash',
  p_frequency text default 'weekly',
  p_amount_minor bigint default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_round uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_kind not in ('cash_pool', 'rotating') then
    raise exception 'invalid round kind' using errcode = '22023';
  end if;

  if btrim(coalesce(p_name, '')) = '' then
    raise exception 'name is required' using errcode = '22023';
  end if;

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'amount must be positive' using errcode = '22023';
  end if;

  insert into public.rounds (organization_id, name, kind, purpose, frequency, amount_minor, created_by)
  values (p_organization, btrim(p_name), p_kind, btrim(coalesce(p_purpose, 'cash')), btrim(coalesce(p_frequency, 'weekly')), p_amount_minor, v_uid)
  returning id into v_round;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'round.created', 'round', v_round::text, jsonb_build_object('kind', p_kind, 'purpose', p_purpose, 'amount_minor', p_amount_minor));

  return v_round;
end;
$$;

create or replace function public.close_round(
  p_organization uuid,
  p_round uuid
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

  update public.rounds set status = 'closed', updated_at = now()
  where organization_id = p_organization and id = p_round;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id)
  values (p_organization, v_uid, 'round.closed', 'round', p_round::text);
end;
$$;

create or replace function public.list_rounds(p_organization uuid)
returns table (id uuid, name text, kind text, purpose text, frequency text, amount_minor bigint, status text)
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
  select r.id, r.name, r.kind, r.purpose, r.frequency, r.amount_minor, r.status
  from public.rounds r
  where r.organization_id = p_organization
  order by r.created_at desc;
end;
$$;

-- Pay a member out of their own savings (distribution). Used by rotating rounds
-- (the lump sum) and cash-pool shares at the share date.
create or replace function public.disburse_to_member(
  p_organization uuid,
  p_member uuid,
  p_amount_minor bigint,
  p_channel text default 'cash',
  p_round uuid default null,
  p_reference text default null
)
returns table (receipt_no text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_savings bigint;
  v_account text;
  v_lines jsonb;
  v_entry uuid;
  v_receipt text;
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

  if not exists (
    select 1 from public.organization_members
    where organization_id = p_organization and id = p_member and status = 'active'
  ) then
    raise exception 'member not found' using errcode = '22023';
  end if;

  select coalesce(sum(l.credit_minor - l.debit_minor), 0)
    into v_savings
  from public.journal_lines l
  join public.accounts a on a.id = l.account_id
  where l.organization_id = p_organization
    and l.member_id = p_member
    and a.code = '2010';

  if v_savings < p_amount_minor then
    raise exception 'insufficient savings for this payout' using errcode = '22023';
  end if;

  v_account := case p_channel when 'cash' then '1020' else '1010' end;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', '2010', 'debit_minor', p_amount_minor, 'credit_minor', 0, 'member_id', p_member, 'memo', 'Round payout'),
    jsonb_build_object('account_code', v_account, 'debit_minor', 0, 'credit_minor', p_amount_minor, 'member_id', p_member, 'memo', 'Round payout')
  );

  v_entry := private.post_entry(
    p_organization, current_date, 'Round payout', 'round_payout', p_round,
    'round_payout:' || gen_random_uuid()::text, v_uid, v_lines
  );

  v_receipt := 'R-' || lpad(private.next_sequence(p_organization, 'receipt')::text, 5, '0');

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'round.payout', 'organization_member', p_member::text,
          jsonb_build_object('amount_minor', p_amount_minor, 'round_id', p_round, 'receipt_no', v_receipt));

  return query select v_receipt;
end;
$$;

revoke all on function public.create_round(uuid, text, text, text, text, bigint) from public;
revoke all on function public.close_round(uuid, uuid) from public;
revoke all on function public.list_rounds(uuid) from public;
revoke all on function public.disburse_to_member(uuid, uuid, bigint, text, uuid, text) from public;

grant execute on function public.create_round(uuid, text, text, text, text, bigint) to authenticated;
grant execute on function public.close_round(uuid, uuid) to authenticated;
grant execute on function public.list_rounds(uuid) to authenticated;
grant execute on function public.disburse_to_member(uuid, uuid, bigint, text, uuid, text) to authenticated;

grant execute on function public.create_round(uuid, text, text, text, text, bigint) to service_role;
grant execute on function public.close_round(uuid, uuid) to service_role;
grant execute on function public.list_rounds(uuid) to service_role;
grant execute on function public.disburse_to_member(uuid, uuid, bigint, text, uuid, text) to service_role;
