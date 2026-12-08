-- Dabu v2 — governance: committee roles, membership lifecycle, money officers (P3b)
--
-- Encodes the agreed model:
--   - only treasurer / vice_treasurer move money
--   - chairperson / vice_chairperson approve and suspend members
--   - secretary / vice_secretary add members and keep the register
--   - owner assigns roles and transfers ownership; committee can claim ownership
--   - register_privacy: 'safe' (members see only their own row) or
--     'full_transparency' (members see the whole sheet)
--
-- Apply after 20261208091000_v2_lines.sql.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function private.is_money_officer(_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_org_role(_org, array['treasurer', 'vice_treasurer']::public.org_role[]);
$$;

create or replace function private.is_member_officer(_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_org_role(_org, array['owner', 'chairperson', 'vice_chairperson', 'secretary', 'vice_secretary']::public.org_role[]);
$$;

create or replace function private.is_committee(_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_org_role(_org, array['owner', 'chairperson', 'vice_chairperson', 'secretary', 'vice_secretary', 'treasurer', 'vice_treasurer', 'committee_member']::public.org_role[]);
$$;

revoke all on function private.is_money_officer(uuid) from public;
revoke all on function private.is_member_officer(uuid) from public;
revoke all on function private.is_committee(uuid) from public;
grant execute on function private.is_money_officer(uuid) to authenticated;
grant execute on function private.is_member_officer(uuid) to authenticated;
grant execute on function private.is_committee(uuid) to authenticated;
grant execute on function private.is_money_officer(uuid) to service_role;
grant execute on function private.is_member_officer(uuid) to service_role;
grant execute on function private.is_committee(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Register privacy setting
-- ---------------------------------------------------------------------------

alter table public.organizations
  add column if not exists register_privacy text not null default 'safe'
  check (register_privacy in ('safe', 'full_transparency'));

-- ---------------------------------------------------------------------------
-- Membership join requests (app users ask to join; committee approves)
-- ---------------------------------------------------------------------------

create table if not exists public.member_join_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null,
  display_name text,
  phone text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_reason text,
  requested_at timestamptz not null default now(),
  reviewed_by uuid,
  reviewed_at timestamptz,
  unique (organization_id, id)
);

create unique index if not exists join_requests_pending_user
  on public.member_join_requests (organization_id, user_id)
  where status = 'pending';

alter table public.member_join_requests enable row level security;

drop policy if exists v2_join_requests_select on public.member_join_requests;
create policy v2_join_requests_select on public.member_join_requests
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_committee(organization_id));

revoke all on public.member_join_requests from anon, authenticated;
grant select on public.member_join_requests to authenticated;
grant all on public.member_join_requests to service_role;

-- ---------------------------------------------------------------------------
-- RPC: request membership (any signed-in user)
-- ---------------------------------------------------------------------------

create or replace function public.request_join(p_organization uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_request uuid;
  v_name text;
  v_phone text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if exists (
    select 1 from public.organization_members
    where organization_id = p_organization and user_id = v_uid and status = 'active'
  ) then
    raise exception 'already a member' using errcode = '22023';
  end if;

  select id into v_request
  from public.member_join_requests
  where organization_id = p_organization and user_id = v_uid and status = 'pending';

  if v_request is not null then
    return v_request;
  end if;

  select coalesce(nullif(btrim(full_name), ''), 'Member'), phone
    into v_name, v_phone
  from public.profiles
  where user_id = v_uid;

  insert into public.member_join_requests (organization_id, user_id, display_name, phone)
  values (p_organization, v_uid, v_name, v_phone)
  returning id into v_request;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id)
  values (p_organization, v_uid, 'member.join_requested', 'member_join_request', v_request::text);

  return v_request;
end;
$$;

create or replace function public.approve_join_request(
  p_request uuid,
  p_line uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_request public.member_join_requests;
  v_member uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select * into v_request
  from public.member_join_requests
  where id = p_request
  for update;

  if v_request.id is null then
    raise exception 'request not found' using errcode = '22023';
  end if;

  if not private.is_member_officer(v_request.organization_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if v_request.status <> 'pending' then
    raise exception 'request already reviewed' using errcode = '22023';
  end if;

  if p_line is not null and not exists (
    select 1 from public.lines where organization_id = v_request.organization_id and id = p_line
  ) then
    raise exception 'line not found' using errcode = '22023';
  end if;

  select id into v_member
  from public.organization_members
  where organization_id = v_request.organization_id and user_id = v_request.user_id;

  if v_member is null then
    insert into public.organization_members (
      organization_id, user_id, display_name, phone, role, status, line_id, created_by
    )
    values (
      v_request.organization_id, v_request.user_id,
      coalesce(v_request.display_name, 'Member'), v_request.phone,
      'member', 'active', p_line, v_uid
    )
    returning id into v_member;
  else
    update public.organization_members
    set status = 'active', line_id = coalesce(p_line, line_id), updated_at = now()
    where id = v_member;
  end if;

  update public.member_join_requests
  set status = 'approved', reviewed_by = v_uid, reviewed_at = now()
  where id = v_request.id;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    v_request.organization_id, v_uid, 'member.join_approved', 'member_join_request', v_request.id::text,
    jsonb_build_object('member_id', v_member)
  );

  return v_member;
end;
$$;

create or replace function public.reject_join_request(
  p_request uuid,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_request public.member_join_requests;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select * into v_request from public.member_join_requests where id = p_request for update;
  if v_request.id is null then
    raise exception 'request not found' using errcode = '22023';
  end if;

  if not private.is_member_officer(v_request.organization_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if v_request.status <> 'pending' then
    raise exception 'request already reviewed' using errcode = '22023';
  end if;

  update public.member_join_requests
  set status = 'rejected',
      review_reason = nullif(btrim(coalesce(p_reason, '')), ''),
      reviewed_by = v_uid,
      reviewed_at = now()
  where id = v_request.id;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (v_request.organization_id, v_uid, 'member.join_rejected', 'member_join_request', v_request.id::text, jsonb_build_object('reason', p_reason));
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: suspend / reinstate (chairperson domain)
-- ---------------------------------------------------------------------------

create or replace function public.suspend_member(
  p_organization uuid,
  p_member uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_role public.org_role;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.has_org_role(p_organization, array['owner', 'chairperson', 'vice_chairperson']::public.org_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select role into v_role from public.organization_members
  where organization_id = p_organization and id = p_member and status = 'active';

  if v_role is null then
    raise exception 'member not found' using errcode = '22023';
  end if;

  if v_role = 'owner' then
    raise exception 'the owner cannot be suspended; transfer ownership first' using errcode = '22023';
  end if;

  update public.organization_members
  set status = 'suspended', updated_at = now()
  where organization_id = p_organization and id = p_member;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'member.suspended', 'organization_member', p_member::text, jsonb_build_object('member_id', p_member));
end;
$$;

create or replace function public.reinstate_member(
  p_organization uuid,
  p_member uuid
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

  if not private.has_org_role(p_organization, array['owner', 'chairperson', 'vice_chairperson']::public.org_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  update public.organization_members
  set status = 'active', updated_at = now()
  where organization_id = p_organization and id = p_member;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'member.reinstated', 'organization_member', p_member::text, jsonb_build_object('member_id', p_member));
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: roles and ownership
-- ---------------------------------------------------------------------------

create or replace function public.assign_role(
  p_organization uuid,
  p_member uuid,
  p_role public.org_role
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_current public.org_role;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.has_org_role(p_organization, array['owner']::public.org_role[]) then
    raise exception 'only the owner assigns roles' using errcode = '42501';
  end if;

  if p_role = 'owner' then
    raise exception 'use ownership transfer, not role assignment, for owner' using errcode = '22023';
  end if;

  select role into v_current from public.organization_members
  where organization_id = p_organization and id = p_member and status = 'active';

  if v_current is null then
    raise exception 'member not found' using errcode = '22023';
  end if;

  if v_current in ('treasurer', 'vice_treasurer')
     and p_role not in ('treasurer', 'vice_treasurer')
     and not exists (
       select 1 from public.organization_members
       where organization_id = p_organization
         and status = 'active'
         and role in ('treasurer', 'vice_treasurer')
         and id <> p_member
     ) then
    raise exception 'the group must always have a treasurer' using errcode = '22023';
  end if;

  update public.organization_members
  set role = p_role, updated_at = now()
  where organization_id = p_organization and id = p_member;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'member.role_assigned', 'organization_member', p_member::text, jsonb_build_object('role', p_role));
end;
$$;

create or replace function public.transfer_ownership(
  p_organization uuid,
  p_new_owner uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.has_org_role(p_organization, array['owner']::public.org_role[]) then
    raise exception 'only the owner transfers ownership' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.organization_members
    where organization_id = p_organization and id = p_new_owner and status = 'active'
  ) then
    raise exception 'new owner must be an active member' using errcode = '22023';
  end if;

  select id into v_owner from public.organization_members
  where organization_id = p_organization and role = 'owner' limit 1;

  update public.organization_members
  set role = 'member', updated_at = now()
  where organization_id = p_organization and role = 'owner';

  update public.organization_members
  set role = 'owner', updated_at = now()
  where organization_id = p_organization and id = p_new_owner;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'ownership.transferred', 'organization', p_organization::text, jsonb_build_object('from', v_owner, 'to', p_new_owner));
end;
$$;

create or replace function public.claim_ownership(p_organization uuid)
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

  if not private.has_org_role(p_organization, array['chairperson', 'vice_chairperson', 'treasurer', 'vice_treasurer']::public.org_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  update public.organization_members
  set role = 'member', updated_at = now()
  where organization_id = p_organization and role = 'owner';

  update public.organization_members
  set role = 'owner', updated_at = now()
  where organization_id = p_organization and user_id = v_uid;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'ownership.claimed', 'organization', p_organization::text, jsonb_build_object('new_owner', v_uid));
end;
$$;

create or replace function public.set_register_privacy(
  p_organization uuid,
  p_mode text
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

  if not private.has_org_role(p_organization, array['owner', 'chairperson']::public.org_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_mode not in ('safe', 'full_transparency') then
    raise exception 'invalid privacy mode' using errcode = '22023';
  end if;

  update public.organizations
  set register_privacy = p_mode, updated_at = now()
  where id = p_organization;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'organization.register_privacy', 'organization', p_organization::text, jsonb_build_object('mode', p_mode));
end;
$$;

-- ---------------------------------------------------------------------------
-- Enforce "only the treasurer moves money": recreate the money RPCs.
-- ---------------------------------------------------------------------------

create or replace function public.open_cycle(
  p_organization uuid,
  p_starts_on date,
  p_due_on date,
  p_amount_minor bigint,
  p_ends_on date default null,
  p_sequence integer default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cycle uuid;
  v_sequence integer;
  v_members integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_sequence is null then
    select coalesce(max(c.sequence), 0) + 1
      into v_sequence
    from public.cycles c
    where c.organization_id = p_organization;
  else
    v_sequence := p_sequence;
  end if;

  if v_sequence is null or v_sequence < 1 then
    raise exception 'cycle sequence must be positive' using errcode = '22023';
  end if;

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'amount must be positive' using errcode = '22023';
  end if;

  if p_starts_on is null or p_due_on is null or p_due_on < p_starts_on then
    raise exception 'due date must be on or after the start date' using errcode = '22023';
  end if;

  insert into public.cycles (
    organization_id, sequence, starts_on, ends_on, due_on, amount_minor, created_by
  )
  values (p_organization, v_sequence, p_starts_on, p_ends_on, p_due_on, p_amount_minor, v_uid)
  returning id into v_cycle;

  insert into public.obligations (
    organization_id, member_id, cycle_id, amount_due_minor, due_on
  )
  select p_organization, m.id, v_cycle, p_amount_minor, p_due_on
  from public.organization_members m
  where m.organization_id = p_organization
    and m.status = 'active';

  get diagnostics v_members = row_count;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    p_organization, v_uid, 'cycle.opened', 'cycle', v_cycle::text,
    jsonb_build_object('sequence', v_sequence, 'amount_minor', p_amount_minor, 'members', v_members)
  );

  return v_cycle;
end;
$$;

create or replace function public.verify_payment(
  p_payment uuid,
  p_allocations jsonb default null
)
returns table (receipt_no text, entry_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_pay public.org_payments;
  v_remaining bigint;
  v_allocated bigint := 0;
  v_amount bigint;
  v_outstanding bigint;
  v_obligation uuid;
  v_due bigint;
  v_paid bigint;
  v_account text;
  v_lines jsonb;
  v_entry uuid;
  v_receipt text;
  v_alloc jsonb;
  v_row record;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select * into v_pay
  from public.org_payments
  where id = p_payment
  for update;

  if v_pay.id is null then
    raise exception 'payment not found' using errcode = '22023';
  end if;

  if not private.is_money_officer(v_pay.organization_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if v_pay.status <> 'submitted' then
    raise exception 'payment is not awaiting verification' using errcode = '22023';
  end if;

  v_remaining := v_pay.amount_minor;

  if p_allocations is not null then
    if jsonb_typeof(p_allocations) <> 'array' then
      raise exception 'allocations must be an array' using errcode = '22023';
    end if;

    for v_alloc in select * from jsonb_array_elements(p_allocations) loop
      v_obligation := nullif(v_alloc ->> 'obligation_id', '')::uuid;
      v_amount := (v_alloc ->> 'amount_minor')::bigint;

      if v_obligation is null or v_amount is null or v_amount <= 0 then
        raise exception 'invalid allocation' using errcode = '22023';
      end if;

      select o.amount_due_minor, coalesce((
        select sum(a.amount_minor) from public.payment_allocations a where a.obligation_id = o.id
      ), 0)
      into v_due, v_paid
      from public.obligations o
      where o.id = v_obligation
        and o.organization_id = v_pay.organization_id
        and o.member_id = v_pay.member_id
        and o.status = 'open';

      if v_due is null then
        raise exception 'obligation not found for this member' using errcode = '22023';
      end if;

      if v_amount > (v_due - v_paid) then
        raise exception 'allocation exceeds the outstanding amount' using errcode = '22023';
      end if;

      insert into public.payment_allocations (
        organization_id, payment_id, obligation_id, member_id, amount_minor
      )
      values (v_pay.organization_id, v_pay.id, v_obligation, v_pay.member_id, v_amount);

      v_allocated := v_allocated + v_amount;
      v_remaining := v_remaining - v_amount;

      if v_remaining < 0 then
        raise exception 'allocations exceed the payment amount' using errcode = '22023';
      end if;
    end loop;
  else
    for v_row in
      select o.id, o.amount_due_minor - coalesce((
        select sum(a.amount_minor) from public.payment_allocations a where a.obligation_id = o.id
      ), 0) as outstanding
      from public.obligations o
      where o.organization_id = v_pay.organization_id
        and o.member_id = v_pay.member_id
        and o.status = 'open'
      order by o.due_on, o.id
    loop
      exit when v_remaining <= 0;

      v_amount := least(v_row.outstanding, v_remaining);
      if v_amount > 0 then
        insert into public.payment_allocations (
          organization_id, payment_id, obligation_id, member_id, amount_minor
        )
        values (v_pay.organization_id, v_pay.id, v_row.id, v_pay.member_id, v_amount);

        v_allocated := v_allocated + v_amount;
        v_remaining := v_remaining - v_amount;
      end if;
    end loop;
  end if;

  update public.obligations o
  set status = 'paid'
  where o.organization_id = v_pay.organization_id
    and o.member_id = v_pay.member_id
    and o.status = 'open'
    and coalesce((
      select sum(a.amount_minor) from public.payment_allocations a where a.obligation_id = o.id
    ), 0) >= o.amount_due_minor;

  v_account := case v_pay.method when 'cash' then '1020' else '1010' end;

  v_lines := jsonb_build_array(
    jsonb_build_object(
      'account_code', v_account, 'debit_minor', v_pay.amount_minor, 'credit_minor', 0,
      'member_id', v_pay.member_id, 'payment_id', v_pay.id, 'memo', 'Contribution received'
    )
  );

  if v_allocated > 0 then
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object(
        'account_code', '2010', 'debit_minor', 0, 'credit_minor', v_allocated,
        'member_id', v_pay.member_id, 'payment_id', v_pay.id, 'memo', 'Member savings'
      )
    );
  end if;

  if v_remaining > 0 then
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object(
        'account_code', '2020', 'debit_minor', 0, 'credit_minor', v_remaining,
        'member_id', v_pay.member_id, 'payment_id', v_pay.id, 'memo', 'Member credit'
      )
    );
  end if;

  v_entry := private.post_entry(
    v_pay.organization_id,
    current_date,
    'Contribution verified',
    'org_payment',
    v_pay.id,
    'payment:' || v_pay.id::text,
    v_uid,
    v_lines
  );

  v_receipt := 'R-' || lpad(private.next_sequence(v_pay.organization_id, 'receipt')::text, 5, '0');

  update public.org_payments
  set status = 'verified', verified_by = v_uid, verified_at = now(), receipt_no = v_receipt
  where id = v_pay.id;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    v_pay.organization_id, v_uid, 'payment.verified', 'org_payment', v_pay.id::text,
    jsonb_build_object(
      'receipt_no', v_receipt,
      'amount_minor', v_pay.amount_minor,
      'allocated_minor', v_allocated,
      'credit_minor', v_remaining,
      'entry_id', v_entry
    )
  );

  return query select v_receipt, v_entry;
end;
$$;

create or replace function public.reject_payment(
  p_payment uuid,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_pay public.org_payments;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select * into v_pay from public.org_payments where id = p_payment for update;
  if v_pay.id is null then
    raise exception 'payment not found' using errcode = '22023';
  end if;

  if not private.is_money_officer(v_pay.organization_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if v_pay.status <> 'submitted' then
    raise exception 'payment is not awaiting verification' using errcode = '22023';
  end if;

  update public.org_payments
  set status = 'rejected',
      rejected_reason = nullif(btrim(coalesce(p_reason, '')), ''),
      verified_by = v_uid,
      verified_at = now()
  where id = v_pay.id;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    v_pay.organization_id, v_uid, 'payment.rejected', 'org_payment', v_pay.id::text,
    jsonb_build_object('reason', p_reason)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Recreate register RPCs with the committee gates.
-- ---------------------------------------------------------------------------

create or replace function public.add_member(
  p_organization uuid,
  p_name text,
  p_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_phone text := nullif(btrim(coalesce(p_phone, '')), '');
  v_member uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_member_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'member name must be 2 to 120 characters' using errcode = '22023';
  end if;

  if v_phone is not null and exists (
    select 1 from public.organization_members
    where organization_id = p_organization and phone = v_phone
  ) then
    raise exception 'a member with this phone number already exists' using errcode = '22023';
  end if;

  insert into public.organization_members (
    organization_id, user_id, display_name, phone, role, status, created_by
  )
  values (p_organization, null, v_name, v_phone, 'member', 'active', v_uid)
  returning id into v_member;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    p_organization, v_uid, 'member.added', 'organization_member', v_member::text,
    jsonb_build_object('name', v_name, 'phone', v_phone)
  );

  return v_member;
end;
$$;

create or replace function public.record_payment(
  p_organization uuid,
  p_member uuid,
  p_amount_minor bigint,
  p_method public.org_payment_method default 'cash',
  p_reference text default null
)
returns table (receipt_no text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_payment uuid;
  v_receipt text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'amount must be positive' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.organization_members
    where organization_id = p_organization and id = p_member and status = 'active'
  ) then
    raise exception 'member not found' using errcode = '22023';
  end if;

  insert into public.org_payments (
    organization_id, member_id, amount_minor, method, reference, status, recorded_by
  )
  values (
    p_organization, p_member, p_amount_minor, p_method,
    nullif(btrim(coalesce(p_reference, '')), ''), 'submitted', v_uid
  )
  returning id into v_payment;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    p_organization, v_uid, 'payment.recorded_on_behalf', 'org_payment', v_payment::text,
    jsonb_build_object('member_id', p_member, 'amount_minor', p_amount_minor, 'method', p_method)
  );

  select r.receipt_no into v_receipt
  from public.verify_payment(v_payment, null) r;

  return query select v_receipt;
end;
$$;

-- ---------------------------------------------------------------------------
-- Recreate the register with lines and privacy.
-- ---------------------------------------------------------------------------

drop function if exists public.member_register(uuid);
create or replace function public.member_register(p_organization uuid)
returns table (
  member_id uuid,
  display_name text,
  phone text,
  joined_at timestamptz,
  line_id uuid,
  line_name text,
  cycle_id uuid,
  cycle_sequence integer,
  due_on date,
  amount_due_minor bigint,
  status text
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

  select register_privacy into v_privacy from public.organizations where id = p_organization;

  return query
  with members as (
    select m.id, m.display_name, m.phone, m.joined_at, m.line_id, l.name as line_name
    from public.organization_members m
    left join public.lines l on l.id = m.line_id
    where m.organization_id = p_organization
      and m.status = 'active'
  ),
  cycles as (
    select c.id, c.sequence, c.due_on
    from public.cycles c
    where c.organization_id = p_organization
  ),
  paid as (
    select o.member_id, o.cycle_id, coalesce(sum(pa.amount_minor), 0) as paid_minor
    from public.obligations o
    left join public.payment_allocations pa on pa.obligation_id = o.id
    where o.organization_id = p_organization
    group by o.member_id, o.cycle_id
  )
  select
    m.id,
    m.display_name,
    m.phone,
    m.joined_at,
    m.line_id,
    m.line_name,
    c.id,
    c.sequence,
    c.due_on,
    o.amount_due_minor,
    case
      when c.id is null then null
      when o.id is null then 'not_joined'
      when coalesce(p.paid_minor, 0) >= o.amount_due_minor then 'paid'
      when c.due_on < current_date then 'default'
      else 'not_due'
    end as status
  from members m
  left join cycles c on true
  left join public.obligations o on o.member_id = m.id and o.cycle_id = c.id
  left join paid p on p.member_id = m.id and p.cycle_id = c.id
  where v_committee or v_privacy = 'full_transparency' or m.id = v_self
  order by m.display_name, c.sequence nulls first;
end;
$$;

-- ---------------------------------------------------------------------------
-- Bank details are money: treasurer only.
-- ---------------------------------------------------------------------------

drop policy if exists v2_deposits_insert_officer on public.deposit_channels;
create policy v2_deposits_insert_officer on public.deposit_channels
  for insert to authenticated
  with check (private.is_money_officer(organization_id));

drop policy if exists v2_deposits_update_officer on public.deposit_channels;
create policy v2_deposits_update_officer on public.deposit_channels
  for update to authenticated
  using (private.is_money_officer(organization_id))
  with check (private.is_money_officer(organization_id));

-- ---------------------------------------------------------------------------
-- Grants for the new governance RPCs.
-- ---------------------------------------------------------------------------

revoke all on function public.request_join(uuid) from public;
revoke all on function public.approve_join_request(uuid, uuid) from public;
revoke all on function public.reject_join_request(uuid, text) from public;
revoke all on function public.suspend_member(uuid, uuid) from public;
revoke all on function public.reinstate_member(uuid, uuid) from public;
revoke all on function public.assign_role(uuid, uuid, public.org_role) from public;
revoke all on function public.transfer_ownership(uuid, uuid) from public;
revoke all on function public.claim_ownership(uuid) from public;
revoke all on function public.set_register_privacy(uuid, text) from public;

grant execute on function public.request_join(uuid) to authenticated;
grant execute on function public.approve_join_request(uuid, uuid) to authenticated;
grant execute on function public.reject_join_request(uuid, text) to authenticated;
grant execute on function public.suspend_member(uuid, uuid) to authenticated;
grant execute on function public.reinstate_member(uuid, uuid) to authenticated;
grant execute on function public.assign_role(uuid, uuid, public.org_role) to authenticated;
grant execute on function public.transfer_ownership(uuid, uuid) to authenticated;
grant execute on function public.claim_ownership(uuid) to authenticated;
grant execute on function public.set_register_privacy(uuid, text) to authenticated;

grant execute on function public.request_join(uuid) to service_role;
grant execute on function public.approve_join_request(uuid, uuid) to service_role;
grant execute on function public.reject_join_request(uuid, text) to service_role;
grant execute on function public.suspend_member(uuid, uuid) to service_role;
grant execute on function public.reinstate_member(uuid, uuid) to service_role;
grant execute on function public.assign_role(uuid, uuid, public.org_role) to service_role;
grant execute on function public.transfer_ownership(uuid, uuid) to service_role;
grant execute on function public.claim_ownership(uuid) to service_role;
grant execute on function public.set_register_privacy(uuid, text) to service_role;
