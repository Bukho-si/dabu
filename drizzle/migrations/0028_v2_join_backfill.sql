-- Dabu v2 — backfill obligations for a member added mid-cycle
--
-- A member added with a join date on or before an already-open cycle's start
-- must be obligated for that cycle, otherwise they read "not joined yet" and
-- their payment parks as advance credit instead of counting for the week.
--
-- Apply after 20261209020000_v2_realtime.sql.

drop function if exists public.add_member(uuid, text, text, date);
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

  -- Obligate the new member for any open cycles whose start is on or after
  -- their (possibly backdated) join date.
  insert into public.obligations (organization_id, member_id, cycle_id, amount_due_minor, due_on)
  select p_organization, v_member, c.id, c.amount_minor * coalesce(m.slots, 1), c.due_on
  from public.cycles c
  join public.organization_members m on m.id = v_member and m.organization_id = p_organization
  where c.organization_id = p_organization
    and c.status = 'open'
    and m.joined_at::date <= c.starts_on;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    p_organization, v_uid, 'member.added', 'organization_member', v_member::text,
    jsonb_build_object('name', v_name, 'phone', v_phone, 'joined_on', p_joined_on)
  );

  return v_member;
end;
$$;

revoke all on function public.add_member(uuid, text, text, date) from public;
grant execute on function public.add_member(uuid, text, text, date) to authenticated;
grant execute on function public.add_member(uuid, text, text, date) to service_role;
