-- Dabu v2 — group onboarding setup (P2/P3/P4 shared)
--
-- One guided first-run for every group type. The client reads the setup state
-- and the lines from here and renders the same onboarding checklist, adapted to
-- the group's template (pool, burial, funeral).
--
-- Apply after 20261208100000_v2_funeral.sql.

create or replace function public.organization_setup(p_organization uuid)
returns table (
  template public.org_template,
  member_count bigint,
  line_count bigint,
  committee_assigned boolean,
  cycle_count bigint,
  event_count bigint,
  register_privacy text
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
  select
    o.template,
    (select count(*) from public.organization_members m where m.organization_id = p_organization and m.status = 'active'),
    (select count(*) from public.lines l where l.organization_id = p_organization),
    exists (
      select 1 from public.organization_members m
      where m.organization_id = p_organization
        and m.status = 'active'
        and m.role in ('chairperson', 'vice_chairperson', 'secretary', 'vice_secretary', 'treasurer', 'vice_treasurer')
    ),
    (select count(*) from public.cycles c where c.organization_id = p_organization),
    (select count(*) from public.funeral_events e where e.organization_id = p_organization),
    o.register_privacy
  from public.organizations o
  where o.id = p_organization;
end;
$$;

create or replace function public.list_lines(p_organization uuid)
returns table (id uuid, name text, member_count bigint)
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
  select l.id, l.name, count(m.id)::bigint
  from public.lines l
  left join public.organization_members m on m.line_id = l.id and m.status = 'active'
  where l.organization_id = p_organization
  group by l.id, l.name
  order by l.name;
end;
$$;

revoke all on function public.organization_setup(uuid) from public;
revoke all on function public.list_lines(uuid) from public;
grant execute on function public.organization_setup(uuid) to authenticated;
grant execute on function public.list_lines(uuid) to authenticated;
grant execute on function public.organization_setup(uuid) to service_role;
grant execute on function public.list_lines(uuid) to service_role;
