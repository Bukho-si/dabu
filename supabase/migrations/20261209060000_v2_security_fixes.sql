-- Dabu v2 — security fixes: access-management gating, suspension completeness,
-- and role-change concurrency
--
-- 1. Operator access-management (grant/review/revoke) is owner-only with a
--    no-owner bootstrap; support/operator can no longer manage operators, and
--    the sole owner cannot be revoked.
-- 2. settle_member_exit and the membership writes (suspend/reinstate/assign/
--    transfer) require the organisation to be active.
-- 3. set_operator_role serializes concurrent role changes with a table lock.
--
-- Apply after 20261209050000_v2_operator_hub.sql.

create or replace function private.can_manage_operators()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (select 1 from public.platform_operators where user_id = auth.uid() and operator_role = 'owner')
    or (
      not exists (select 1 from public.platform_operators where operator_role = 'owner')
      and private.is_platform_operator()
    );
$$;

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

  if not private.can_manage_operators() then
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

  if not private.can_manage_operators() then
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

  if not private.can_manage_operators() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_user = v_uid then
    raise exception 'you cannot revoke your own operator access' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.platform_operators
    where user_id = p_user and operator_role = 'owner'
      and (select count(*) from public.platform_operators where operator_role = 'owner') = 1
  ) then
    raise exception 'cannot revoke the last owner' using errcode = '22023';
  end if;

  delete from public.platform_operators where user_id = p_user;

  insert into public.audit_events (actor_user_id, action, entity, entity_id, after)
  values (v_uid, 'platform.revoke_operator', 'platform_operator', p_user::text, jsonb_build_object('user_id', p_user));
end;
$$;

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

  -- Serialize concurrent role changes so first-owner and last-owner checks
  -- cannot race.
  lock table public.platform_operators in exclusive mode;

  select exists (select 1 from public.platform_operators
    where user_id = auth.uid() and operator_role = 'owner') into v_caller_is_owner;
  select exists (select 1 from public.platform_operators
    where operator_role = 'owner') into v_has_owner;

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

-- settle_member_exit: require an active organisation for both branches.
create or replace function public.settle_member_exit(
  p_organization uuid,
  p_member uuid,
  p_reason text,
  p_offset_loan boolean default false,
  p_open_funeral_event boolean default false,
  p_channel text default 'cash'
)
returns table (payout_minor bigint, receipt_no text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_member public.organization_members;
  v_savings bigint := 0;
  v_principal bigint := 0;
  v_interest bigint := 0;
  v_payout bigint := 0;
  v_account text;
  v_lines jsonb;
  v_benefit bigint := 0;
  v_receipt text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_org_active(p_organization) then
    raise exception 'organization is not active' using errcode = '42501';
  end if;

  if not (private.is_money_officer(p_organization)
          or private.has_org_role(p_organization, array['owner']::public.org_role[])) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_reason not in ('resigned', 'deceased', 'expelled') then
    raise exception 'invalid exit reason' using errcode = '22023';
  end if;

  select * into v_member
  from public.organization_members
  where organization_id = p_organization and id = p_member
    and status in ('active', 'suspended');

  if v_member.id is null then
    raise exception 'member not found' using errcode = '22023';
  end if;

  select coalesce(sum(l.credit_minor - l.debit_minor), 0) into v_savings
  from public.journal_lines l
  join public.accounts a on a.id = l.account_id
  where l.organization_id = p_organization and l.member_id = p_member and a.code = '2010';

  select coalesce(sum(l.principal_minor - l.repaid_principal_minor), 0),
         coalesce(sum(l.total_interest_minor - l.repaid_interest_minor), 0)
  into v_principal, v_interest
  from public.org_loans l
  where l.organization_id = p_organization and l.member_id = p_member and l.status = 'active';

  if p_offset_loan then
    if v_savings < (v_principal + v_interest) then
      raise exception 'loan exceeds savings; cannot offset' using errcode = '22023';
    end if;
    v_payout := v_savings - v_principal - v_interest;
  else
    v_payout := v_savings;
  end if;

  if v_savings > 0 or v_principal > 0 or v_interest > 0 then
    v_account := case p_channel when 'cash' then '1020' else '1010' end;

    v_lines := jsonb_build_array(
      jsonb_build_object('account_code', '2010', 'debit_minor', v_savings, 'credit_minor', 0, 'member_id', p_member, 'memo', 'Member settlement')
    );

    if p_offset_loan then
      if v_principal > 0 then
        v_lines := v_lines || jsonb_build_array(
          jsonb_build_object('account_code', '1300', 'debit_minor', 0, 'credit_minor', v_principal, 'member_id', p_member, 'memo', 'Loan principal offset')
        );
      end if;
      if v_interest > 0 then
        v_lines := v_lines || jsonb_build_array(
          jsonb_build_object('account_code', '4010', 'debit_minor', 0, 'credit_minor', v_interest, 'member_id', p_member, 'memo', 'Loan interest offset')
        );
      end if;
    end if;

    if v_payout > 0 then
      v_lines := v_lines || jsonb_build_array(
        jsonb_build_object('account_code', v_account, 'debit_minor', 0, 'credit_minor', v_payout, 'member_id', p_member, 'memo', 'Final payout')
      );
    end if;

    perform private.post_entry(
      p_organization, current_date, 'Member exit settlement', 'member_exit', p_member,
      'exit:' || p_member::text, v_uid, v_lines
    );
  end if;

  if p_offset_loan then
    update public.org_loans
    set status = 'repaid',
        repaid_principal_minor = principal_minor,
        repaid_interest_minor = total_interest_minor,
        updated_at = now()
    where organization_id = p_organization and member_id = p_member and status = 'active';
  end if;

  update public.organization_members
  set status = p_reason::public.org_member_status, user_id = null, updated_at = now()
  where organization_id = p_organization and id = p_member;

  if p_open_funeral_event and p_reason = 'deceased' then
    select coalesce(r.funeral_benefit_minor, 0) into v_benefit
    from public.group_rules r where r.organization_id = p_organization;

    if v_benefit > 0 then
      perform public.open_funeral_event(
        p_organization, 'Funeral: ' || v_member.display_name, v_member.display_name, v_benefit
      );
    end if;
  end if;

  v_receipt := 'R-' || lpad(private.next_sequence(p_organization, 'receipt')::text, 5, '0');

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'member.settled_exit', 'organization_member', p_member::text,
          jsonb_build_object('reason', p_reason, 'payout_minor', v_payout, 'offset_loan', p_offset_loan, 'receipt_no', v_receipt));

  payout_minor := v_payout;
  receipt_no := v_receipt;
  return next;
end;
$$;

-- Membership writes require an active organisation.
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

  if not private.is_org_active(p_organization) then
    raise exception 'organization is not active' using errcode = '42501';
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

  if not private.is_org_active(p_organization) then
    raise exception 'organization is not active' using errcode = '42501';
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

  if not private.is_org_active(p_organization) then
    raise exception 'organization is not active' using errcode = '42501';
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

  if not private.is_org_active(p_organization) then
    raise exception 'organization is not active' using errcode = '42501';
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

revoke all on function private.can_manage_operators() from public;
grant execute on function private.can_manage_operators() to authenticated;
grant execute on function private.can_manage_operators() to service_role;
