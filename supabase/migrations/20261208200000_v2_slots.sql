-- Dabu v2 — membership slots (shares)
--
-- Each member holds a number of slots (shares), starting at 1. What they owe
-- per cycle and what a round pays out scale with that number. Only a money
-- officer changes slots, and every change is logged.
--
-- Apply after 20261208190000_v2_reports.sql.

alter table public.organization_members
  add column if not exists slots integer not null default 1 check (slots >= 1);

create or replace function public.set_member_slots(
  p_organization uuid,
  p_member uuid,
  p_slots integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_old integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_slots is null or p_slots < 1 then
    raise exception 'slots must be at least 1' using errcode = '22023';
  end if;

  select m.slots into v_old
  from public.organization_members m
  where m.organization_id = p_organization and m.id = p_member;

  if v_old is null then
    raise exception 'member not found' using errcode = '22023';
  end if;

  update public.organization_members
  set slots = p_slots, updated_at = now()
  where organization_id = p_organization and id = p_member;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'member.slots_changed', 'organization_member', p_member::text,
          jsonb_build_object('from', v_old, 'to', p_slots));
end;
$$;

-- Recreate open_cycle so obligations scale by slots.
create or replace function public.open_cycle(
  p_organization uuid,
  p_starts_on date,
  p_due_on date,
  p_amount_minor bigint,
  p_ends_on date default null,
  p_sequence integer default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cycle uuid;
  v_sequence integer;
  v_members integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_sequence is null then
    select coalesce(max(c.sequence), 0) + 1
      into v_sequence
    from public.cycles c
    where c.organization_id = p_organization;
  else
    v_sequence := p_sequence;
  end if;

  if v_sequence is null or v_sequence < 1 then
    raise exception 'cycle sequence must be positive' using errcode = '22023';
  end if;

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'amount must be positive' using errcode = '22023';
  end if;

  if p_starts_on is null or p_due_on is null or p_due_on < p_starts_on then
    raise exception 'due date must be on or after the start date' using errcode = '22023';
  end if;

  insert into public.cycles (
    organization_id, sequence, starts_on, ends_on, due_on, amount_minor, created_by
  )
  values (p_organization, v_sequence, p_starts_on, p_ends_on, p_due_on, p_amount_minor, v_uid)
  returning id into v_cycle;

  insert into public.obligations (
    organization_id, member_id, cycle_id, amount_due_minor, due_on
  )
  select p_organization, m.id, v_cycle, p_amount_minor * m.slots, p_due_on
  from public.organization_members m
  where m.organization_id = p_organization
    and m.status = 'active';

  get diagnostics v_members = row_count;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    p_organization, v_uid, 'cycle.opened', 'cycle', v_cycle::text,
    jsonb_build_object('sequence', v_sequence, 'amount_minor', p_amount_minor, 'members', v_members)
  );

  return v_cycle;
end;
$$;

revoke all on function public.set_member_slots(uuid, uuid, integer) from public;
grant execute on function public.set_member_slots(uuid, uuid, integer) to authenticated;
grant execute on function public.set_member_slots(uuid, uuid, integer) to service_role;
