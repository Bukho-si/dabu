-- Dabu v2 — FIFO advances drawdown and member exit settlement
--
-- 1. open_cycle now draws down each member's advance credit (2020) to satisfy
--    the new obligation, marking it paid (or reducing it) so a member who
--    pre-paid never owes twice. FIFO allocation of incoming payments is
--    already enforced in verify_payment (obligations ordered by due_on).
-- 2. settle_member_exit archives a member (resigned / deceased / expelled)
--    without deleting them, pays out their dues, optionally offsets an
--    outstanding loan, and can open the funeral event for a death.
--
-- Apply after 20261208230000_v2_rules_statements.sql.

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
    and m.status = 'active';

  get diagnostics v_members = row_count;

  -- Draw down advance credit (2020) against the new obligations.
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

revoke all on function public.open_cycle(uuid, date, date, bigint, date, integer) from public;
revoke all on function public.settle_member_exit(uuid, uuid, text, boolean, boolean, text) from public;

grant execute on function public.open_cycle(uuid, date, date, bigint, date, integer) to authenticated;
grant execute on function public.settle_member_exit(uuid, uuid, text, boolean, boolean, text) to authenticated;

grant execute on function public.open_cycle(uuid, date, date, bigint, date, integer) to service_role;
grant execute on function public.settle_member_exit(uuid, uuid, text, boolean, boolean, text) to service_role;
