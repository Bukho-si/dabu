-- Stokvel 2.0 / Dabu — P1 core tenancy
-- Adds organisations, memberships, invitations, settings, deposit channels,
-- audit and notifications, plus the three RPCs the v2 client uses.
--
-- This migration is additive. It does not touch legacy tables (member_profiles,
-- payments, loans, ...). Legacy tables remain for reference until cutover.
--
-- Apply verbatim. Do not rewrite after applying; forward-fix with a new file.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_type where typname = 'org_template') then
    create type public.org_template as enum ('contribution_pool', 'burial_society', 'village_funeral');
  end if;
  if not exists (select 1 from pg_type where typname = 'org_role') then
    create type public.org_role as enum ('owner', 'treasurer', 'verifier', 'member');
  end if;
  if not exists (select 1 from pg_type where typname = 'org_member_status') then
    create type public.org_member_status as enum ('active', 'suspended', 'left');
  end if;
  if not exists (select 1 from pg_type where typname = 'invitation_status') then
    create type public.invitation_status as enum ('pending', 'accepted', 'revoked', 'expired');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  locale text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  template public.org_template not null,
  country text not null default 'ZA' check (country ~ '^[A-Z]{2}$'),
  currency text not null default 'ZAR' check (currency ~ '^[A-Z]{3}$'),
  timezone text not null default 'Africa/Johannesburg',
  status text not null default 'active' check (status in ('active', 'suspended', 'closed')),
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  display_name text not null default '',
  phone text,
  role public.org_role not null default 'member',
  status public.org_member_status not null default 'active',
  joined_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id)
);

create unique index if not exists org_members_unique_user
  on public.organization_members (organization_id, user_id)
  where user_id is not null;

create unique index if not exists org_members_unique_phone
  on public.organization_members (organization_id, phone)
  where phone is not null;

create index if not exists org_members_user_idx
  on public.organization_members (user_id)
  where user_id is not null;

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  token_hash text not null unique,
  role public.org_role not null default 'member',
  status public.invitation_status not null default 'pending',
  max_uses integer not null default 1 check (max_uses between 1 and 100),
  used_count integer not null default 0 check (used_count >= 0),
  expires_at timestamptz not null,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (organization_id, id)
);

create table if not exists public.organization_settings (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  rules jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id)
);

create table if not exists public.deposit_channels (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  method text not null check (method in ('bank', 'mobile_money', 'cash')),
  label text not null,
  details text not null,
  instructions text,
  version integer not null default 1,
  approved_by uuid references auth.users (id),
  approved_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id)
);

create table if not exists public.audit_events (
  id bigint generated by default as identity primary key,
  organization_id uuid references public.organizations (id) on delete set null,
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_events_org_idx
  on public.audit_events (organization_id, created_at desc);

create table if not exists public.org_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete cascade,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists org_notifications_user_idx
  on public.org_notifications (user_id, created_at desc);

create table if not exists public.platform_operators (
  user_id uuid primary key references auth.users (id) on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users (id)
);

-- ---------------------------------------------------------------------------
-- Helper functions (private schema; table owner bypasses RLS)
-- ---------------------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.is_org_member(_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = _org
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  );
$$;

create or replace function private.has_org_role(_org uuid, _roles public.org_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = _org
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role = any(_roles)
  );
$$;

create or replace function private.is_platform_operator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.platform_operators p
    where p.user_id = (select auth.uid())
  );
$$;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function private.is_org_member(uuid) from public;
revoke all on function private.has_org_role(uuid, public.org_role[]) from public;
revoke all on function private.is_platform_operator() from public;
grant execute on function private.is_org_member(uuid) to authenticated;
grant execute on function private.has_org_role(uuid, public.org_role[]) to authenticated;
grant execute on function private.is_platform_operator() to authenticated;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

drop trigger if exists v2_profiles_updated_at on public.profiles;
create trigger v2_profiles_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

drop trigger if exists v2_organizations_updated_at on public.organizations;
create trigger v2_organizations_updated_at
  before update on public.organizations
  for each row execute function private.set_updated_at();

drop trigger if exists v2_members_updated_at on public.organization_members;
create trigger v2_members_updated_at
  before update on public.organization_members
  for each row execute function private.set_updated_at();

drop trigger if exists v2_settings_updated_at on public.organization_settings;
create trigger v2_settings_updated_at
  before update on public.organization_settings
  for each row execute function private.set_updated_at();

drop trigger if exists v2_deposit_channels_updated_at on public.deposit_channels;
create trigger v2_deposit_channels_updated_at
  before update on public.deposit_channels
  for each row execute function private.set_updated_at();

-- Profiles are created lazily inside the RPCs, not by a trigger on auth.users.
-- This avoids requiring ownership of the auth schema during migration.

-- ---------------------------------------------------------------------------
-- RLS: enable, then policies. Deny by default; no policy means no access.
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.invitations enable row level security;
alter table public.organization_settings enable row level security;
alter table public.deposit_channels enable row level security;
alter table public.audit_events enable row level security;
alter table public.org_notifications enable row level security;
alter table public.platform_operators enable row level security;

-- profiles
drop policy if exists v2_profiles_select_own on public.profiles;
create policy v2_profiles_select_own on public.profiles
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists v2_profiles_insert_own on public.profiles;
create policy v2_profiles_insert_own on public.profiles
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists v2_profiles_update_own on public.profiles;
create policy v2_profiles_update_own on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- organizations
drop policy if exists v2_orgs_select_member on public.organizations;
create policy v2_orgs_select_member on public.organizations
  for select to authenticated
  using (private.is_org_member(id));

drop policy if exists v2_orgs_update_owner on public.organizations;
create policy v2_orgs_update_owner on public.organizations
  for update to authenticated
  using (private.has_org_role(id, array['owner']::public.org_role[]))
  with check (private.has_org_role(id, array['owner']::public.org_role[]));

-- organization_members
drop policy if exists v2_members_select_member on public.organization_members;
create policy v2_members_select_member on public.organization_members
  for select to authenticated
  using (private.is_org_member(organization_id));

-- invitations
drop policy if exists v2_invitations_select_officer on public.invitations;
create policy v2_invitations_select_officer on public.invitations
  for select to authenticated
  using (private.has_org_role(organization_id, array['owner', 'treasurer']::public.org_role[]));

-- organization_settings
drop policy if exists v2_settings_select_member on public.organization_settings;
create policy v2_settings_select_member on public.organization_settings
  for select to authenticated
  using (private.is_org_member(organization_id));

drop policy if exists v2_settings_update_owner on public.organization_settings;
create policy v2_settings_update_owner on public.organization_settings
  for update to authenticated
  using (private.has_org_role(organization_id, array['owner']::public.org_role[]))
  with check (private.has_org_role(organization_id, array['owner']::public.org_role[]));

-- deposit_channels
drop policy if exists v2_deposits_select_member on public.deposit_channels;
create policy v2_deposits_select_member on public.deposit_channels
  for select to authenticated
  using (private.is_org_member(organization_id));

drop policy if exists v2_deposits_insert_officer on public.deposit_channels;
create policy v2_deposits_insert_officer on public.deposit_channels
  for insert to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'treasurer']::public.org_role[]));

drop policy if exists v2_deposits_update_officer on public.deposit_channels;
create policy v2_deposits_update_officer on public.deposit_channels
  for update to authenticated
  using (private.has_org_role(organization_id, array['owner', 'treasurer']::public.org_role[]))
  with check (private.has_org_role(organization_id, array['owner', 'treasurer']::public.org_role[]));

-- audit_events
drop policy if exists v2_audit_select_officer on public.audit_events;
create policy v2_audit_select_officer on public.audit_events
  for select to authenticated
  using (organization_id is not null and private.has_org_role(organization_id, array['owner', 'treasurer']::public.org_role[]));

-- org_notifications (deliberately not `notifications`: the legacy table exists
-- with a different shape and must not be touched)
drop policy if exists v2_org_notifications_select_own on public.org_notifications;
create policy v2_org_notifications_select_own on public.org_notifications
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists v2_org_notifications_update_own on public.org_notifications;
create policy v2_org_notifications_update_own on public.org_notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- platform_operators
drop policy if exists v2_operators_select_self on public.platform_operators;
create policy v2_operators_select_self on public.platform_operators
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_platform_operator());

-- ---------------------------------------------------------------------------
-- Grants: no anon access; authenticated gets exactly what RLS policies need.
-- ---------------------------------------------------------------------------

revoke all on public.profiles, public.organizations, public.organization_members,
  public.invitations, public.organization_settings, public.deposit_channels,
  public.audit_events, public.org_notifications, public.platform_operators
  from anon, authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, update on public.organizations to authenticated;
grant select on public.organization_members to authenticated;
grant select on public.invitations to authenticated;
grant select, update on public.organization_settings to authenticated;
grant select, insert, update on public.deposit_channels to authenticated;
grant select on public.audit_events to authenticated;
grant select, update on public.org_notifications to authenticated;
grant select on public.platform_operators to authenticated;

-- service_role runs trusted server-side jobs. It bypasses RLS, but still needs
-- table privileges, and the identity sequence for audit_events.
grant all on public.profiles, public.organizations, public.organization_members,
  public.invitations, public.organization_settings, public.deposit_channels,
  public.audit_events, public.org_notifications, public.platform_operators
  to service_role;
grant usage on sequence public.audit_events_id_seq to service_role;
grant usage on schema private to service_role;

-- ---------------------------------------------------------------------------
-- RPCs: the only way the client creates groups, invites and joins.
-- ---------------------------------------------------------------------------

create or replace function public.create_organization(
  p_name text,
  p_template public.org_template,
  p_country text,
  p_currency text,
  p_timezone text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid;
  v_name text := btrim(coalesce(p_name, ''));
  v_country text := upper(btrim(coalesce(p_country, 'ZA')));
  v_currency text := upper(btrim(coalesce(p_currency, 'ZAR')));
  v_timezone text := btrim(coalesce(p_timezone, 'Africa/Johannesburg'));
  v_rules jsonb;
  v_display text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'organisation name must be 2 to 80 characters' using errcode = '22023';
  end if;

  if v_country !~ '^[A-Z]{2}$' then
    raise exception 'invalid country code' using errcode = '22023';
  end if;

  if v_currency !~ '^[A-Z]{3}$' then
    raise exception 'invalid currency code' using errcode = '22023';
  end if;

  if char_length(v_timezone) < 3 or char_length(v_timezone) > 64 then
    raise exception 'invalid timezone' using errcode = '22023';
  end if;

  v_rules := case p_template
    when 'contribution_pool' then
      jsonb_build_object('cycle', 'weekly', 'currency', v_currency, 'allow_loans', true)
    when 'burial_society' then
      jsonb_build_object('cycle', 'monthly', 'due_day', 1, 'currency', v_currency, 'allow_loans', false)
    when 'village_funeral' then
      jsonb_build_object('mode', 'event', 'currency', v_currency, 'allow_loans', false)
  end;

  insert into public.organizations (name, template, country, currency, timezone, created_by)
  values (v_name, p_template, v_country, v_currency, v_timezone, v_uid)
  returning id into v_org;

  insert into public.profiles (user_id)
  values (v_uid)
  on conflict (user_id) do nothing;

  select coalesce(nullif(btrim(full_name), ''), 'Member')
    into v_display
  from public.profiles
  where user_id = v_uid;

  insert into public.organization_members (organization_id, user_id, display_name, role, status, created_by)
  values (v_org, v_uid, coalesce(v_display, 'Member'), 'owner', 'active', v_uid);

  insert into public.organization_settings (organization_id, rules, updated_by)
  values (v_org, v_rules, v_uid);

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (v_org, v_uid, 'organization.created', 'organization', v_org::text, jsonb_build_object('name', v_name, 'template', p_template));

  return v_org;
end;
$$;

create or replace function public.create_invitation(
  p_organization uuid,
  p_role public.org_role default 'member',
  p_days integer default 14,
  p_max_uses integer default 1
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_token text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.has_org_role(p_organization, array['owner', 'treasurer']::public.org_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_role = 'owner' then
    raise exception 'owner role cannot be invited' using errcode = '22023';
  end if;

  if p_days < 1 or p_days > 90 then
    raise exception 'invitation expiry must be 1 to 90 days' using errcode = '22023';
  end if;

  if p_max_uses < 1 or p_max_uses > 100 then
    raise exception 'invitation uses must be 1 to 100' using errcode = '22023';
  end if;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

  insert into public.invitations (
    organization_id, token_hash, role, status, max_uses, used_count, expires_at, created_by
  )
  values (
    p_organization, md5(v_token), p_role, 'pending', p_max_uses, 0,
    now() + make_interval(days => p_days), v_uid
  );

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    p_organization, v_uid, 'invitation.created', 'invitation', null,
    jsonb_build_object('role', p_role, 'days', p_days, 'max_uses', p_max_uses)
  );

  return v_token;
end;
$$;

create or replace function public.join_organization(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_hash text;
  v_inv public.invitations;
  v_display text;
  v_member public.organization_members;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  v_hash := md5(btrim(coalesce(p_token, '')));

  select *
    into v_inv
  from public.invitations
  where token_hash = v_hash
  for update;

  if v_inv.id is null then
    raise exception 'invitation not found' using errcode = '22023';
  end if;

  if v_inv.status <> 'pending' then
    raise exception 'invitation is not valid' using errcode = '22023';
  end if;

  if v_inv.expires_at <= now() then
    raise exception 'invitation has expired' using errcode = '22023';
  end if;

  if v_inv.used_count >= v_inv.max_uses then
    raise exception 'invitation has been used' using errcode = '22023';
  end if;

  insert into public.profiles (user_id)
  values (v_uid)
  on conflict (user_id) do nothing;

  select coalesce(nullif(btrim(full_name), ''), 'Member')
    into v_display
  from public.profiles
  where user_id = v_uid;

  select *
    into v_member
  from public.organization_members
  where organization_id = v_inv.organization_id
    and user_id = v_uid;

  if v_member.id is null then
    insert into public.organization_members (
      organization_id, user_id, display_name, role, status, created_by
    )
    values (
      v_inv.organization_id, v_uid, coalesce(v_display, 'Member'), v_inv.role, 'active', v_inv.created_by
    );
  elsif v_member.status <> 'active' then
    update public.organization_members
    set status = 'active', role = v_inv.role, updated_at = now()
    where id = v_member.id;
  end if;

  update public.invitations
  set used_count = used_count + 1,
      status = case when used_count + 1 >= max_uses then 'accepted'::public.invitation_status else status end
  where id = v_inv.id;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (v_inv.organization_id, v_uid, 'membership.joined', 'organization_member', null,
          jsonb_build_object('invitation_id', v_inv.id, 'role', v_inv.role));

  return v_inv.organization_id;
end;
$$;

revoke all on function public.create_organization(text, public.org_template, text, text, text) from public;
revoke all on function public.create_invitation(uuid, public.org_role, integer, integer) from public;
revoke all on function public.join_organization(text) from public;

grant execute on function public.create_organization(text, public.org_template, text, text, text) to authenticated;
grant execute on function public.create_invitation(uuid, public.org_role, integer, integer) to authenticated;
grant execute on function public.join_organization(text) to authenticated;

-- service_role parity for server-side jobs and future tests.
grant execute on function private.is_org_member(uuid) to service_role;
grant execute on function private.has_org_role(uuid, public.org_role[]) to service_role;
grant execute on function private.is_platform_operator() to service_role;
grant execute on function public.create_organization(text, public.org_template, text, text, text) to service_role;
grant execute on function public.create_invitation(uuid, public.org_role, integer, integer) to service_role;
grant execute on function public.join_organization(text) to service_role;

-- Bootstrap the first platform operator manually, once, as the project owner:
--   insert into public.platform_operators (user_id) values ('<auth-user-uuid>');
