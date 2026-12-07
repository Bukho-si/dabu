-- Dabu v2 — contributions pool (P2)
--
-- Cycles, obligations, payments, allocations and the RPCs that open a cycle,
-- submit a payment and verify it into the ledger.
--
-- Legacy tables already use the names `payments` and the enums `payment_status`
-- / `payment_method`, so everything here is prefixed `org_` to avoid collisions.
-- Additive only; apply after 20261207090000_v2_ledger.sql.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_type where typname = 'org_cycle_status') then
    create type public.org_cycle_status as enum ('open', 'closed');
  end if;
  if not exists (select 1 from pg_type where typname = 'org_obligation_status') then
    create type public.org_obligation_status as enum ('open', 'paid', 'waived');
  end if;
  if not exists (select 1 from pg_type where typname = 'org_payment_method') then
    create type public.org_payment_method as enum ('bank', 'mobile_money', 'cash');
  end if;
  if not exists (select 1 from pg_type where typname = 'org_payment_status') then
    create type public.org_payment_status as enum ('submitted', 'verified', 'rejected');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.cycles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  sequence integer not null check (sequence >= 1),
  starts_on date not null,
  ends_on date,
  due_on date not null,
  amount_minor bigint not null check (amount_minor > 0),
  status public.org_cycle_status not null default 'open',
  created_by uuid not null,
  created_at timestamptz not null default now(),
  unique (organization_id, sequence),
  unique (organization_id, id)
);

create table if not exists public.obligations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  member_id uuid not null,
  cycle_id uuid not null,
  amount_due_minor bigint not null check (amount_due_minor > 0),
  due_on date not null,
  status public.org_obligation_status not null default 'open',
  created_at timestamptz not null default now(),
  unique (organization_id, member_id, cycle_id),
  unique (organization_id, id),
  foreign key (organization_id, member_id) references public.organization_members (organization_id, id),
  foreign key (organization_id, cycle_id) references public.cycles (organization_id, id)
);

create table if not exists public.org_payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  member_id uuid not null,
  payer_name text,
  amount_minor bigint not null check (amount_minor > 0),
  method public.org_payment_method not null,
  reference text,
  proof_path text,
  status public.org_payment_status not null default 'submitted',
  receipt_no text,
  recorded_by uuid,
  verified_by uuid,
  verified_at timestamptz,
  rejected_reason text,
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, member_id) references public.organization_members (organization_id, id)
);

create table if not exists public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  payment_id uuid not null,
  obligation_id uuid not null,
  member_id uuid not null,
  amount_minor bigint not null check (amount_minor > 0),
  created_at timestamptz not null default now(),
  unique (organization_id, payment_id, obligation_id),
  unique (organization_id, id),
  foreign key (organization_id, payment_id) references public.org_payments (organization_id, id) on delete cascade,
  foreign key (organization_id, obligation_id) references public.obligations (organization_id, id),
  foreign key (organization_id, member_id) references public.organization_members (organization_id, id)
);

alter table public.journal_lines
  drop constraint if exists journal_lines_payment_fk;
alter table public.journal_lines
  add constraint journal_lines_payment_fk
  foreign key (organization_id, payment_id) references public.org_payments (organization_id, id);

alter table public.journal_lines
  drop constraint if exists journal_lines_obligation_fk;
alter table public.journal_lines
  add constraint journal_lines_obligation_fk
  foreign key (organization_id, obligation_id) references public.obligations (organization_id, id);

create index if not exists obligations_member_idx
  on public.obligations (organization_id, member_id, status, due_on);
create index if not exists org_payments_member_idx
  on public.org_payments (organization_id, member_id, status, created_at desc);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.cycles enable row level security;
alter table public.obligations enable row level security;
alter table public.org_payments enable row level security;
alter table public.payment_allocations enable row level security;

drop policy if exists v2_cycles_select_member on public.cycles;
create policy v2_cycles_select_member on public.cycles
  for select to authenticated
  using (private.is_org_member(organization_id));

drop policy if exists v2_obligations_select on public.obligations;
create policy v2_obligations_select on public.obligations
  for select to authenticated
  using (
    member_id = private.my_membership_id(organization_id)
    or private.has_org_role(organization_id, array['owner', 'treasurer', 'verifier']::public.org_role[])
  );

drop policy if exists v2_payments_select on public.org_payments;
create policy v2_payments_select on public.org_payments
  for select to authenticated
  using (
    member_id = private.my_membership_id(organization_id)
    or private.has_org_role(organization_id, array['owner', 'treasurer', 'verifier']::public.org_role[])
  );

drop policy if exists v2_allocations_select on public.payment_allocations;
create policy v2_allocations_select on public.payment_allocations
  for select to authenticated
  using (
    member_id = private.my_membership_id(organization_id)
    or private.has_org_role(organization_id, array['owner', 'treasurer', 'verifier']::public.org_role[])
  );

revoke all on public.cycles, public.obligations, public.org_payments, public.payment_allocations
  from anon, authenticated;

grant select on public.cycles to authenticated;
grant select on public.obligations to authenticated;
grant select on public.org_payments to authenticated;
grant select on public.payment_allocations to authenticated;

grant all on public.cycles, public.obligations, public.org_payments, public.payment_allocations
  to service_role;

-- ---------------------------------------------------------------------------
-- RPC: open a cycle and raise obligations for every active member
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

  if not private.has_org_role(p_organization, array['owner', 'treasurer']::public.org_role[]) then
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

-- ---------------------------------------------------------------------------
-- RPC: member submits a payment for verification
-- ---------------------------------------------------------------------------

create or replace function public.submit_payment(
  p_organization uuid,
  p_amount_minor bigint,
  p_method public.org_payment_method,
  p_reference text default null,
  p_proof_path text default null,
  p_payer_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_member uuid;
  v_payment uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  v_member := private.my_membership_id(p_organization);
  if v_member is null then
    raise exception 'not a member of this organisation' using errcode = '42501';
  end if;

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'amount must be positive' using errcode = '22023';
  end if;

  insert into public.org_payments (
    organization_id, member_id, payer_name, amount_minor, method, reference, proof_path, recorded_by
  )
  values (
    p_organization, v_member, nullif(btrim(coalesce(p_payer_name, '')), ''),
    p_amount_minor, p_method, nullif(btrim(coalesce(p_reference, '')), ''),
    nullif(btrim(coalesce(p_proof_path, '')), ''), v_uid
  )
  returning id into v_payment;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (
    p_organization, v_uid, 'payment.submitted', 'org_payment', v_payment::text,
    jsonb_build_object('amount_minor', p_amount_minor, 'method', p_method)
  );

  return v_payment;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: officer verifies a payment, allocates it and posts the ledger entry
-- ---------------------------------------------------------------------------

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

  if not private.has_org_role(v_pay.organization_id, array['owner', 'treasurer', 'verifier']::public.org_role[]) then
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

-- ---------------------------------------------------------------------------
-- RPC: reject a payment (no posting, no allocation)
-- ---------------------------------------------------------------------------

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

  if not private.has_org_role(v_pay.organization_id, array['owner', 'treasurer', 'verifier']::public.org_role[]) then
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

revoke all on function public.open_cycle(uuid, date, date, bigint, date, integer) from public;
revoke all on function public.submit_payment(uuid, bigint, public.org_payment_method, text, text, text) from public;
revoke all on function public.verify_payment(uuid, jsonb) from public;
revoke all on function public.reject_payment(uuid, text) from public;

grant execute on function public.open_cycle(uuid, date, date, bigint, date, integer) to authenticated;
grant execute on function public.submit_payment(uuid, bigint, public.org_payment_method, text, text, text) to authenticated;
grant execute on function public.verify_payment(uuid, jsonb) to authenticated;
grant execute on function public.reject_payment(uuid, text) to authenticated;

grant execute on function public.open_cycle(uuid, date, date, bigint, date, integer) to service_role;
grant execute on function public.submit_payment(uuid, bigint, public.org_payment_method, text, text, text) to service_role;
grant execute on function public.verify_payment(uuid, jsonb) to service_role;
grant execute on function public.reject_payment(uuid, text) to service_role;
