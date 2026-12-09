-- Dabu v2 — bulk backdated import + slots guard for non-pool templates
--
-- 1. import_roster / import_payments load a paper register in bulk. Roster is a
--    member-officer action; payments are a money-officer action (keeps the role
--    split). Payments are idempotent via an optional client_ref.
-- 2. open_cycle only multiplies obligations by slots for contribution_pool; for
--    burial/funeral a member always owes one share.
--
-- Apply after 20261209070000_v2_anon_revoke.sql.

alter table public.org_payments
  add column if not exists client_ref text;

create unique index if not exists org_payments_client_ref_uniq
  on public.org_payments (organization_id, client_ref)
  where client_ref is not null;

create or replace function public.import_roster(
  p_organization uuid,
  p_roster jsonb
)
returns table (row_no integer, member_id uuid, ok boolean, message text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row record;
  v_name text;
  v_phone text;
  v_line uuid;
  v_joined date;
  v_slots integer;
  v_fee_enabled boolean;
  v_fee_minor bigint;
  v_member uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_member_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if not private.is_org_active(p_organization) then
    raise exception 'organization is not active' using errcode = '42501';
  end if;

  if jsonb_typeof(p_roster) <> 'array' then
    raise exception 'roster must be an array' using errcode = '22023';
  end if;

  select r.joining_fee_enabled, r.joining_fee_minor into v_fee_enabled, v_fee_minor
  from public.group_rules r where r.organization_id = p_organization;

  for v_row in
    select e as elem, ord from jsonb_array_elements(p_roster) with ordinality as t(e, ord)
  loop
    row_no := v_row.ord::integer;
    member_id := null;

    v_name := btrim(coalesce(v_row.elem ->> 'name', ''));
    v_phone := nullif(btrim(coalesce(v_row.elem ->> 'phone', '')), '');
    v_line := nullif(v_row.elem ->> 'line_id', '')::uuid;
    v_joined := nullif(v_row.elem ->> 'joined_on', '')::date;
    v_slots := coalesce((v_row.elem ->> 'slots')::integer, 1);
    if v_slots < 1 then v_slots := 1; end if;

    if char_length(v_name) < 2 then
      ok := false; message := 'missing name'; return next; continue;
    end if;

    if v_phone is not null and exists (
      select 1 from public.organization_members
      where organization_id = p_organization and phone = v_phone
    ) then
      ok := false; message := 'duplicate phone'; return next; continue;
    end if;

    insert into public.organization_members (
      organization_id, user_id, display_name, phone, role, status, joined_at, line_id, slots, joining_fee_due_minor, created_by
    )
    values (
      p_organization, null, v_name, v_phone, 'member', 'active',
      coalesce(v_joined, current_date)::timestamptz, v_line, v_slots,
      case when coalesce(v_fee_enabled, false) then coalesce(v_fee_minor, 0) else 0 end,
      v_uid
    )
    returning id into v_member;

    insert into public.obligations (organization_id, member_id, cycle_id, amount_due_minor, due_on)
    select p_organization, v_member, c.id,
           c.amount_minor * case when (select o2.template::text from public.organizations o2 where o2.id = p_organization) = 'contribution_pool' then v_slots else 1 end,
           c.due_on
    from public.cycles c
    where c.organization_id = p_organization
      and c.status = 'open'
      and coalesce(v_joined, current_date) <= c.starts_on;

    ok := true; member_id := v_member; message := 'imported'; return next;
  end loop;
end;
$$;

create or replace function public.import_payments(
  p_organization uuid,
  p_payments jsonb
)
returns table (row_no integer, receipt_no text, ok boolean, message text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row record;
  v_phone text;
  v_amount bigint;
  v_paid_on date;
  v_channel text;
  v_client_ref text;
  v_member uuid;
  v_pay uuid;
  v_receipt text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if not private.is_org_active(p_organization) then
    raise exception 'organization is not active' using errcode = '42501';
  end if;

  if jsonb_typeof(p_payments) <> 'array' then
    raise exception 'payments must be an array' using errcode = '22023';
  end if;

  for v_row in
    select e as elem, ord from jsonb_array_elements(p_payments) with ordinality as t(e, ord)
  loop
    row_no := v_row.ord::integer;
    receipt_no := null;

    v_phone := nullif(btrim(coalesce(v_row.elem ->> 'phone', '')), '');
    v_amount := (v_row.elem ->> 'amount_minor')::bigint;
    v_paid_on := nullif(v_row.elem ->> 'paid_on', '')::date;
    v_channel := coalesce(v_row.elem ->> 'channel', 'cash');
    v_client_ref := nullif(btrim(coalesce(v_row.elem ->> 'client_ref', '')), '');

    if v_channel not in ('cash', 'bank', 'mobile_money') then
      ok := false; message := 'invalid channel'; return next; continue;
    end if;

    if v_amount is null or v_amount <= 0 then
      ok := false; message := 'amount must be positive'; return next; continue;
    end if;

    if v_phone is null then
      ok := false; message := 'missing phone'; return next; continue;
    end if;

    select m.id into v_member
    from public.organization_members m
    where m.organization_id = p_organization and m.phone = v_phone;

    if v_member is null then
      ok := false; message := 'member not found for phone'; return next; continue;
    end if;

    if v_client_ref is not null and exists (
      select 1 from public.org_payments
      where organization_id = p_organization and client_ref = v_client_ref
    ) then
      ok := true; message := 'already imported'; return next; continue;
    end if;

    insert into public.org_payments (
      organization_id, member_id, amount_minor, method, status, recorded_by, client_ref
    )
    values (p_organization, v_member, v_amount, v_channel::public.org_payment_method, 'submitted', v_uid, v_client_ref)
    returning id into v_pay;

    select r.receipt_no into v_receipt
    from public.verify_payment(v_pay, null, coalesce(v_paid_on, current_date)) r;

    receipt_no := v_receipt;
    ok := true; message := 'imported'; return next;
  end loop;
end;
$$;

-- Slots only scale for contribution_pool; burial/funeral owe one share.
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
  v_template text;
  v_row record;
  v_credit bigint;
  v_draw bigint;
  v_lines jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select template::text into v_template from public.organizations where id = p_organization;

  if p_sequence is null then
    select coalesce(max(c.sequence), 0) + 1 into v_sequence
    from public.cycles c where c.organization_id = p_organization;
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
  select p_organization, m.id, v_cycle,
         p_amount_minor * case when v_template = 'contribution_pool' then m.slots else 1 end,
         p_due_on
  from public.organization_members m
  where m.organization_id = p_organization
    and m.status = 'active'
    and m.joined_at::date <= p_starts_on;

  get diagnostics v_members = row_count;

  for v_row in
    select o.id, o.member_id, o.amount_due_minor
    from public.obligations o
    where o.organization_id = p_organization and o.cycle_id = v_cycle and o.status = 'open'
  loop
    select coalesce(sum(l.credit_minor - l.debit_minor), 0) into v_credit
    from public.journal_lines l
    join public.accounts a on a.id = l.account_id
    where l.organization_id = p_organization and l.member_id = v_row.member_id and a.code = '2020';

    if v_credit > 0 then
      v_draw := least(v_credit, v_row.amount_due_minor);

      v_lines := jsonb_build_array(
        jsonb_build_object('account_code', '2020', 'debit_minor', v_draw, 'credit_minor', 0, 'member_id', v_row.member_id, 'obligation_id', v_row.id, 'memo', 'Advance credit applied'),
        jsonb_build_object('account_code', '2010', 'debit_minor', 0, 'credit_minor', v_draw, 'member_id', v_row.member_id, 'obligation_id', v_row.id, 'memo', 'Advance credit applied')
      );

      perform private.post_entry(
        p_organization, current_date, 'Advance credit applied', 'cycle', v_cycle,
        'advance:' || v_row.id::text, v_uid, v_lines
      );

      if v_draw >= v_row.amount_due_minor then
        update public.obligations set status = 'paid' where id = v_row.id;
      else
        update public.obligations set amount_due_minor = amount_due_minor - v_draw where id = v_row.id;
      end if;
    end if;
  end loop;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    p_organization, v_uid, 'cycle.opened', 'cycle', v_cycle::text,
    jsonb_build_object('sequence', v_sequence, 'amount_minor', p_amount_minor, 'members', v_members)
  );

  return v_cycle;
end;
$$;

revoke all on function public.import_roster(uuid, jsonb) from public;
revoke all on function public.import_payments(uuid, jsonb) from public;

grant execute on function public.import_roster(uuid, jsonb) to authenticated;
grant execute on function public.import_payments(uuid, jsonb) to authenticated;
grant execute on function public.import_roster(uuid, jsonb) to service_role;
grant execute on function public.import_payments(uuid, jsonb) to service_role;
