-- Dabu v2 — platform operator list with display name
--
-- Adds a display_name to platform_list_operators so the owner console shows
-- names, not raw user ids. Profiles are read inside a security-definer
-- function, so ordinary RLS on profiles is not exposed.
--
-- Apply after 20261208161000_v2_stokfella.sql.

drop function if exists public.platform_list_operators();

create or replace function public.platform_list_operators()
returns table (user_id uuid, display_name text, granted_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select o.user_id, coalesce(nullif(btrim(p.full_name), ''), 'Operator') as display_name, o.granted_at
  from public.platform_operators o
  left join public.profiles p on p.user_id = o.user_id
  order by o.granted_at;
end;
$$;

revoke all on function public.platform_list_operators() from public;
grant execute on function public.platform_list_operators() to authenticated;
grant execute on function public.platform_list_operators() to service_role;
