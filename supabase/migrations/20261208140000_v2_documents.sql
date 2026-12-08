-- Dabu v2 — group documents and rules (constitution, village rules)
--
-- Each group holds its own constitution / rules / notices, versioned and
-- downloadable, shared by both modules (village funeral + burial society).
-- Structured contribution rules are stored separately so the software can
-- enforce them (cycle frequency, amount, due day, grace, penalty, benefit).
--
-- Apply after 20261208120000_v2_onboarding.sql.

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  kind text not null check (kind in ('constitution', 'rules', 'notice')),
  title text not null,
  version integer not null default 1 check (version >= 1),
  content text not null default '',
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id)
);

create unique index if not exists documents_one_active_kind
  on public.documents (organization_id, kind)
  where status = 'active';

create table if not exists public.group_rules (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  cycle_frequency text not null default 'monthly',
  amount_per_member_minor bigint not null default 0 check (amount_per_member_minor >= 0),
  due_day integer check (due_day between 1 and 31),
  grace_days integer not null default 0 check (grace_days >= 0),
  late_penalty_minor bigint not null default 0 check (late_penalty_minor >= 0),
  benefit_minor bigint not null default 0 check (benefit_minor >= 0),
  beneficiary_required boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.documents enable row level security;
alter table public.group_rules enable row level security;

drop policy if exists v2_documents_select on public.documents;
create policy v2_documents_select on public.documents
  for select to authenticated
  using (private.is_org_member(organization_id));

drop policy if exists v2_group_rules_select on public.group_rules;
create policy v2_group_rules_select on public.group_rules
  for select to authenticated
  using (private.is_org_member(organization_id));

revoke all on public.documents, public.group_rules from anon, authenticated;
grant select on public.documents to authenticated;
grant select on public.group_rules to authenticated;
grant all on public.documents, public.group_rules to service_role;

-- ---------------------------------------------------------------------------
-- RPCs (governance: owner / chairperson / secretary)
-- ---------------------------------------------------------------------------

create or replace function public.create_document(
  p_organization uuid,
  p_kind text,
  p_title text,
  p_content text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_version integer;
  v_document uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_member_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_kind not in ('constitution', 'rules', 'notice') then
    raise exception 'invalid document kind' using errcode = '22023';
  end if;

  if btrim(coalesce(p_title, '')) = '' then
    raise exception 'title is required' using errcode = '22023';
  end if;

  select coalesce(max(d.version), 0) + 1
    into v_version
  from public.documents d
  where d.organization_id = p_organization and d.kind = p_kind;

  update public.documents
  set status = 'archived', updated_at = now()
  where organization_id = p_organization and kind = p_kind and status = 'active';

  insert into public.documents (organization_id, kind, title, version, content, status, created_by)
  values (p_organization, p_kind, btrim(p_title), v_version, p_content, 'active', v_uid)
  returning id into v_document;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id, after)
  values (p_organization, v_uid, 'document.created', 'document', v_document::text, jsonb_build_object('kind', p_kind, 'version', v_version));

  return v_document;
end;
$$;

create or replace function public.archive_document(
  p_organization uuid,
  p_document uuid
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

  if not private.is_member_officer(p_organization) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  update public.documents
  set status = 'archived', updated_at = now()
  where organization_id = p_organization and id = p_document;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id)
  values (p_organization, v_uid, 'document.archived', 'document', p_document::text);
end;
$$;

create or replace function public.list_documents(p_organization uuid)
returns table (id uuid, kind text, title text, version integer, status text, content text, updated_at timestamptz)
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
  select d.id, d.kind, d.title, d.version, d.status, d.content, d.updated_at
  from public.documents d
  where d.organization_id = p_organization
  order by d.kind, d.version desc;
end;
$$;

create or replace function public.get_group_rules(p_organization uuid)
returns table (
  cycle_frequency text,
  amount_per_member_minor bigint,
  due_day integer,
  grace_days integer,
  late_penalty_minor bigint,
  benefit_minor bigint,
  beneficiary_required boolean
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
  select r.cycle_frequency, r.amount_per_member_minor, r.due_day, r.grace_days,
         r.late_penalty_minor, r.benefit_minor, r.beneficiary_required
  from public.group_rules r
  where r.organization_id = p_organization;
end;
$$;

create or replace function public.set_group_rules(
  p_organization uuid,
  p_cycle_frequency text,
  p_amount_per_member_minor bigint,
  p_due_day integer,
  p_grace_days integer,
  p_late_penalty_minor bigint,
  p_benefit_minor bigint,
  p_beneficiary_required boolean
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

  insert into public.group_rules (
    organization_id, cycle_frequency, amount_per_member_minor, due_day, grace_days,
    late_penalty_minor, benefit_minor, beneficiary_required, updated_by
  )
  values (
    p_organization,
    coalesce(p_cycle_frequency, 'monthly'),
    coalesce(p_amount_per_member_minor, 0),
    p_due_day,
    coalesce(p_grace_days, 0),
    coalesce(p_late_penalty_minor, 0),
    coalesce(p_benefit_minor, 0),
    coalesce(p_beneficiary_required, true),
    v_uid
  )
  on conflict (organization_id) do update set
    cycle_frequency = excluded.cycle_frequency,
    amount_per_member_minor = excluded.amount_per_member_minor,
    due_day = excluded.due_day,
    grace_days = excluded.grace_days,
    late_penalty_minor = excluded.late_penalty_minor,
    benefit_minor = excluded.benefit_minor,
    beneficiary_required = excluded.beneficiary_required,
    updated_at = now(),
    updated_by = excluded.updated_by;

  insert into public.audit_events (organization_id, actor_user_id, action, entity, entity_id)
  values (p_organization, v_uid, 'group.rules_updated', 'group_rules', p_organization::text);
end;
$$;

revoke all on function public.create_document(uuid, text, text, text) from public;
revoke all on function public.archive_document(uuid, uuid) from public;
revoke all on function public.list_documents(uuid) from public;
revoke all on function public.get_group_rules(uuid) from public;
revoke all on function public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean) from public;

grant execute on function public.create_document(uuid, text, text, text) to authenticated;
grant execute on function public.archive_document(uuid, uuid) to authenticated;
grant execute on function public.list_documents(uuid) to authenticated;
grant execute on function public.get_group_rules(uuid) to authenticated;
grant execute on function public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean) to authenticated;

grant execute on function public.create_document(uuid, text, text, text) to service_role;
grant execute on function public.archive_document(uuid, uuid) to service_role;
grant execute on function public.list_documents(uuid) to service_role;
grant execute on function public.get_group_rules(uuid) to service_role;
grant execute on function public.set_group_rules(uuid, text, bigint, integer, integer, bigint, bigint, boolean) to service_role;
