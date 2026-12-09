-- Dabu v2 — RAF subkind label on once-off events
--
-- Adds an optional free-text subkind (e.g. "RAF accident") so the copy can
-- differ without new logic. `kind` stays funeral | emergency.
--
-- Apply after 20261209110000_v2_shell_reads.sql.

alter table public.funeral_events
  add column if not exists subkind text;

drop function if exists public.open_funeral_event(uuid, text, text, bigint, timestamptz, text, text, text, text);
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
    nullif(btrim(coalesce(p_title, '')), p_deceased_name),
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

revoke all on function public.open_funeral_event(uuid, text, text, bigint, timestamptz, text, text, text, text, text) from public;
grant execute on function public.open_funeral_event(uuid, text, text, bigint, timestamptz, text, text, text, text, text) to authenticated;
grant execute on function public.open_funeral_event(uuid, text, text, bigint, timestamptz, text, text, text, text, text) to service_role;
