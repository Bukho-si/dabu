-- RLS isolation tests for the P1 core.
--
-- Run in the Supabase SQL editor on the v2 project (as postgres), or with psql.
-- Everything happens inside one transaction and rolls back, so it is safe to
-- run against a development database. It is NOT safe against production with
-- real users, because it creates two test auth users.
--
-- Expected: the script finishes with "v2 core rls: all checks passed".
-- Any failure raises an exception and rolls back.

begin;

-- Two test users. The auth trigger creates their profiles.
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at
)
values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'rls-a@example.test', '', now(), now(), now()),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'rls-b@example.test', '', now(), now(), now())
on conflict (id) do nothing;

create temp table test_ids (key text primary key, org uuid) on commit drop;
grant select on test_ids to authenticated;

-- User A creates a pool; user B creates a burial society.
select set_config('request.jwt.claims', json_build_object('sub', '11111111-1111-1111-1111-111111111111')::text, true);
insert into test_ids (key, org)
values ('A', public.create_organization('Alpha Pool', 'contribution_pool', 'ZA', 'ZAR', 'Africa/Johannesburg'));

select set_config('request.jwt.claims', json_build_object('sub', '22222222-2222-2222-2222-222222222222')::text, true);
insert into test_ids (key, org)
values ('B', public.create_organization('Beta Burial', 'burial_society', 'ZA', 'ZAR', 'Africa/Johannesburg'));

-- ---------------------------------------------------------------------------
-- As user A
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '11111111-1111-1111-1111-111111111111')::text, true);

do $$
declare
  v_count integer;
  v_org_b uuid := (select org from test_ids where key = 'B');
begin
  select count(*) into v_count from public.organizations;
  if v_count <> 1 then
    raise exception 'A should see exactly 1 organisation, saw %', v_count;
  end if;

  select count(*) into v_count from public.organizations where id = v_org_b;
  if v_count <> 0 then
    raise exception 'cross-tenant leak: A can see B';
  end if;

  select count(*) into v_count from public.organization_members;
  if v_count <> 1 then
    raise exception 'A should see exactly 1 membership, saw %', v_count;
  end if;

  if private.is_org_member(v_org_b) then
    raise exception 'A should not be a member of B';
  end if;
end $$;

-- A cannot write herself into B (no insert grant, no policy).
do $$
declare
  v_org_b uuid := (select org from test_ids where key = 'B');
begin
  begin
    insert into public.organization_members (organization_id, user_id, display_name, role)
    values (v_org_b, '11111111-1111-1111-1111-111111111111', 'A', 'member');
    raise exception 'A was able to insert a membership into B';
  exception
    when insufficient_privilege then null;
  end;
end $$;

-- A cannot create an invitation for B.
do $$
declare
  v_org_b uuid := (select org from test_ids where key = 'B');
begin
  begin
    perform public.create_invitation(v_org_b, 'member', 7, 1);
    raise exception 'A was able to invite into B';
  exception
    when insufficient_privilege then null;
  end;
end $$;

-- ---------------------------------------------------------------------------
-- Multi-group member: B is added to A's group by an officer (simulated).
-- ---------------------------------------------------------------------------
reset role;
insert into public.organization_members (organization_id, user_id, display_name, role, status)
select org, '11111111-1111-1111-1111-111111111111', 'A in B', 'member', 'active'
from test_ids where key = 'B';

set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '11111111-1111-1111-1111-111111111111')::text, true);

do $$
declare
  v_count integer;
begin
  select count(*) into v_count from public.organizations;
  if v_count <> 2 then
    raise exception 'multi-group member should see 2 organisations, saw %', v_count;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- As user B: still only their own group.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '22222222-2222-2222-2222-222222222222')::text, true);

do $$
declare
  v_count integer;
  v_org_a uuid := (select org from test_ids where key = 'A');
begin
  select count(*) into v_count from public.organizations where id = v_org_a;
  if v_count <> 0 then
    raise exception 'cross-tenant leak: B can see A';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Anon has no access to tenant tables.
-- ---------------------------------------------------------------------------
reset role;
set local role anon;

do $$
begin
  begin
    perform count(*) from public.organizations;
    raise exception 'anon was able to read organisations';
  exception
    when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'v2 core rls: all checks passed' as result;

rollback;
