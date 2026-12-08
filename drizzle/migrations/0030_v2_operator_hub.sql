-- Dabu v2 — operator hub and SaaS billing (tiered bands, manual invoicing)
--
-- The operator sees tenant metadata and aggregate counts only — never member
-- names, balances, or per-member data. Billing is decoupled from group money:
-- it tracks Dabu's own SaaS subscription in the operator's company flow.
--
-- Privilege matrix:
--   owner    — everything, including changing operator roles.
--   operator — view + tenant lifecycle + billing writes (no role changes).
--   support  — view only (tenant list, plans, invoices, subscriptions, operators).
--
-- `billing_plans` is a deliberate platform-catalogue exception: it is the
-- shared pricing catalogue for the whole platform, so it intentionally has no
-- `organization_id` (see AGENTS.md). `subscriptions` and `invoices` are
-- tenant-scoped.
--
-- Apply after 20261209040000_v2_suspension_guard.sql.

alter table public.platform_operators
  add column if not exists operator_role text not null default 'operator'
    check (operator_role in ('owner', 'operator', 'support'));

create or replace function private.is_operator_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_operators p
    where p.user_id = (select auth.uid())
      and p.operator_role in ('owner', 'operator')
  );
$$;

create table if not exists public.billing_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  min_members integer not null default 1 check (min_members >= 1),
  max_members integer check (max_members is null or max_members >= min_members),
  price_minor bigint not null check (price_minor >= 0),
  created_at timestamptz not null default now()
);
grant all on public.billing_plans to service_role;
alter table public.billing_plans enable row level security;

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations (id) on delete cascade,
  plan_id uuid references public.billing_plans (id),
  seat_count integer not null default 0 check (seat_count >= 0),
  status text not null default 'trial' check (status in ('trial', 'active', 'past_due', 'cancelled')),
  next_renewal_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant all on public.subscriptions to service_role;
alter table public.subscriptions enable row level security;

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  amount_minor bigint not null check (amount_minor >= 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'void')),
  due_on date,
  paid_on date,
  reference text,
  created_at timestamptz not null default now()
);
grant all on public.invoices to service_role;
alter table public.invoices enable row level security;

-- Seed the tiered bands (prices are placeholders; the operator can adjust).
insert into public.billing_plans (name, min_members, max_members, price_minor)
values
  ('Small', 1, 20, 15000),
  ('Medium', 21, 50, 35000),
  ('Large', 51, 100, 65000),
  ('Enterprise', 101, null, 95000)
on conflict (name) do nothing;

-- ---------------------------------------------------------------------------
-- Reads (any operator, including support)
-- ---------------------------------------------------------------------------

create or replace function public.operator_tenant_list()
returns table (
  id uuid,
  name text,
  template text,
  country text,
  status text,
  seat_count integer,
  last_activity_at timestamptz,
  plan_name text,
  subscription_status text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select
    o.id,
    o.name,
    o.template::text,
    o.country,
    o.status::text,
    (select count(*)::integer from public.organization_members m
      where m.organization_id = o.id and m.status in ('active', 'suspended')),
    coalesce(
      (select max(e.entry_date)::timestamptz from public.journal_entries e where e.organization_id = o.id),
      (select max(p.created_at) from public.org_payments p where p.organization_id = o.id),
      o.created_at
    ),
    bp.name,
    s.status
  from public.organizations o
  left join public.subscriptions s on s.organization_id = o.id
  left join public.billing_plans bp on bp.id = s.plan_id
  order by o.created_at desc;
end;
$$;

create or replace function public.list_billing_plans()
returns table (id uuid, name text, min_members integer, max_members integer, price_minor bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select p.id, p.name, p.min_members, p.max_members, p.price_minor
  from public.billing_plans p
  order by p.min_members;
end;
$$;

create or replace function public.list_subscriptions()
returns table (
  id uuid,
  organization_id uuid,
  organization_name text,
  plan_id uuid,
  plan_name text,
  seat_count integer,
  status text,
  next_renewal_on date
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select s.id, s.organization_id, o.name, s.plan_id, bp.name, s.seat_count, s.status, s.next_renewal_on
  from public.subscriptions s
  join public.organizations o on o.id = s.organization_id
  left join public.billing_plans bp on bp.id = s.plan_id
  order by o.name;
end;
$$;

create or replace function public.list_invoices(p_org uuid default null)
returns table (
  id uuid,
  organization_id uuid,
  organization_name text,
  subscription_id uuid,
  amount_minor bigint,
  status text,
  due_on date,
  paid_on date,
  reference text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select i.id, i.organization_id, o.name, i.subscription_id, i.amount_minor, i.status,
         i.due_on, i.paid_on, i.reference, i.created_at
  from public.invoices i
  join public.organizations o on o.id = i.organization_id
  where (p_org is null or i.organization_id = p_org)
  order by i.created_at desc;
end;
$$;

-- ---------------------------------------------------------------------------
-- Writes (operator or owner; support is read-only)
-- ---------------------------------------------------------------------------

create or replace function public.suspend_organization(p_org uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_operator_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  update public.organizations set status = 'suspended' where id = p_org;

  insert into public.audit_events (actor_user_id, action, entity, entity_id)
  values (auth.uid(), 'platform.suspend_organization', 'organization', p_org::text);
end;
$$;

create or replace function public.activate_organization(p_org uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_operator_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  update public.organizations set status = 'active' where id = p_org;

  insert into public.audit_events (actor_user_id, action, entity, entity_id)
  values (auth.uid(), 'platform.activate_organization', 'organization', p_org::text);
end;
$$;

create or replace function public.archive_organization(p_org uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_operator_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  update public.organizations set status = 'closed' where id = p_org;

  insert into public.audit_events (actor_user_id, action, entity, entity_id)
  values (auth.uid(), 'platform.archive_organization', 'organization', p_org::text);
end;
$$;

create or replace function public.assign_subscription(
  p_org uuid,
  p_plan uuid,
  p_seat_count integer,
  p_next_renewal_on date default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_operator_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  insert into public.subscriptions (organization_id, plan_id, seat_count, status, next_renewal_on)
  values (p_org, p_plan, coalesce(p_seat_count, 0), 'active', p_next_renewal_on)
  on conflict (organization_id) do update set
    plan_id = excluded.plan_id,
    seat_count = excluded.seat_count,
    status = 'active',
    next_renewal_on = excluded.next_renewal_on,
    updated_at = now();
end;
$$;

create or replace function public.record_invoice(
  p_org uuid,
  p_amount_minor bigint,
  p_due_on date default null,
  p_reference text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invoice uuid;
  v_sub uuid;
begin
  if not private.is_operator_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select s.id into v_sub from public.subscriptions s where s.organization_id = p_org;

  insert into public.invoices (organization_id, subscription_id, amount_minor, status, due_on, reference)
  values (p_org, v_sub, p_amount_minor, 'pending', p_due_on, nullif(btrim(coalesce(p_reference, '')), ''))
  returning id into v_invoice;

  return v_invoice;
end;
$$;

create or replace function public.mark_invoice_paid(p_invoice uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_operator_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  update public.invoices set status = 'paid', paid_on = current_date where id = p_invoice;
end;
$$;

-- Owner-only, with a first-owner bootstrap and last-owner protection.
create or replace function public.set_operator_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_is_owner boolean;
  v_has_owner boolean;
  v_target_is_last_owner boolean;
begin
  if not private.is_platform_operator() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_role not in ('owner', 'operator', 'support') then
    raise exception 'invalid role' using errcode = '22023';
  end if;

  select exists (select 1 from public.platform_operators
    where user_id = auth.uid() and operator_role = 'owner') into v_caller_is_owner;
  select exists (select 1 from public.platform_operators
    where operator_role = 'owner') into v_has_owner;

  -- Bootstrap: with no owner yet, any operator may name the first owner.
  if v_has_owner and not v_caller_is_owner then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_role <> 'owner' then
    select exists (
      select 1 from public.platform_operators
      where user_id = p_user and operator_role = 'owner'
        and (select count(*) from public.platform_operators where operator_role = 'owner') = 1
    ) into v_target_is_last_owner;

    if v_target_is_last_owner then
      raise exception 'cannot remove the last owner' using errcode = '22023';
    end if;
  end if;

  update public.platform_operators set operator_role = p_role where user_id = p_user;
end;
$$;

-- Recreate the operator list to include the saved role.
drop function if exists public.platform_list_operators();
create or replace function public.platform_list_operators()
returns table (user_id uuid, display_name text, operator_role text, granted_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select o.user_id, coalesce(nullif(btrim(p.full_name), ''), 'Operator'), o.operator_role, o.granted_at
  from public.platform_operators o
  left join public.profiles p on p.user_id = o.user_id
  order by o.granted_at;
end;
$$;

revoke all on function public.operator_tenant_list() from public;
revoke all on function public.list_billing_plans() from public;
revoke all on function public.list_subscriptions() from public;
revoke all on function public.list_invoices(uuid) from public;
revoke all on function public.suspend_organization(uuid) from public;
revoke all on function public.activate_organization(uuid) from public;
revoke all on function public.archive_organization(uuid) from public;
revoke all on function public.assign_subscription(uuid, uuid, integer, date) from public;
revoke all on function public.record_invoice(uuid, bigint, date, text) from public;
revoke all on function public.mark_invoice_paid(uuid) from public;
revoke all on function public.set_operator_role(uuid, text) from public;
revoke all on function public.platform_list_operators() from public;
revoke all on function private.is_operator_admin() from public;

grant execute on function public.operator_tenant_list() to authenticated;
grant execute on function public.list_billing_plans() to authenticated;
grant execute on function public.list_subscriptions() to authenticated;
grant execute on function public.list_invoices(uuid) to authenticated;
grant execute on function public.suspend_organization(uuid) to authenticated;
grant execute on function public.activate_organization(uuid) to authenticated;
grant execute on function public.archive_organization(uuid) to authenticated;
grant execute on function public.assign_subscription(uuid, uuid, integer, date) to authenticated;
grant execute on function public.record_invoice(uuid, bigint, date, text) to authenticated;
grant execute on function public.mark_invoice_paid(uuid) to authenticated;
grant execute on function public.set_operator_role(uuid, text) to authenticated;
grant execute on function public.platform_list_operators() to authenticated;
grant execute on function private.is_operator_admin() to authenticated;

grant execute on function public.operator_tenant_list() to service_role;
grant execute on function public.list_billing_plans() to service_role;
grant execute on function public.list_subscriptions() to service_role;
grant execute on function public.list_invoices(uuid) to service_role;
grant execute on function public.suspend_organization(uuid) to service_role;
grant execute on function public.activate_organization(uuid) to service_role;
grant execute on function public.archive_organization(uuid) to service_role;
grant execute on function public.assign_subscription(uuid, uuid, integer, date) to service_role;
grant execute on function public.record_invoice(uuid, bigint, date, text) to service_role;
grant execute on function public.mark_invoice_paid(uuid) to service_role;
grant execute on function public.set_operator_role(uuid, text) to service_role;
grant execute on function public.platform_list_operators() to service_role;
grant execute on function private.is_operator_admin() to service_role;
