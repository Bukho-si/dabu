-- Dabu v2 — event-aware register (once-off groups)
--
-- A permanent per-member register for a once-off event (funeral / emergency /
-- RAF): each member with their total contributed amount and last payment date.
-- Works for open and closed events; privacy follows register_privacy.
--
-- Apply after 20261209130000_v2_officer_fix.sql.

create or replace function public.event_register(p_organization uuid, p_event uuid)
returns table (
  member_id uuid,
  display_name text,
  phone text,
  line_id uuid,
  line_name text,
  amount_minor bigint,
  last_paid_at date
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_self uuid := private.my_membership_id(p_organization);
  v_committee boolean := private.is_committee(p_organization);
  v_privacy text;
begin
  if not private.is_org_member(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.funeral_events where id = p_event and organization_id = p_organization
  ) then
    raise exception 'event not found' using errcode = '22023';
  end if;

  select register_privacy into v_privacy from public.organizations where id = p_organization;

  return query
  select m.id, m.display_name, m.phone, m.line_id, ln.name,
         coalesce(sum(fc.amount_minor), 0)::bigint,
         max(fc.created_at)::date
  from public.organization_members m
  left join public.lines ln on ln.id = m.line_id and ln.organization_id = m.organization_id
  left join public.funeral_contributions fc
    on fc.member_id = m.id and fc.event_id = p_event and fc.organization_id = p_organization
  where m.organization_id = p_organization
    and m.status in ('active', 'suspended')
    and (v_committee or v_privacy = 'full_transparency' or m.id = v_self)
  group by m.id, m.display_name, m.phone, m.line_id, ln.name
  order by ln.name nulls last, m.display_name;
end;
$$;

revoke all on function public.event_register(uuid, uuid) from public;
grant execute on function public.event_register(uuid, uuid) to authenticated;
grant execute on function public.event_register(uuid, uuid) to service_role;
