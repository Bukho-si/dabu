-- Dabu v2 — least privilege: revoke EXECUTE from anon
--
-- member_register(uuid) and detach_deleted_users() still carried anon EXECUTE
-- in proacl; both already reject anonymous callers internally, but revoke the
-- grant for least privilege.
--
-- Apply after 20261209060000_v2_security_fixes.sql.

revoke execute on function public.member_register(uuid) from anon;
revoke execute on function public.detach_deleted_users() from anon;
