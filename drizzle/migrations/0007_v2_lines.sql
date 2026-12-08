-- Dabu v2 — lines (branches/subgroups) (P3a)
--
-- A tenant (village society) can have named lines, e.g. Nkwalini, Sipepa,
-- Mkhethwa. Members belong to a line; reporting runs per line or society-wide.
-- A line is a grouping dimension, NOT a second set of books.
--
-- Apply after 20261208090000_v2_roles.sql.

create table if not exists public.lines (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  unique (organization_id, name),
  unique (organization_id, id)
);

alter table public.organization_members
  add column if not exists line_id uuid references public.lines (id) on delete set null;

create index if not exists org_members_line_idx
  on public.organization_members (organization_id, line_id)
  where line_id is not null;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.lines enable row level security;

drop policy if exists v2_lines_select on public.lines;
create policy v2_lines_select on public.lines
  for select to authenticated
  using (private.is_org_member(organization_id));

revoke all on public.lines from anon, authenticated;
grant select on public.lines to authenticated;
grant all on public.lines to service_role;

-- ---------------------------------------------------------------------------
-- RPCs (committee governance: the membership officers)
-- ---------------------------------------------------------------------------

create or replace function public.create_line(
  p_organization uuid,
  p_name text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_line uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.has_org_role(p_organization, array['owner', 'chairperson', 'vice_chairperson', 'secretary', 'vice_secretary']::public.org_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 60 then
    raise exception 'line name must be 2 to 60 characters' using errcode = '22023';
  end if;

  insert into public.lines (organization_id, name, created_by)
  values (p_organization, v_name, v_uid)
  returning id into v_line;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'line.created', 'line', v_line::text, jsonb_build_object('name', v_name));

  return v_line;
end;
$$;

create or replace function public.assign_line(
  p_organization uuid,
  p_member uuid,
  p_line uuid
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

  if not private.has_org_role(p_organization, array['owner', 'chairperson', 'vice_chairperson', 'secretary', 'vice_secretary']::public.org_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.organization_members
    where organization_id = p_organization and id = p_member and status = 'active'
  ) then
    raise exception 'member not found' using errcode = '22023';
  end if;

  if p_line is not null and not exists (
    select 1 from public.lines
    where organization_id = p_organization and id = p_line
  ) then
    raise exception 'line not found' using errcode = '22023';
  end if;

  update public.organization_members
  set line_id = p_line, updated_at = now()
  where organization_id = p_organization and id = p_member;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'member.line_assigned', 'organization_member', p_member::text, jsonb_build_object('line_id', p_line));
end;
$$;

revoke all on function public.create_line(uuid, text) from public;
revoke all on function public.assign_line(uuid, uuid, uuid) from public;
grant execute on function public.create_line(uuid, text) to authenticated;
grant execute on function public.assign_line(uuid, uuid, uuid) to authenticated;
grant execute on function public.create_line(uuid, text) to service_role;
grant execute on function public.assign_line(uuid, uuid, uuid) to service_role;
