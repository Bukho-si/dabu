-- Dabu v2 — backdating (capture old records)
--
-- Officers can backdate money records: the journal entry carries the business
-- date while created_at still records when it was entered. Members join with a
-- historical date, and open_cycle only obligates members who had already joined
-- by the cycle's start (so late joiners read 🅾️, not ❌).
--
-- Apply after 20261208235000_v2_loan_module.sql.

-- verify_payment gains an optional entry date.
drop function if exists public.verify_payment(uuid, jsonb);
create or replace function public.verify_payment(
  p_payment uuid,
  p_allocations jsonb default null,
  p_entry_date date default null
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
    coalesce(p_entry_date, current_date),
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

-- record_payment gains an optional paid-on date (backfilled cash).
drop function if exists public.record_payment(uuid, uuid, bigint, public.org_payment_method, text);
create or replace function public.record_payment(
  p_organization uuid,
  p_member uuid,
  p_amount_minor bigint,
  p_method public.org_payment_method default 'cash',
  p_reference text default null,
  p_paid_on date default null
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
  from public.verify_payment(v_payment, null, p_paid_on) r;

  return query select v_receipt;
end;
$$;

-- record_funeral_contribution gains an optional paid-on date.
drop function if exists public.record_funeral_contribution(uuid, uuid, uuid, bigint, text, text, text);
create or replace function public.record_funeral_contribution(
  p_organization uuid,
  p_event uuid,
  p_member uuid,
  p_amount_minor bigint,
  p_channel text default 'cash',
  p_paid_by text default null,
  p_reference text default null,
  p_paid_on date default null
)
returns table (receipt_no text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_event public.funeral_events;
  v_contrib uuid;
  v_account text;
  v_lines jsonb;
  v_entry uuid;
  v_receipt text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_channel not in ('cash', 'bank', 'mobile_money') then
    raise exception 'invalid channel' using errcode = '22023';
  end if;

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'amount must be positive' using errcode = '22023';
  end if;

  select * into v_event
  from public.funeral_events
  where id = p_event and organization_id = p_organization
  for update;

  if v_event.id is null then
    raise exception 'event not found' using errcode = '22023';
  end if;

  if v_event.status <> 'collecting' then
    raise exception 'event is not collecting' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.organization_members
    where organization_id = p_organization and id = p_member and status = 'active'
  ) then
    raise exception 'member not found' using errcode = '22023';
  end if;

  insert into public.funeral_contributions (
    organization_id, event_id, member_id, amount_minor, channel, paid_by_name, reference, recorded_by
  )
  values (
    p_organization, p_event, p_member, p_amount_minor, p_channel,
    nullif(btrim(coalesce(p_paid_by, '')), ''),
    nullif(btrim(coalesce(p_reference, '')), ''), v_uid
  )
  returning id into v_contrib;

  v_account := case p_channel when 'cash' then '1020' else '1010' end;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', v_account, 'debit_minor', p_amount_minor, 'credit_minor', 0, 'member_id', p_member, 'event_id', p_event, 'memo', 'Funeral contribution'),
    jsonb_build_object('account_code', '2050', 'debit_minor', 0, 'credit_minor', p_amount_minor, 'member_id', p_member, 'event_id', p_event, 'memo', 'Funeral event held')
  );

  v_entry := private.post_entry(
    p_organization, coalesce(p_paid_on, current_date), 'Funeral contribution', 'funeral_event', p_event,
    'funeral_contribution:' || v_contrib::text, v_uid, v_lines
  );

  v_receipt := 'R-' || lpad(private.next_sequence(p_organization, 'receipt')::text, 5, '0');

  update public.funeral_contributions
  set receipt_no = v_receipt
  where id = v_contrib;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    p_organization, v_uid, 'funeral.contribution_recorded', 'funeral_contribution', v_contrib::text,
    jsonb_build_object('event_id', p_event, 'member_id', p_member, 'amount_minor', p_amount_minor, 'paid_by', p_paid_by, 'receipt_no', v_receipt)
  );

  return query select v_receipt;
end;
$$;

-- open_cycle only obligates members who had joined by the cycle's start date.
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
  select p_organization, m.id, v_cycle, p_amount_minor * m.slots, p_due_on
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

revoke all on function public.verify_payment(uuid, jsonb, date) from public;
revoke all on function public.record_payment(uuid, uuid, bigint, public.org_payment_method, text, date) from public;
revoke all on function public.record_funeral_contribution(uuid, uuid, uuid, bigint, text, text, text, date) from public;

grant execute on function public.verify_payment(uuid, jsonb, date) to authenticated;
grant execute on function public.record_payment(uuid, uuid, bigint, public.org_payment_method, text, date) to authenticated;
grant execute on function public.record_funeral_contribution(uuid, uuid, uuid, bigint, text, text, text, date) to authenticated;

grant execute on function public.verify_payment(uuid, jsonb, date) to service_role;
grant execute on function public.record_payment(uuid, uuid, bigint, public.org_payment_method, text, date) to service_role;
grant execute on function public.record_funeral_contribution(uuid, uuid, uuid, bigint, text, text, text, date) to service_role;
