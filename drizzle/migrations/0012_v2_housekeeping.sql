-- Dabu v2 — housekeeping (indexes, grants, orphan-user detach)
--
-- 1. Indexes on composite foreign keys for the ledger and pool tables.
-- 2. Restore the explicit execute grant on member_register (it was dropped and
--    recreated in the governance forward-fix without a grant).
-- 3. detach_deleted_users(): when an auth user is removed, clear the auth link
--    on their membership but KEEP the registry row and its history.
--
-- Apply after 20261208140000_v2_documents.sql.

-- 1. Composite foreign-key indexes.
create index if not exists journal_lines_account_idx on public.journal_lines (organization_id, account_id);
create index if not exists journal_lines_payment_idx on public.journal_lines (organization_id, payment_id) where payment_id is not null;
create index if not exists journal_lines_obligation_idx on public.journal_lines (organization_id, obligation_id) where obligation_id is not null;
create index if not exists journal_lines_event_idx on public.journal_lines (organization_id, event_id) where event_id is not null;
create index if not exists obligations_cycle_idx on public.obligations (organization_id, cycle_id);
create index if not exists payment_allocations_payment_idx on public.payment_allocations (organization_id, payment_id);
create index if not exists payment_allocations_obligation_idx on public.payment_allocations (organization_id, obligation_id);
create index if not exists payment_allocations_member_idx on public.payment_allocations (organization_id, member_id);

-- 2. member_register grant (function already has its own membership check).
revoke all on function public.member_register(uuid) from public;
grant execute on function public.member_register(uuid) to authenticated;
grant execute on function public.member_register(uuid) to service_role;

-- 3. Detach memberships whose auth user no longer exists.
create or replace function public.detach_deleted_users()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not private.is_platform_operator() then
    raise exception 'not allowed' using errcode = '42501';
  end if;


  update public.organization_members m
  set user_id = null, updated_at = now()
  where m.user_id is not null
    and not exists (select 1 from auth.users u where u.id = m.user_id);

  get diagnostics v_count = row_count;

  insert into public.audit_events (actor_user_id, action, entity, after)
  values (auth.uid(), 'platform.detach_deleted_users', 'organization_member', jsonb_build_object('rows', v_count));


  return v_count;
end;
$$;

revoke all on function public.detach_deleted_users() from public;
grant execute on function public.detach_deleted_users() to authenticated;
grant execute on function public.detach_deleted_users() to service_role;