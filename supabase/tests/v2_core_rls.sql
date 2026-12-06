-- RLS isolation tests for the P1 core — no auth.users writes.
--
-- Lovable Cloud blocks writes to auth.users from migrations/tests, so this
-- version creates fixtures directly: two synthetic user ids, two organisations,
-- two memberships. That is possible because v2 user references are plain UUIDs
-- (the only auth.users FK is profiles.user_id, which is not needed here).
--
-- Run as the project owner (Lovable database engine or Supabase SQL editor).
-- Everything is inside one transaction and rolls back.
--
-- Expected final line: "v2 core rls: all checks passed".

begin;

-- Fixed fixtures (not auth users; nothing is written to the auth schema).
create temp table test_ids (key text primary key, value uuid) on commit drop;
grant select on test_ids to authenticated;

insert into test_ids (key, value) values
  ('user_a', '11111111-1111-1111-1111-111111111111'),
  ('user_b', '22222222-2222-2222-2222-222222222222'),
  ('org_a',  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  ('org_b',  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');

insert into public.organizations (id, name, template, country, currency, timezone, created_by)
select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alpha Pool', 'contribution_pool', 'ZA', 'ZAR', 'Africa/Johannesburg', '11111111-1111-1111-1111-111111111111'
union all
select 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Beta Burial', 'burial_society', 'ZA', 'ZAR', 'Africa/Johannesburg', '22222222-2222-2222-2222-222222222222';

insert into public.organization_members (organization_id, user_id, display_name, role, status)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'A', 'owner', 'active'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'B', 'owner', 'active');

insert into public.organization_settings (organization_id, rules)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '{"cycle":"weekly"}'::jsonb),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '{"cycle":"monthly"}'::jsonb);

-- ---------------------------------------------------------------------------
-- As user A
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '11111111-1111-1111-1111-111111111111')::text, true);

do $$
declare
  v_count integer;
  v_org_b uuid := (select value from test_ids where key = 'org_b');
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

-- A cannot write herself into B.
do $$
declare
  v_org_b uuid := (select value from test_ids where key = 'org_b');
begin
  begin
    insert into public.organization_members (organization_id, user_id, display_name, role)
    values (v_org_b, '11111111-1111-1111-1111-111111111111', 'A', 'member');
    raise exception 'A was able to insert a membership into B';
  exception
    when insufficient_privilege then null;
  end;
end $$;

-- A cannot invite into B.
do $$
declare
  v_org_b uuid := (select value from test_ids where key = 'org_b');
begin
  begin
    perform public.create_invitation(v_org_b, 'member', 7, 1);
    raise exception 'A was able to invite into B';
  exception
    when insufficient_privilege then null;
  end;
end $$;

-- A can invite into her own organisation, and only its officers can read it.
do $$
declare
  v_org_a uuid := (select value from test_ids where key = 'org_a');
  v_count integer;
begin
  perform public.create_invitation(v_org_a, 'member', 7, 1);
  select count(*) into v_count from public.invitations where organization_id = v_org_a;
  if v_count <> 1 then
    raise exception 'A should see her own invitation, saw %', v_count;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- As user B: still only their own group.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '22222222-2222-2222-2222-222222222222')::text, true);

do $$
declare
  v_count integer;
  v_org_a uuid := (select value from test_ids where key = 'org_a');
begin
  select count(*) into v_count from public.organizations;
  if v_count <> 1 then
    raise exception 'B should see exactly 1 organisation, saw %', v_count;
  end if;

  select count(*) into v_count from public.organizations where id = v_org_a;
  if v_count <> 0 then
    raise exception 'cross-tenant leak: B can see A';
  end if;

  select count(*) into v_count from public.organization_settings;
  if v_count <> 1 then
    raise exception 'B should see exactly 1 settings row, saw %', v_count;
  end if;

  select count(*) into v_count from public.organization_settings where organization_id = v_org_a;
  if v_count <> 0 then
    raise exception 'B should not see A settings, saw %', v_count;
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
