-- Dabu v2 — credit tiers and profit distribution
--
-- 1. member_credit_tier — auto-computed from repayment history (Standard /
--    Silver / Gold); scales the borrowing cap.
-- 2. issue_loan applies the tier multiplier to the group's max_loan_pct_bps.
-- 3. distribute_profit — splits realised profit (interest + penalties + bank
--    interest) slot-weighted among profit-share-eligible members.
--
-- Apply after 20261217010000_v2_settlement_actions.sql.

create or replace function public.member_credit_tier(p_organization uuid, p_member uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_on_time integer;
  v_has_default boolean;
  v_months integer;
begin
  if not private.is_org_member(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if not (private.is_committee(p_organization)
          or private.my_membership_id(p_organization) = p_member) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select count(*) into v_on_time
  from public.org_loans
  where organization_id = p_organization and member_id = p_member and status in ('repaid', 'settled');

  select exists (
    select 1 from public.org_loans
    where organization_id = p_organization and member_id = p_member and status in ('defaulted', 'written_off')
  ) into v_has_default;

  select greatest(0, extract(year from age(current_date, m.joined_at::date))::integer * 12
                   + extract(month from age(current_date, m.joined_at::date))::integer)
    into v_months
  from public.organization_members m
  where m.organization_id = p_organization and m.id = p_member;

  if v_on_time >= 3 and not v_has_default and v_months >= 6 then
    return 'gold';
  end if;

  if v_on_time >= 1 and not v_has_default then
    return 'silver';
  end if;

  return 'standard';
end;
$$;

-- issue_loan: apply the tier multiplier to the borrowing cap.
create or replace function public.issue_loan(
  p_organization uuid,
  p_member uuid,
  p_principal_minor bigint,
  p_interest_rate_bps integer,
  p_due_on date,
  p_channel text default 'cash'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_loan uuid;
  v_interest bigint;
  v_account text;
  v_lines jsonb;
  v_pct integer;
  v_term integer;
  v_pool bigint;
  v_tier text;
  v_mult integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_money_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_principal_minor is null or p_principal_minor <= 0 then
    raise exception 'principal must be positive' using errcode = '22023';
  end if;

  if p_interest_rate_bps is null or p_interest_rate_bps < 0 then
    raise exception 'interest rate must not be negative' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.organization_members
    where organization_id = p_organization and id = p_member and status = 'active'
  ) then
    raise exception 'member not found' using errcode = '22023';
  end if;

  select r.max_loan_pct_bps, r.max_loan_term_days into v_pct, v_term
  from public.group_rules r where r.organization_id = p_organization;

  if v_term is not null and v_term > 0 and (p_due_on - current_date) > v_term then
    raise exception 'loan term exceeds the group limit' using errcode = '22023';
  end if;

  v_tier := public.member_credit_tier(p_organization, p_member);
  v_mult := case v_tier when 'gold' then 20 when 'silver' then 15 else 10 end;

  if v_pct is not null and v_pct > 0 then
    select coalesce(sum(l.credit_minor - l.debit_minor), 0)
      into v_pool
    from public.journal_lines l
    join public.accounts a on a.id = l.account_id
    where l.organization_id = p_organization and a.code = '2010';

    if p_principal_minor > (v_pool * v_pct * v_mult) / 100000 then
      raise exception 'principal exceeds the group borrowing limit' using errcode = '22023';
    end if;
  end if;

  v_interest := (p_principal_minor * p_interest_rate_bps) / 10000;

  insert into public.org_loans (
    organization_id, member_id, principal_minor, interest_rate_bps, total_interest_minor, due_on, created_by
  )
  values (p_organization, p_member, p_principal_minor, p_interest_rate_bps, v_interest, p_due_on, v_uid)
  returning id into v_loan;

  v_account := case p_channel when 'cash' then '1020' else '1010' end;

  v_lines := jsonb_build_array(
    jsonb_build_object('account_code', '1300', 'debit_minor', p_principal_minor, 'credit_minor', 0, 'member_id', p_member, 'memo', 'Loan issued'),
    jsonb_build_object('account_code', v_account, 'debit_minor', 0, 'credit_minor', p_principal_minor, 'member_id', p_member, 'memo', 'Loan disbursed')
  );

  perform private.post_entry(
    p_organization, current_date, 'Loan issued', 'loan', v_loan,
    'loan_issue:' || v_loan::text, v_uid, v_lines
  );

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'loan.issued', 'org_loan', v_loan::text,
          jsonb_build_object('member_id', p_member, 'principal_minor', p_principal_minor, 'interest_minor', v_interest, 'tier', v_tier));

  return v_loan;
end;
$$;

create or replace function public.distribute_profit(p_organization uuid)
returns table (distributed_minor bigint, member_count integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_interest bigint;
  v_penalty bigint;
  v_bank bigint;
  v_profit bigint;
  v_total_weight bigint := 0;
  v_lines jsonb := jsonb_build_array();
  v_count integer := 0;
  v_remainder bigint;
  v_row record;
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

  select coalesce(sum(l.credit_minor - l.debit_minor), 0) into v_interest
  from public.journal_lines l join public.accounts a on a.id = l.account_id
  where l.organization_id = p_organization and a.code = '4010';

  select coalesce(sum(l.credit_minor - l.debit_minor), 0) into v_penalty
  from public.journal_lines l join public.accounts a on a.id = l.account_id
  where l.organization_id = p_organization and a.code = '4020';

  select coalesce(sum(l.credit_minor - l.debit_minor), 0) into v_bank
  from public.journal_lines l join public.accounts a on a.id = l.account_id
  where l.organization_id = p_organization and a.code = '4040';

  v_profit := v_interest + v_penalty + v_bank;

  if v_profit <= 0 then
    raise exception 'no profit to distribute' using errcode = '22023';
  end if;

  select coalesce(sum(t.w), 0) into v_total_weight
  from (
    select coalesce(sum(o.amount_due_minor / c.amount_minor), 0) as w
    from public.organization_members m
    join public.obligations o on o.member_id = m.id and o.organization_id = m.organization_id
    join public.cycles c on c.id = o.cycle_id
    where m.organization_id = p_organization and m.profit_share_eligible and m.status in ('active', 'suspended')
    group by m.id
  ) t;

  if v_total_weight <= 0 then
    raise exception 'no eligible members' using errcode = '22023';
  end if;

  create temp table _shares (member_id uuid primary key, share bigint) on commit drop;

  insert into _shares (member_id, share)
  select t.member_id, (v_profit * t.w) / v_total_weight
  from (
    select m.id as member_id, coalesce(sum(o.amount_due_minor / c.amount_minor), 0) as w
    from public.organization_members m
    join public.obligations o on o.member_id = m.id and o.organization_id = m.organization_id
    join public.cycles c on c.id = o.cycle_id
    where m.organization_id = p_organization and m.profit_share_eligible and m.status in ('active', 'suspended')
    group by m.id
  ) t;

  update _shares
  set share = share + (v_profit - (select coalesce(sum(share), 0) from _shares))
  where member_id = (select member_id from _shares order by share desc limit 1);

  for v_row in select * from _shares where share > 0 loop
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object('account_code', '2010', 'debit_minor', 0, 'credit_minor', v_row.share, 'member_id', v_row.member_id, 'memo', 'Profit share')
    );
    v_count := v_count + 1;
  end loop;

  if v_interest > 0 then
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object('account_code', '4010', 'debit_minor', v_interest, 'credit_minor', 0, 'memo', 'Profit distributed')
    );
  end if;
  if v_penalty > 0 then
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object('account_code', '4020', 'debit_minor', v_penalty, 'credit_minor', 0, 'memo', 'Profit distributed')
    );
  end if;
  if v_bank > 0 then
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object('account_code', '4040', 'debit_minor', v_bank, 'credit_minor', 0, 'memo', 'Profit distributed')
    );
  end if;

  perform private.post_entry(
    p_organization, current_date, 'Profit distributed', 'distribution', null,
    'profit_dist:' || gen_random_uuid()::text, v_uid, v_lines
  );

  drop table _shares;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'profit.distributed', 'organization', p_organization::text,
          jsonb_build_object('total_minor', v_profit, 'member_count', v_count));

  distributed_minor := v_profit;
  member_count := v_count;
  return next;
end;
$$;

revoke all on function public.member_credit_tier(uuid, uuid) from public;
revoke all on function public.issue_loan(uuid, uuid, bigint, integer, date, text) from public;
revoke all on function public.distribute_profit(uuid) from public;

grant execute on function public.member_credit_tier(uuid, uuid) to authenticated;
grant execute on function public.issue_loan(uuid, uuid, bigint, integer, date, text) to authenticated;
grant execute on function public.distribute_profit(uuid) to authenticated;

grant execute on function public.member_credit_tier(uuid, uuid) to service_role;
grant execute on function public.issue_loan(uuid, uuid, bigint, integer, date, text) to service_role;
grant execute on function public.distribute_profit(uuid) to service_role;
