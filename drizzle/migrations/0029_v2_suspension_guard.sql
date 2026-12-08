-- Dabu v2 — platform suspension guard (locks writes, never reads)
--
-- Suspending a society stops money and membership-officer writes at the
-- database level by requiring the organisation to be active inside the two
-- write gates. Reads (is_org_member / is_committee) are untouched, so members
-- can still view their statements and history while suspended.
--
-- Apply after 20261209030000_v2_join_backfill.sql.

create or replace function private.is_org_active(_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organizations o
    where o.id = _org and o.status = 'active'
  );
$$;

create or replace function private.is_money_officer(_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_org_active(_org)
     and private.has_org_role(_org, array['treasurer', 'vice_treasurer']::public.org_role[]);
$$;

create or replace function private.is_member_officer(_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_org_active(_org)
     and private.has_org_role(_org, array['owner', 'chairperson', 'vice_chairperson', 'secretary', 'vice_secretary']::public.org_role[]);
$$;

revoke all on function private.is_org_active(uuid) from public;
revoke all on function private.is_money_officer(uuid) from public;
revoke all on function private.is_member_officer(uuid) from public;

grant execute on function private.is_org_active(uuid) to authenticated;
grant execute on function private.is_money_officer(uuid) to authenticated;
grant execute on function private.is_member_officer(uuid) to authenticated;

grant execute on function private.is_org_active(uuid) to service_role;
grant execute on function private.is_money_officer(uuid) to service_role;
grant execute on function private.is_member_officer(uuid) to service_role;
