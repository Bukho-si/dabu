-- Dabu v2 — platform operations (P5)
--
-- Owner access, platform dashboards, and the approvals queue.
-- Platform operators govern the platform, NOT member financial records: the
-- overview is aggregate counts only, never member balances or identities.
--
-- Apply after 20261207093000_v2_pool_statement.sql.

create table if not exists public.platform_operator_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  requested_at timestamptz not null default now(),
  reviewed_by uuid,
  reviewed_at timestamptz
);

create unique index if not exists platform_requests_pending_user
  on public.platform_operator_requests (user_id)
  where status = 'pending';

alter table public.platform_operator_requests enable row level security;

drop policy if exists v2_platform_requests_select on public.platform_operator_requests;
create policy v2_platform_requests_select on public.platform_operator_requests
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_platform_operator());

revoke all on public.platform_operator_requests from anon, authenticated;
grant select on public.platform_operator_requests to authenticated;
grant all on public.platform_operator_requests to service_role;

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

-- A signed-in user asks to become a platform operator.
create or replace function public.platform_request_operator()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_request uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if private.is_platform_operator() then
    raise exception 'already a platform operator' using errcode = '22023';
  end if;

  select id into v_request
  from public.platform_operator_requests
  where user_id = v_uid and status = 'pending';

  if v_request is not null then
    return v_request;
  end if;

  insert into public.platform_operator_requests (user_id)
  values (v_uid)
  returning id into v_request;

  insert into public.audit_events (actor_user_id, action, entity, entity_id)
  values (v_uid, 'platform.request_operator', 'platform_operator_request', v_request::text);

  return v_request;
end;
$$;

-- An existing operator approves or rejects a request.
create or replace function public.platform_review_operator_request(
  p_request uuid,
  p_approve boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_request public.platform_operator_requests;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_platform_operator() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select * into v_request
  from public.platform_operator_requests
  where id = p_request
  for update;

  if v_request.id is null then
    raise exception 'request not found' using errcode = '22023';
  end if;

  if v_request.status <> 'pending' then
    raise exception 'request already reviewed' using errcode = '22023';
  end if;

  if p_approve then
    insert into public.platform_operators (user_id, granted_by)
    values (v_request.user_id, v_uid)
    on conflict (user_id) do nothing;
  end if;

  update public.platform_operator_requests
  set status = case when p_approve then 'approved' else 'rejected' end,
      reviewed_by = v_uid,
      reviewed_at = now()
  where id = v_request.id;

  insert into public.audit_events (actor_user_id, action, entity, entity_id, after)
  values (
    v_uid,
    case when p_approve then 'platform.approve_operator' else 'platform.reject_operator' end,
    'platform_operator_request',
    v_request.id::text,
    jsonb_build_object('user_id', v_request.user_id)
  );
end;
$$;

-- Directly grant an operator (no request required).
create or replace function public.platform_grant_operator(p_user uuid)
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

  if not private.is_platform_operator() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  insert into public.platform_operators (user_id, granted_by)
  values (p_user, v_uid)
  on conflict (user_id) do nothing;

  insert into public.audit_events (actor_user_id, action, entity, entity_id, after)
  values (v_uid, 'platform.grant_operator', 'platform_operator', p_user::text, jsonb_build_object('user_id', p_user));
end;
$$;

create or replace function public.platform_revoke_operator(p_user uuid)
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

  if not private.is_platform_operator() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_user = v_uid then
    raise exception 'you cannot revoke your own operator access' using errcode = '22023';
  end if;

  delete from public.platform_operators where user_id = p_user;

  insert into public.audit_events (actor_user_id, action, entity, entity_id, after)
  values (v_uid, 'platform.revoke_operator', 'platform_operator', p_user::text, jsonb_build_object('user_id', p_user));
end;
$$;

create or replace function public.platform_list_operators()
returns table (user_id uuid, granted_at timestamptz)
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
    select o.user_id, o.granted_at
    from public.platform_operators o
    order by o.granted_at;
end;
$$;

create or replace function public.platform_list_operator_requests()
returns table (id uuid, user_id uuid, status text, requested_at timestamptz)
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
    select r.id, r.user_id, r.status, r.requested_at
    from public.platform_operator_requests r
    order by r.requested_at desc;
end;
$$;

create or replace function public.platform_overview()
returns table (
  organizations bigint,
  members bigint,
  verified_payments bigint,
  verified_amount_minor bigint,
  open_cycles bigint,
  pending_requests bigint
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
    (select count(*) from public.organizations),
    (select count(*) from public.organization_members where status = 'active'),
    (select count(*) from public.org_payments where status = 'verified'),
    (select coalesce(sum(amount_minor), 0)::bigint from public.org_payments where status = 'verified'),
    (select count(*) from public.cycles where status = 'open'),
    (select count(*) from public.platform_operator_requests where status = 'pending');
end;
$$;

revoke all on function public.platform_request_operator() from public;
revoke all on function public.platform_review_operator_request(uuid, boolean) from public;
revoke all on function public.platform_grant_operator(uuid) from public;
revoke all on function public.platform_revoke_operator(uuid) from public;
revoke all on function public.platform_list_operators() from public;
revoke all on function public.platform_list_operator_requests() from public;
revoke all on function public.platform_overview() from public;

grant execute on function public.platform_request_operator() to authenticated;
grant execute on function public.platform_review_operator_request(uuid, boolean) to authenticated;
grant execute on function public.platform_grant_operator(uuid) to authenticated;
grant execute on function public.platform_revoke_operator(uuid) to authenticated;
grant execute on function public.platform_list_operators() to authenticated;
grant execute on function public.platform_list_operator_requests() to authenticated;
grant execute on function public.platform_overview() to authenticated;

grant execute on function public.platform_request_operator() to service_role;
grant execute on function public.platform_review_operator_request(uuid, boolean) to service_role;
grant execute on function public.platform_grant_operator(uuid) to service_role;
grant execute on function public.platform_revoke_operator(uuid) to service_role;
grant execute on function public.platform_list_operators() to service_role;
grant execute on function public.platform_list_operator_requests() to service_role;
grant execute on function public.platform_overview() to service_role;

-- Bootstrap the first operator (run once, by the owner, then remove this line):
--   insert into public.platform_operators (user_id)
--   values ((select id from auth.users where email = 'owner@example.com'));
