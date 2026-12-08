-- Dabu v2 — payment proof viewing (short-lived signed URL)
--
-- Reuses the existing private `payment-proofs` storage bucket from the legacy
-- app. The treasurer (or the member who submitted) gets a short-lived signed
-- URL to open the deposit-slip image. The signed URL is generated server-side,
-- so it works for committee members regardless of the bucket's RLS.
--
-- Apply after 20261208200000_v2_slots.sql.

create or replace function public.signed_proof_url(
  p_organization uuid,
  p_payment uuid
)
returns table (signed_url text, path text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text;
  v_owner uuid;
  v_self uuid;
begin
  select p.proof_path, p.member_id
    into v_path, v_owner
  from public.org_payments p
  where p.id = p_payment and p.organization_id = p_organization;

  if v_path is null or btrim(v_path) = '' then
    raise exception 'no proof attached' using errcode = '22023';
  end if;

  v_self := private.my_membership_id(p_organization);

  if not private.is_committee(p_organization) and v_self is distinct from v_owner then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select s.signed_url, v_path
  from storage.create_signed_url('payment-proofs', v_path, 300) s;
end;
$$;

revoke all on function public.signed_proof_url(uuid, uuid) from public;
grant execute on function public.signed_proof_url(uuid, uuid) to authenticated;
grant execute on function public.signed_proof_url(uuid, uuid) to service_role;
