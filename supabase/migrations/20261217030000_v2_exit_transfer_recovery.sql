-- Dabu v2 — exit sign-off, slot transfer, bad-debt recovery
--
-- 1. settlement_agreements — a numbered, signed-off record for any member exit.
-- 2. slot_transfers — an approved slot move between members (equity shift).
-- 3. loan_recoveries — bad debt recovered by the follow-up committee.
-- 4. transfer_slot, recover_bad_debt, remit_recovery RPCs.
--
-- Apply after 20261217020000_v2_profit_tiers.sql.

create table if not exists public.settlement_agreements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  member_id uuid not null,
  reason text not null,
  savings_minor bigint not null default 0,
  loan_principal_minor bigint not null default 0,
  loan_interest_minor bigint not null default 0,
  net_payout_minor bigint not null default 0,
  payout_channel text,
  agreed_at timestamptz not null default now(),
  member_acknowledged boolean not null default false,
  signed_off_by uuid,
  reference text,
  created_at timestamptz not null default now(),
  foreign key (organization_id, member_id)
    references public.organization_members(organization_id, id)
);

create table if not exists public.slot_transfers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  from_member_id uuid not null,
  to_member_id uuid not null,
  slots integer not null check (slots > 0),
  value_minor bigint not null default 0,
  approved_by uuid,
  approved_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  foreign key (organization_id, from_member_id)
    references public.organization_members(organization_id, id),
  foreign key (organization_id, to_member_id)
    references public.organization_members(organization_id, id)
);

create table if not exists public.loan_recoveries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  loan_id uuid not null,
  amount_minor bigint not null check (amount_minor > 0),
  collector_name text,
  collected_at timestamptz not null default now(),
  remitted_at timestamptz
);

grant select on public.settlement_agreements to authenticated;
grant all on public.settlement_agreements to service_role;
grant select on public.slot_transfers to authenticated;
grant all on public.slot_transfers to service_role;
grant select on public.loan_recoveries to authenticated;
grant all on public.loan_recoveries to service_role;

create index if not exists settlement_agreements_org_idx on public.settlement_agreements (organization_id);
create index if not exists slot_transfers_org_idx on public.slot_transfers (organization_id);
create index if not exists loan_recoveries_org_idx on public.loan_recoveries (organization_id);

alter table public.settlement_agreements enable row level security;
alter table public.slot_transfers enable row level security;
alter table public.loan_recoveries enable row level security;

create policy "org members read settlement agreements" on public.settlement_agreements
  for select using (private.is_org_member(organization_id));
create policy "org members read slot transfers" on public.slot_transfers
  for select using (private.is_org_member(organization_id));
create policy "org members read loan recoveries" on public.loan_recoveries
  for select using (private.is_org_member(organization_id));

create or replace function public.transfer_slot(
  p_organization uuid,
  p_from_member uuid,
  p_to_member uuid,
  p_slots integer,
  p_value_minor bigint
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_transfer uuid;
  v_from_slots integer;
  v_lines jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_committee(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_slots is null or p_slots <= 0 then
    raise exception 'slots must be positive' using errcode = '22023';
  end if;

  if p_from_member = p_to_member then
    raise exception 'cannot transfer to the same member' using errcode = '22023';
  end if;

  select m.slots into v_from_slots
  from public.organization_members m
  where m.organization_id = p_organization and m.id = p_from_member and m.status in ('active', 'suspended')
  for update;

  if v_from_slots is null or v_from_slots < p_slots then
    raise exception 'member does not hold enough slots' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.organization_members m
    where m.organization_id = p_organization and m.id = p_to_member and m.status = 'active'
  ) then
    raise exception 'receiving member not found' using errcode = '22023';
  end if;

  if coalesce(p_value_minor, 0) > 0 then
    v_lines := jsonb_build_array(
      jsonb_build_object('account_code', '2010', 'debit_minor', p_value_minor, 'credit_minor', 0, 'member_id', p_from_member, 'memo', 'Slot transfer out'),
      jsonb_build_object('account_code', '2010', 'debit_minor', 0, 'credit_minor', p_value_minor, 'member_id', p_to_member, 'memo', 'Slot transfer in')
    );

    perform private.post_entry(
      p_organization, current_date, 'Slot transfer', 'slot_transfer', null,
      'slot_transfer:' || gen_random_uuid()::text, v_uid, v_lines
    );
  end if;

  update public.organization_members
  set slots = slots - p_slots, updated_at = now()
  where organization_id = p_organization and id = p_from_member;

  update public.organization_members
  set slots = slots + p_slots, updated_at = now()
  where organization_id = p_organization and id = p_to_member;

  insert into public.slot_transfers (organization_id, from_member_id, to_member_id, slots, value_minor, approved_by)
  values (p_organization, p_from_member, p_to_member, p_slots, coalesce(p_value_minor, 0), v_uid)
  returning id into v_transfer;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'slot.transferred', 'slot_transfer', v_transfer::text,
          jsonb_build_object('from_member_id', p_from_member, 'to_member_id', p_to_member, 'slots', p_slots, 'value_minor', coalesce(p_value_minor, 0)));

  return v_transfer;
end;
$$;

create or replace function public.recover_bad_debt(
  p_organization uuid,
  p_loan uuid,
  p_amount_minor bigint,
  p_collector text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_recovery uuid;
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

  if not exists (
    select 1 from public.org_loans
    where id = p_loan and organization_id = p_organization and status in ('defaulted', 'written_off')
  ) then
    raise exception 'written-off loan not found' using errcode = '22023';
  end if;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', '1040', 'debit_minor', p_amount_minor, 'credit_minor', 0, 'memo', 'Recovery collected by follow-up committee'),
    jsonb_build_object('account_code', '6010', 'debit_minor', 0, 'credit_minor', p_amount_minor, 'memo', 'Bad debt recovered')
  );

  perform private.post_entry(
    p_organization, current_date, 'Bad debt recovered', 'loan', p_loan,
    'recovery:' || p_loan::text || ':' || gen_random_uuid()::text, v_uid, v_lines
  );

  insert into public.loan_recoveries (organization_id, loan_id, amount_minor, collector_name)
  values (p_organization, p_loan, p_amount_minor, nullif(btrim(coalesce(p_collector, '')), ''))
  returning id into v_recovery;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'loan.recovered', 'loan_recovery', v_recovery::text,
          jsonb_build_object('loan_id', p_loan, 'amount_minor', p_amount_minor, 'collector', p_collector));

  return v_recovery;
end;
$$;

create or replace function public.remit_recovery(
  p_organization uuid,
  p_amount_minor bigint,
  p_channel text default 'cash'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_account text;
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

  v_account := case p_channel when 'cash' then '1020' else '1010' end;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', v_account, 'debit_minor', p_amount_minor, 'credit_minor', 0, 'memo', 'Recovery remitted to main'),
    jsonb_build_object('account_code', '1040', 'debit_minor', 0, 'credit_minor', p_amount_minor, 'memo', 'Recovery in transit cleared')
  );

  perform private.post_entry(
    p_organization, current_date, 'Recovery remitted', 'recovery', null,
    'remit:' || gen_random_uuid()::text, v_uid, v_lines
  );

  update public.loan_recoveries
  set remitted_at = now()
  where organization_id = p_organization and remitted_at is null;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'recovery.remitted', 'organization', p_organization::text,
          jsonb_build_object('amount_minor', p_amount_minor, 'channel', p_channel));
end;
$$;

revoke all on function public.transfer_slot(uuid, uuid, uuid, integer, bigint) from public;
revoke all on function public.recover_bad_debt(uuid, uuid, bigint, text) from public;
revoke all on function public.remit_recovery(uuid, bigint, text) from public;

grant execute on function public.transfer_slot(uuid, uuid, uuid, integer, bigint) to authenticated;
grant execute on function public.recover_bad_debt(uuid, uuid, bigint, text) to authenticated;
grant execute on function public.remit_recovery(uuid, bigint, text) to authenticated;

grant execute on function public.transfer_slot(uuid, uuid, uuid, integer, bigint) to service_role;
grant execute on function public.recover_bad_debt(uuid, uuid, bigint, text) to service_role;
grant execute on function public.remit_recovery(uuid, bigint, text) to service_role;
