-- Dabu v2 — officer summary fix + funeral title fix
--
-- 1. officer_overview: `catch_up_freeze` is an OUT parameter, so the unqualified
--    reference collided with the column of the same name. Qualify it.
-- 2. open_funeral_event: a title identical to the deceased name previously hit
--    NOT NULL (nullif against p_deceased_name). Default to the deceased name
--    only when the title is empty.
--
-- Apply after 20261209120000_v2_raf_subkind.sql.

create or replace function public.officer_overview(p_organization uuid)
returns table (verify_queue integer, collected_this_cycle_minor bigint, arrears_total_minor bigint, open_events integer, catch_up_freeze boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_queue integer;
  v_collected bigint;
  v_arrears bigint;
  v_events integer;
  v_freeze boolean;
begin
  if not private.is_committee(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select count(*) into v_queue
  from public.org_payments p where p.organization_id = p_organization and p.status = 'submitted';

  select coalesce(sum(pa.amount_minor), 0) into v_collected
  from public.payment_allocations pa
  join public.obligations o on o.id = pa.obligation_id
  join public.cycles c on c.id = o.cycle_id
  where pa.organization_id = p_organization
    and c.sequence = (select max(c2.sequence) from public.cycles c2 where c2.organization_id = p_organization);

  select coalesce(sum(o.amount_due_minor - coalesce(pa.paid, 0)), 0) into v_arrears
  from public.obligations o
  left join lateral (
    select coalesce(sum(a.amount_minor), 0)::bigint as paid
    from public.payment_allocations a where a.obligation_id = o.id
  ) pa on true
  where o.organization_id = p_organization and o.status = 'open' and o.due_on < current_date;

  select count(*) into v_events
  from public.funeral_events fe where fe.organization_id = p_organization and fe.status = 'collecting';

  select coalesce(o.catch_up_freeze, false) into v_freeze
  from public.organizations o where o.id = p_organization;

  verify_queue := v_queue;
  collected_this_cycle_minor := v_collected;
  arrears_total_minor := v_arrears;
  open_events := v_events;
  catch_up_freeze := v_freeze;
  return next;
end;
$$;

create or replace function public.open_funeral_event(
  p_organization uuid,
  p_title text,
  p_deceased_name text,
  p_target_minor bigint,
  p_deadline timestamptz default null,
  p_family_contact_name text default null,
  p_family_contact_phone text default null,
  p_notice_text text default null,
  p_kind text default 'funeral',
  p_subkind text default null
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
    target_per_member_minor, deadline_at, notice_text, kind, subkind, created_by
  )
  values (
    p_organization,
    coalesce(nullif(btrim(coalesce(p_title, '')), ''), btrim(p_deceased_name)),
    btrim(p_deceased_name),
    nullif(btrim(coalesce(p_family_contact_name, '')), ''),
    nullif(btrim(coalesce(p_family_contact_phone, '')), ''),
    p_target_minor, p_deadline, nullif(btrim(coalesce(p_notice_text, '')), ''),
    p_kind, nullif(btrim(coalesce(p_subkind, '')), ''), v_uid
  )
  returning id into v_event;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'event.opened', 'funeral_event', v_event::text,
          jsonb_build_object('deceased', p_deceased_name, 'target_minor', p_target_minor, 'kind', p_kind, 'subkind', p_subkind));

  return v_event;
end;
$$;
