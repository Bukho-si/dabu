-- Dabu v2 — once-off village funeral events (P4a)
--
-- A funeral is a campaign inside a tenant. Each line contributes separately;
-- the fund is shared and handed over once. This adds:
--   - account 2050 "Funeral events held" (restricted liability)
--   - funeral_events and funeral_contributions
--   - a journal event dimension (journal_lines.event_id)
--   - RPCs incl. an anon-safe public summary
--
-- Apply after 20261208092000_v2_governance.sql.

-- ---------------------------------------------------------------------------
-- Chart of accounts: add the funeral fund.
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
    (_org, '2050', 'Funeral events held', 'liability', v_currency, true),
    (_org, '4010', 'Interest income', 'income', v_currency, true),
    (_org, '4020', 'Penalties', 'income', v_currency, true),
    (_org, '4030', 'Joining fees', 'income', v_currency, true),
    (_org, '5010', 'Bank charges', 'expense', v_currency, true)
  on conflict (organization_id, code) do nothing;
end;
$$;

-- Backfill the new account for existing organisations.
insert into public.accounts (organization_id, code, name, type, currency, is_system)
select o.id, '2050', 'Funeral events held', 'liability', o.currency, true
from public.organizations o
on conflict (organization_id, code) do nothing;

-- ---------------------------------------------------------------------------
-- Journal event dimension.
-- ---------------------------------------------------------------------------

alter table public.journal_lines
  add column if not exists event_id uuid;

-- ---------------------------------------------------------------------------
-- Tables.
-- ---------------------------------------------------------------------------

create table if not exists public.funeral_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  deceased_name text not null,
  family_contact_name text,
  family_contact_phone text,
  target_per_member_minor bigint not null check (target_per_member_minor > 0),
  status text not null default 'collecting' check (status in ('collecting', 'disbursed', 'closed')),
  public_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  notice_text text,
  deadline_at timestamptz,
  disbursed_at timestamptz,
  disbursed_to_name text,
  disbursed_amount_minor bigint not null default 0 check (disbursed_amount_minor >= 0),
  disbursement_reference text,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id)
);

create table if not exists public.funeral_contributions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  event_id uuid not null,
  member_id uuid not null,
  amount_minor bigint not null check (amount_minor > 0),
  channel text not null check (channel in ('cash', 'bank', 'mobile_money')),
  paid_by_name text,
  reference text,
  receipt_no text,
  recorded_by uuid not null,
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, event_id) references public.funeral_events (organization_id, id) on delete cascade,
  foreign key (organization_id, member_id) references public.organization_members (organization_id, id)
);

alter table public.journal_lines
  add constraint journal_lines_event_fk
  foreign key (organization_id, event_id) references public.funeral_events (organization_id, id);

create index if not exists funeral_contributions_event_idx
  on public.funeral_contributions (organization_id, event_id, member_id);

-- ---------------------------------------------------------------------------
-- RLS.
-- ---------------------------------------------------------------------------

alter table public.funeral_events enable row level security;
alter table public.funeral_contributions enable row level security;

drop policy if exists v2_funeral_events_select on public.funeral_events;
create policy v2_funeral_events_select on public.funeral_events
  for select to authenticated
  using (private.is_org_member(organization_id));

drop policy if exists v2_funeral_contributions_select on public.funeral_contributions;
create policy v2_funeral_contributions_select on public.funeral_contributions
  for select to authenticated
  using (
    member_id = private.my_membership_id(organization_id)
    or private.is_committee(organization_id)
  );

revoke all on public.funeral_events, public.funeral_contributions from anon, authenticated;
grant select on public.funeral_events to authenticated;
grant select on public.funeral_contributions to authenticated;
grant all on public.funeral_events, public.funeral_contributions to service_role;

-- ---------------------------------------------------------------------------
-- Recreate post_entry to carry the event dimension.
-- ---------------------------------------------------------------------------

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
    member_id, payment_id, obligation_id, event_id, memo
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
    nullif(l ->> 'event_id', '')::uuid,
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

grant execute on function private.post_entry(uuid, date, text, text, uuid, text, uuid, jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- RPCs (money officers only for writes).
-- ---------------------------------------------------------------------------

create or replace function public.open_funeral_event(
  p_organization uuid,
  p_title text,
  p_deceased_name text,
  p_target_minor bigint,
  p_deadline timestamptz default null,
  p_family_contact_name text default null,
  p_family_contact_phone text default null,
  p_notice_text text default null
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

  if p_target_minor is null or p_target_minor <= 0 then
    raise exception 'target must be positive' using errcode = '22023';
  end if;

  if btrim(coalesce(p_deceased_name, '')) = '' then
    raise exception 'deceased name is required' using errcode = '22023';
  end if;

  insert into public.funeral_events (
    organization_id, title, deceased_name, family_contact_name, family_contact_phone,
    target_per_member_minor, deadline_at, notice_text, created_by
  )
  values (
    p_organization,
    nullif(btrim(coalesce(p_title, '')), p_deceased_name),
    btrim(p_deceased_name),
    nullif(btrim(coalesce(p_family_contact_name, '')), ''),
    nullif(btrim(coalesce(p_family_contact_phone, '')), ''),
    p_target_minor, p_deadline, nullif(btrim(coalesce(p_notice_text, '')), ''), v_uid
  )
  returning id into v_event;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'funeral.opened', 'funeral_event', v_event::text, jsonb_build_object('deceased', p_deceased_name, 'target_minor', p_target_minor));

  return v_event;
end;
$$;

create or replace function public.record_funeral_contribution(
  p_organization uuid,
  p_event uuid,
  p_member uuid,
  p_amount_minor bigint,
  p_channel text default 'cash',
  p_paid_by text default null,
  p_reference text default null
)
returns table (receipt_no text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_event public.funeral_events;
  v_contrib uuid;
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

  if p_channel not in ('cash', 'bank', 'mobile_money') then
    raise exception 'invalid channel' using errcode = '22023';
  end if;

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'amount must be positive' using errcode = '22023';
  end if;

  select * into v_event
  from public.funeral_events
  where id = p_event and organization_id = p_organization
  for update;

  if v_event.id is null then
    raise exception 'event not found' using errcode = '22023';
  end if;

  if v_event.status <> 'collecting' then
    raise exception 'event is not collecting' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.organization_members
    where organization_id = p_organization and id = p_member and status = 'active'
  ) then
    raise exception 'member not found' using errcode = '22023';
  end if;

  insert into public.funeral_contributions (
    organization_id, event_id, member_id, amount_minor, channel, paid_by_name, reference, recorded_by
  )
  values (
    p_organization, p_event, p_member, p_amount_minor, p_channel,
    nullif(btrim(coalesce(p_paid_by, '')), ''),
    nullif(btrim(coalesce(p_reference, '')), ''), v_uid
  )
  returning id into v_contrib;

  v_account := case p_channel when 'cash' then '1020' else '1010' end;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', v_account, 'debit_minor', p_amount_minor, 'credit_minor', 0, 'member_id', p_member, 'event_id', p_event, 'memo', 'Funeral contribution'),
    jsonb_build_object('account_code', '2050', 'debit_minor', 0, 'credit_minor', p_amount_minor, 'member_id', p_member, 'event_id', p_event, 'memo', 'Funeral event held')
  );

  v_entry := private.post_entry(
    p_organization, current_date, 'Funeral contribution', 'funeral_event', p_event,
    'funeral_contribution:' || v_contrib::text, v_uid, v_lines
  );

  v_receipt := 'R-' || lpad(private.next_sequence(p_organization, 'receipt')::text, 5, '0');

  update public.funeral_contributions
  set receipt_no = v_receipt
  where id = v_contrib;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    p_organization, v_uid, 'funeral.contribution_recorded', 'funeral_contribution', v_contrib::text,
    jsonb_build_object('event_id', p_event, 'member_id', p_member, 'amount_minor', p_amount_minor, 'paid_by', p_paid_by, 'receipt_no', v_receipt)
  );

  return query select v_receipt;
end;
$$;

create or replace function public.disburse_funeral_funds(
  p_organization uuid,
  p_event uuid,
  p_recipient_name text,
  p_amount_minor bigint,
  p_reference text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_event public.funeral_events;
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

  select * into v_event
  from public.funeral_events
  where id = p_event and organization_id = p_organization
  for update;

  if v_event.id is null then
    raise exception 'event not found' using errcode = '22023';
  end if;

  if v_event.status <> 'collecting' then
    raise exception 'event is not collecting' using errcode = '22023';
  end if;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', '2050', 'debit_minor', p_amount_minor, 'credit_minor', 0, 'event_id', p_event, 'memo', 'Funeral handover'),
    jsonb_build_object('account_code', '1020', 'debit_minor', 0, 'credit_minor', p_amount_minor, 'event_id', p_event, 'memo', 'Funeral handover')
  );

  perform private.post_entry(
    p_organization, current_date, 'Funeral handover', 'funeral_event', p_event,
    'funeral_disbursement:' || gen_random_uuid()::text, v_uid, v_lines
  );

  update public.funeral_events
  set status = 'disbursed',
      disbursed_at = now(),
      disbursed_to_name = btrim(p_recipient_name),
      disbursed_amount_minor = disbursed_amount_minor + p_amount_minor,
      disbursement_reference = nullif(btrim(coalesce(p_reference, '')), ''),
      updated_at = now()
  where id = p_event;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'funeral.disbursed', 'funeral_event', p_event::text, jsonb_build_object('recipient', p_recipient_name, 'amount_minor', p_amount_minor));
end;
$$;

create or replace function public.close_funeral_event(
  p_organization uuid,
  p_event uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_event public.funeral_events;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select * into v_event from public.funeral_events where id = p_event and organization_id = p_organization for update;
  if v_event.id is null then
    raise exception 'event not found' using errcode = '22023';
  end if;

  if v_event.status <> 'disbursed' then
    raise exception 'only a disbursed event can be closed' using errcode = '22023';
  end if;

  update public.funeral_events set status = 'closed', updated_at = now() where id = p_event;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id)
  values (p_organization, v_uid, 'funeral.closed', 'funeral_event', p_event::text);
end;
$$;

create or replace function public.funeral_event_summary(
  p_organization uuid,
  p_event uuid
)
returns table (total_members bigint, paid_members bigint, total_collected_minor bigint, total_disbursed_minor bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_target bigint;
  v_disbursed bigint;
begin
  if not private.is_committee(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select target_per_member_minor, disbursed_amount_minor into v_target, v_disbursed
  from public.funeral_events where id = p_event and organization_id = p_organization;

  if v_target is null then
    raise exception 'event not found' using errcode = '22023';
  end if;

  return query
  with contrib as (
    select c.member_id, sum(c.amount_minor) as amt
    from public.funeral_contributions c
    where c.organization_id = p_organization and c.event_id = p_event
    group by c.member_id
  ),
  active as (
    select m.id from public.organization_members m
    where m.organization_id = p_organization and m.status = 'active'
  )
  select
    (select count(*) from active),
    (select count(*) from active a left join contrib c on c.member_id = a.id where coalesce(c.amt, 0) >= v_target),
    (select coalesce(sum(c.amt), 0)::bigint from contrib c),
    v_disbursed;
end;
$$;

create or replace function public.funeral_event_lines(
  p_organization uuid,
  p_event uuid
)
returns table (line_id uuid, line_name text, member_count bigint, paid_count bigint, collected_minor bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_target bigint;
begin
  if not private.is_committee(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select target_per_member_minor into v_target
  from public.funeral_events where id = p_event and organization_id = p_organization;

  if v_target is null then
    raise exception 'event not found' using errcode = '22023';
  end if;

  return query
  with contrib as (
    select c.member_id, sum(c.amount_minor) as amt
    from public.funeral_contributions c
    where c.organization_id = p_organization and c.event_id = p_event
    group by c.member_id
  ),
  active as (
    select m.id, m.line_id, coalesce(l.name, 'Unassigned') as line_name
    from public.organization_members m
    left join public.lines l on l.id = m.line_id
    where m.organization_id = p_organization and m.status = 'active'
  )
  select
    a.line_id,
    a.line_name,
    count(*)::bigint,
    count(*) filter (where coalesce(c.amt, 0) >= v_target)::bigint,
    coalesce(sum(c.amt), 0)::bigint
  from active a
  left join contrib c on c.member_id = a.id
  group by a.line_id, a.line_name
  order by a.line_name;
end;
$$;

-- Public, anon-safe summary. Returns aggregates and deposit details only;
-- never a member list, names, or arrears.
create or replace function public.get_public_funeral_event(p_token text)
returns table (
  society_name text,
  title text,
  deceased_name text,
  family_contact_name text,
  family_contact_phone text,
  target_per_member_minor bigint,
  deadline_at timestamptz,
  status text,
  total_members bigint,
  paid_members bigint,
  total_collected_minor bigint,
  notice_text text,
  deposit_instructions text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_org uuid;
  v_event public.funeral_events;
  v_target bigint;
begin
  select * into v_event from public.funeral_events where public_token = p_token;
  if v_event.id is null then
    raise exception 'event not found' using errcode = '22023';
  end if;

  v_org := v_event.organization_id;
  v_target := v_event.target_per_member_minor;

  return query
  select
    (select name from public.organizations where id = v_org),
    v_event.title,
    v_event.deceased_name,
    v_event.family_contact_name,
    v_event.family_contact_phone,
    v_event.target_per_member_minor,
    v_event.deadline_at,
    v_event.status,
    (select count(*) from public.organization_members m where m.organization_id = v_org and m.status = 'active'),
    (select count(*) from public.organization_members m
       where m.organization_id = v_org and m.status = 'active'
         and coalesce((select sum(c.amount_minor) from public.funeral_contributions c
                       where c.organization_id = v_org and c.event_id = v_event.id and c.member_id = m.id), 0) >= v_target),
    (select coalesce(sum(c.amount_minor), 0)::bigint from public.funeral_contributions c
       where c.organization_id = v_org and c.event_id = v_event.id),
    v_event.notice_text,
    (select string_agg(d.label || ': ' || d.details || coalesce(' — ' || d.instructions, ''), E'\n' order by d.created_at)
       from public.deposit_channels d
      where d.organization_id = v_org and d.active);
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants.
-- ---------------------------------------------------------------------------

revoke all on function public.open_funeral_event(uuid, text, text, bigint, timestamptz, text, text, text) from public;
revoke all on function public.record_funeral_contribution(uuid, uuid, uuid, bigint, text, text, text) from public;
revoke all on function public.disburse_funeral_funds(uuid, uuid, text, bigint, text) from public;
revoke all on function public.close_funeral_event(uuid, uuid) from public;
revoke all on function public.funeral_event_summary(uuid, uuid) from public;
revoke all on function public.funeral_event_lines(uuid, uuid) from public;
revoke all on function public.get_public_funeral_event(text) from public;

grant execute on function public.open_funeral_event(uuid, text, text, bigint, timestamptz, text, text, text) to authenticated;
grant execute on function public.record_funeral_contribution(uuid, uuid, uuid, bigint, text, text, text) to authenticated;
grant execute on function public.disburse_funeral_funds(uuid, uuid, text, bigint, text) to authenticated;
grant execute on function public.close_funeral_event(uuid, uuid) to authenticated;
grant execute on function public.funeral_event_summary(uuid, uuid) to authenticated;
grant execute on function public.funeral_event_lines(uuid, uuid) to authenticated;
grant execute on function public.get_public_funeral_event(text) to anon, authenticated;

grant execute on function public.open_funeral_event(uuid, text, text, bigint, timestamptz, text, text, text) to service_role;
grant execute on function public.record_funeral_contribution(uuid, uuid, uuid, bigint, text, text, text) to service_role;
grant execute on function public.disburse_funeral_funds(uuid, uuid, text, bigint, text) to service_role;
grant execute on function public.close_funeral_event(uuid, uuid) to service_role;
grant execute on function public.funeral_event_summary(uuid, uuid) to service_role;
grant execute on function public.funeral_event_lines(uuid, uuid) to service_role;
grant execute on function public.get_public_funeral_event(text) to service_role;
