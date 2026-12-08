-- Dabu v2 — emergency events and the optional joining fee
--
-- 1. funeral_events gains a kind (funeral | emergency); the same collection and
--    handover flow runs for both. Emergency rules live in the event notice text
--    and the group's constitution.
-- 2. Joining fee becomes optional: group_rules toggle + amount, a per-member
--    due, set on add_member, and a record_joining_fee RPC to capture payment.
--
-- Apply after 20261209000000_v2_backdating.sql.

alter table public.funeral_events
  add column if not exists kind text not null default 'funeral'
    check (kind in ('funeral', 'emergency'));

-- open_funeral_event gains a kind parameter.
drop function if exists public.open_funeral_event(uuid, text, text, bigint, timestamptz, text, text, text);
create or replace function public.open_funeral_event(
  p_organization uuid,
  p_title text,
  p_deceased_name text,
  p_target_minor bigint,
  p_deadline timestamptz default null,
  p_family_contact_name text default null,
  p_family_contact_phone text default null,
  p_notice_text text default null,
  p_kind text default 'funeral'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_event uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_kind not in ('funeral', 'emergency') then
    raise exception 'invalid event kind' using errcode = '22023';
  end if;

  if p_target_minor is null or p_target_minor <= 0 then
    raise exception 'target must be positive' using errcode = '22023';
  end if;

  if btrim(coalesce(p_deceased_name, '')) = '' then
    raise exception 'deceased name is required' using errcode = '22023';
  end if;

  insert into public.funeral_events (
    organization_id, title, deceased_name, family_contact_name, family_contact_phone,
    target_per_member_minor, deadline_at, notice_text, kind, created_by
  )
  values (
    p_organization,
    nullif(btrim(coalesce(p_title, '')), p_deceased_name),
    btrim(p_deceased_name),
    nullif(btrim(coalesce(p_family_contact_name, '')), ''),
    nullif(btrim(coalesce(p_family_contact_phone, '')), ''),
    p_target_minor, p_deadline, nullif(btrim(coalesce(p_notice_text, '')), ''), p_kind, v_uid
  )
  returning id into v_event;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'event.opened', 'funeral_event', v_event::text, jsonb_build_object('deceased', p_deceased_name, 'target_minor', p_target_minor, 'kind', p_kind));

  return v_event;
end;
$$;

-- Joining fee: group_rules toggle + amount.
alter table public.group_rules
  add column if not exists joining_fee_enabled boolean not null default false;
alter table public.group_rules
  add column if not exists joining_fee_minor bigint not null default 0 check (joining_fee_minor >= 0);

-- Per-member joining fee due.
alter table public.organization_members
  add column if not exists joining_fee_due_minor bigint not null default 0 check (joining_fee_due_minor >= 0);

drop function if exists public.get_group_rules(uuid);
create or replace function public.get_group_rules(p_organization uuid)
returns table (
  cycle_frequency text,
  amount_per_member_minor bigint,
  due_day integer,
  grace_days integer,
  late_penalty_minor bigint,
  benefit_minor bigint,
  beneficiary_required boolean,
  max_loan_pct_bps integer,
  max_loan_term_days integer,
  loan_interest_model text,
  loan_late_penalty_minor bigint,
  funeral_benefit_minor bigint,
  funeral_waiting_period_days integer,
  joining_fee_enabled boolean,
  joining_fee_minor bigint
)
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
  select r.cycle_frequency, r.amount_per_member_minor, r.due_day, r.grace_days,
         r.late_penalty_minor, r.benefit_minor, r.beneficiary_required,
         r.max_loan_pct_bps, r.max_loan_term_days,
         r.loan_interest_model, r.loan_late_penalty_minor,
         r.funeral_benefit_minor, r.funeral_waiting_period_days,
         r.joining_fee_enabled, r.joining_fee_minor
  from public.group_rules r
  where r.organization_id = p_organization;
end;
$$;

drop function if exists public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean, integer, integer, text, bigint, bigint, integer);
create or replace function public.set_group_rules(
  p_organization uuid,
  p_cycle_frequency text,
  p_amount_per_member_minor bigint,
  p_due_day integer,
  p_grace_days integer,
  p_late_penalty_minor bigint,
  p_benefit_minor bigint,
  p_beneficiary_required boolean,
  p_max_loan_pct_bps integer default null,
  p_max_loan_term_days integer default null,
  p_loan_interest_model text default 'flat_simple',
  p_loan_late_penalty_minor bigint default 0,
  p_funeral_benefit_minor bigint default 0,
  p_funeral_waiting_period_days integer default 90,
  p_joining_fee_enabled boolean default false,
  p_joining_fee_minor bigint default 0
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

  if not private.has_org_role(p_organization, array['owner', 'chairperson']::public.org_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_loan_interest_model not in ('flat_simple', 'monthly_accruing') then
    raise exception 'invalid interest model' using errcode = '22023';
  end if;

  insert into public.group_rules (
    organization_id, cycle_frequency, amount_per_member_minor, due_day, grace_days,
    late_penalty_minor, benefit_minor, beneficiary_required, max_loan_pct_bps, max_loan_term_days,
    loan_interest_model, loan_late_penalty_minor, funeral_benefit_minor, funeral_waiting_period_days,
    joining_fee_enabled, joining_fee_minor, updated_by
  )
  values (
    p_organization,
    coalesce(p_cycle_frequency, 'monthly'),
    coalesce(p_amount_per_member_minor, 0),
    p_due_day,
    coalesce(p_grace_days, 0),
    coalesce(p_late_penalty_minor, 0),
    coalesce(p_benefit_minor, 0),
    coalesce(p_beneficiary_required, true),
    p_max_loan_pct_bps,
    p_max_loan_term_days,
    p_loan_interest_model,
    coalesce(p_loan_late_penalty_minor, 0),
    coalesce(p_funeral_benefit_minor, 0),
    coalesce(p_funeral_waiting_period_days, 90),
    coalesce(p_joining_fee_enabled, false),
    coalesce(p_joining_fee_minor, 0),
    v_uid
  )
  on conflict (organization_id) do update set
    cycle_frequency = excluded.cycle_frequency,
    amount_per_member_minor = excluded.amount_per_member_minor,
    due_day = excluded.due_day,
    grace_days = excluded.grace_days,
    late_penalty_minor = excluded.late_penalty_minor,
    benefit_minor = excluded.benefit_minor,
    beneficiary_required = excluded.beneficiary_required,
    max_loan_pct_bps = excluded.max_loan_pct_bps,
    max_loan_term_days = excluded.max_loan_term_days,
    loan_interest_model = excluded.loan_interest_model,
    loan_late_penalty_minor = excluded.loan_late_penalty_minor,
    funeral_benefit_minor = excluded.funeral_benefit_minor,
    funeral_waiting_period_days = excluded.funeral_waiting_period_days,
    joining_fee_enabled = excluded.joining_fee_enabled,
    joining_fee_minor = excluded.joining_fee_minor,
    updated_at = now(),
    updated_by = excluded.updated_by;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id)
  values (p_organization, v_uid, 'group.rules_updated', 'group_rules', p_organization::text);
end;
$$;

-- add_member: optional join date and joining-fee due.
drop function if exists public.add_member(uuid, text, text);
create or replace function public.add_member(
  p_organization uuid,
  p_name text,
  p_phone text default null,
  p_joined_on date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_phone text := nullif(btrim(coalesce(p_phone, '')), '');
  v_member uuid;
  v_fee_enabled boolean;
  v_fee_minor bigint;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_member_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'member name must be 2 to 120 characters' using errcode = '22023';
  end if;

  if v_phone is not null and exists (
    select 1 from public.organization_members
    where organization_id = p_organization and phone = v_phone
  ) then
    raise exception 'a member with this phone number already exists' using errcode = '22023';
  end if;

  select r.joining_fee_enabled, r.joining_fee_minor into v_fee_enabled, v_fee_minor
  from public.group_rules r where r.organization_id = p_organization;

  insert into public.organization_members (
    organization_id, user_id, display_name, phone, role, status, joined_at, joining_fee_due_minor, created_by
  )
  values (
    p_organization, null, v_name, v_phone, 'member', 'active',
    coalesce(p_joined_on, current_date)::timestamptz,
    case when coalesce(v_fee_enabled, false) then coalesce(v_fee_minor, 0) else 0 end,
    v_uid
  )
  returning id into v_member;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    p_organization, v_uid, 'member.added', 'organization_member', v_member::text,
    jsonb_build_object('name', v_name, 'phone', v_phone, 'joined_on', p_joined_on)
  );

  return v_member;
end;
$$;

-- record_joining_fee: capture a member's joining-fee payment.
create or replace function public.record_joining_fee(
  p_organization uuid,
  p_member uuid,
  p_channel text default 'cash'
)
returns table (receipt_no text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_due bigint;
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

  select m.joining_fee_due_minor into v_due
  from public.organization_members m
  where m.organization_id = p_organization and m.id = p_member;

  if v_due is null then
    raise exception 'member not found' using errcode = '22023';
  end if;

  if v_due <= 0 then
    raise exception 'no joining fee due' using errcode = '22023';
  end if;

  v_account := case p_channel when 'cash' then '1020' else '1010' end;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', v_account, 'debit_minor', v_due, 'credit_minor', 0, 'member_id', p_member, 'memo', 'Joining fee'),
    jsonb_build_object('account_code', '4030', 'debit_minor', 0, 'credit_minor', v_due, 'member_id', p_member, 'memo', 'Joining fee')
  );

  perform private.post_entry(
    p_organization, current_date, 'Joining fee', 'organization_member', p_member,
    'joining_fee:' || p_member::text, v_uid, v_lines
  );

  update public.organization_members
  set joining_fee_due_minor = 0, updated_at = now()
  where organization_id = p_organization and id = p_member;

  v_receipt := 'R-' || lpad(private.next_sequence(p_organization, 'receipt')::text, 5, '0');

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'member.joining_fee_paid', 'organization_member', p_member::text, jsonb_build_object('receipt_no', v_receipt));

  return query select v_receipt;
end;
$$;

revoke all on function public.open_funeral_event(uuid, text, text, bigint, timestamptz, text, text, text, text) from public;
revoke all on function public.get_group_rules(uuid) from public;
revoke all on function public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean, integer, integer, text, bigint, bigint, integer, boolean, bigint) from public;
revoke all on function public.add_member(uuid, text, text, date) from public;
revoke all on function public.record_joining_fee(uuid, uuid, text) from public;

grant execute on function public.open_funeral_event(uuid, text, text, bigint, timestamptz, text, text, text, text) to authenticated;
grant execute on function public.get_group_rules(uuid) to authenticated;
grant execute on function public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean, integer, integer, text, bigint, bigint, integer, boolean, bigint) to authenticated;
grant execute on function public.add_member(uuid, text, text, date) to authenticated;
grant execute on function public.record_joining_fee(uuid, uuid, text) to authenticated;

grant execute on function public.open_funeral_event(uuid, text, text, bigint, timestamptz, text, text, text, text) to service_role;
grant execute on function public.get_group_rules(uuid) to service_role;
grant execute on function public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean, integer, integer, text, bigint, bigint, integer, boolean, bigint) to service_role;
grant execute on function public.add_member(uuid, text, text, date) to service_role;
grant execute on function public.record_joining_fee(uuid, uuid, text) to service_role;
