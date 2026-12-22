-- Dabu v2 — register history import (paper register backfill)
--
-- Backfills a historical paper membership register (name + surname + weekly
-- ticks) into the real ledger so the treasurer's register reads exactly like
-- the paper sheet. Once imported, the live ledger takes over.
--
-- Tick encoding in p_register JSON: P = paid (✅), D = default (❌),
-- N = not-yet-joined (🅾️). Each member's `aligned` string is right-aligned to
-- the longest history so the last character is the most recent week.
--
-- Apply after 20261217040000_v2_bank_reconciliation.sql.

create or replace function public.import_register_history(
  p_organization uuid,
  p_register jsonb,
  p_cycle_amount_minor bigint,
  p_first_cycle_date date
)
returns table (members_imported integer, cycles_created integer, payments_created integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_line jsonb;
  v_member jsonb;
  v_line_id uuid;
  v_member_id uuid;
  v_cycle_id uuid;
  v_obligation_id uuid;
  v_payment_id uuid;
  v_cycle_count integer;
  v_i integer;
  v_first_join integer;
  v_tick text;
  v_lines jsonb;
  v_members_imported integer := 0;
  v_payments_created integer := 0;
  v_cycle_ids uuid[] := array[]::uuid[];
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

  if p_cycle_amount_minor is null or p_cycle_amount_minor <= 0 then
    raise exception 'cycle amount must be positive' using errcode = '22023';
  end if;

  if exists (select 1 from public.cycles where organization_id = p_organization) then
    raise exception 'register already imported for this group' using errcode = '22023';
  end if;

  select max(length(m ->> 'aligned')) into v_cycle_count
  from jsonb_array_elements(p_register -> 'lines') l,
       jsonb_array_elements(l -> 'members') m;

  if v_cycle_count is null or v_cycle_count < 1 then
    raise exception 'register has no members' using errcode = '22023';
  end if;

  -- 1. Cycles (oldest first).
  for v_i in 0 .. v_cycle_count - 1 loop
    insert into public.cycles (organization_id, sequence, starts_on, due_on, amount_minor, status, created_by)
    values (p_organization, v_i + 1, p_first_cycle_date + v_i * 7, p_first_cycle_date + v_i * 7, p_cycle_amount_minor, 'open', v_uid)
    returning id into v_cycle_id;
    v_cycle_ids := v_cycle_ids || v_cycle_id;
  end loop;

  -- 2. Lines and members.
  for v_line in select value from jsonb_array_elements(p_register -> 'lines') loop
    insert into public.lines (organization_id, name, created_by)
    values (p_organization, nullif(btrim(v_line.value ->> 'name'), ''), v_uid)
    on conflict (organization_id, name) do update set name = excluded.name
    returning id into v_line_id;

    for v_member in select value from jsonb_array_elements(v_line.value -> 'members') loop
      -- joined_at = the first week that is not 'N'.
      v_first_join := null;
      for v_i in 0 .. v_cycle_count - 1 loop
        v_tick := substr(coalesce(v_member.value ->> 'aligned', ''), v_i + 1, 1);
        if v_tick <> 'N' and v_tick <> '' then
          v_first_join := v_i;
          exit;
        end if;
      end loop;

      insert into public.organization_members (organization_id, display_name, role, status, joined_at, line_id, created_by)
      values (
        p_organization,
        nullif(btrim(v_member.value ->> 'name'), ''),
        'member', 'active',
        case when v_first_join is not null then (p_first_cycle_date + v_first_join * 7)::timestamptz else now() end,
        v_line_id, v_uid
      )
      returning id into v_member_id;

      v_members_imported := v_members_imported + 1;

      for v_i in 0 .. v_cycle_count - 1 loop
        v_tick := substr(coalesce(v_member.value ->> 'aligned', ''), v_i + 1, 1);
        if v_tick = 'N' or v_tick = '' then
          continue;
        end if;

        insert into public.obligations (organization_id, member_id, cycle_id, amount_due_minor, due_on, status)
        values (p_organization, v_member_id, v_cycle_ids[v_i + 1], p_cycle_amount_minor,
                p_first_cycle_date + v_i * 7, case when v_tick = 'P' then 'paid' else 'open' end)
        returning id into v_obligation_id;

        if v_tick = 'P' then
          insert into public.org_payments (organization_id, member_id, amount_minor, method, status, recorded_by, verified_by, verified_at)
          values (p_organization, v_member_id, p_cycle_amount_minor, 'cash', 'verified', v_uid, v_uid, now())
          returning id into v_payment_id;

          insert into public.payment_allocations (organization_id, payment_id, obligation_id, member_id, amount_minor)
          values (p_organization, v_payment_id, v_obligation_id, v_member_id, p_cycle_amount_minor);

          v_lines := jsonb_build_array(
            jsonb_build_object('account_code', '1020', 'debit_minor', p_cycle_amount_minor, 'credit_minor', 0, 'member_id', v_member_id, 'memo', 'Backfilled contribution'),
            jsonb_build_object('account_code', '2010', 'debit_minor', 0, 'credit_minor', p_cycle_amount_minor, 'member_id', v_member_id, 'memo', 'Backfilled savings')
          );

          perform private.post_entry(
            p_organization, p_first_cycle_date + v_i * 7, 'Register backfill', 'register_import', null,
            'regimport:' || v_member_id::text || ':' || v_i::text, v_uid, v_lines
          );

          v_payments_created := v_payments_created + 1;
        end if;
      end loop;
    end loop;
  end loop;

  members_imported := v_members_imported;
  cycles_created := v_cycle_count;
  payments_created := v_payments_created;
  return next;
end;
$$;

revoke all on function public.import_register_history(uuid, jsonb, bigint, date) from public;
grant execute on function public.import_register_history(uuid, jsonb, bigint, date) to authenticated;
grant execute on function public.import_register_history(uuid, jsonb, bigint, date) to service_role;
