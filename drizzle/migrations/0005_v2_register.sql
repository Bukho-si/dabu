-- Dabu v2 — burial society register (P4)
--
-- Turns the WhatsApp membership sheet into a live register:
--   add_member      — treasurer adds a member by name/phone, no login required
--   record_payment  — officer records cash on behalf of a member, verified+posted
--   member_register — per member per cycle status: paid / default / not_due / not_joined
--
-- Status meaning matches the real sheet:
--   paid       -> obligation fully settled (✅)
--   default    -> obligation past due and unpaid (❌)
--   not_joined -> member had no obligation that cycle, joined later (🅾️)
--   not_due    -> obligation open but not yet due
--
-- Apply after 20261207110000_v2_platform.sql.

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

  if not private.has_org_role(p_organization, array['owner', 'treasurer']::public.org_role[]) then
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

  if not private.has_org_role(p_organization, array['owner', 'treasurer']::public.org_role[]) then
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

create or replace function public.member_register(p_organization uuid)
returns table (
  member_id uuid,
  display_name text,
  phone text,
  joined_at timestamptz,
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
begin
  if not private.is_org_member(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  with members as (
    select m.id, m.display_name, m.phone, m.joined_at
    from public.organization_members m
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
    c.id,
    c.sequence,
    c.due_on,
    o.amount_due_minor,
    case
      when o.id is null then 'not_joined'
      when coalesce(p.paid_minor, 0) >= o.amount_due_minor then 'paid'
      when c.due_on < current_date then 'default'
      else 'not_due'
    end as status
  from members m
  cross join cycles c
  left join public.obligations o on o.member_id = m.id and o.cycle_id = c.id
  left join paid p on p.member_id = m.id and p.cycle_id = c.id
  order by m.display_name, c.sequence;
end;
$$;

revoke all on function public.add_member(uuid, text, text) from public;
revoke all on function public.record_payment(uuid, uuid, bigint, public.org_payment_method, text) from public;
revoke all on function public.member_register(uuid) from public;

grant execute on function public.add_member(uuid, text, text) to authenticated;
grant execute on function public.record_payment(uuid, uuid, bigint, public.org_payment_method, text) to authenticated;
grant execute on function public.member_register(uuid) to authenticated;

grant execute on function public.add_member(uuid, text, text) to service_role;
grant execute on function public.record_payment(uuid, uuid, bigint, public.org_payment_method, text) to service_role;
grant execute on function public.member_register(uuid) to service_role;
