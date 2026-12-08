-- Dabu v2 — payment proof access (authorize + return the path)
--
-- This project has no SQL signing function, so signed_proof_url only performs
-- the permission check and returns the stored path. The app then creates the
-- short-lived link itself with the storage-js client:
--   supabase.storage.from('payment-proofs').createSignedUrl(path, 300)
--
-- Reuses the existing private `payment-proofs` bucket from the legacy app.
-- Committee members or the submitting member may fetch the path.
--
-- Apply after 20261208200000_v2_slots.sql.

create or replace function public.signed_proof_url(
  p_organization uuid,
  p_payment uuid
)
returns table (path text)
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

  return query select v_path;
end;
$$;

revoke all on function public.signed_proof_url(uuid, uuid) from public;
grant execute on function public.signed_proof_url(uuid, uuid) to authenticated;
grant execute on function public.signed_proof_url(uuid, uuid) to service_role;

-- Let v2 committee members read the proofs their org's members uploaded, so
-- the app can sign a link for the treasurer. The uploader's own access is
-- already covered by the legacy "view your own proofs" policy.
drop policy if exists "v2 committee view proofs" on storage.objects;
create policy "v2 committee view proofs"
on storage.objects for select to authenticated
using (
  bucket_id = 'payment-proofs'
  and exists (
    select 1 from public.organization_members m
    where m.user_id is not null
      and m.user_id::text = (storage.foldername(name))[1]
      and private.is_committee(m.organization_id)
  )
);
