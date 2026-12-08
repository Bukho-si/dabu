-- Dabu v2 — member lifecycle statuses (enum only)
--
-- Add resignation / death / expulsion statuses. Enum-only migration because a
-- later migration uses these values (Postgres forbids using a value added in
-- the same transaction that creates it elsewhere).
--
-- Apply after 20261208210000_v2_proofs.sql.

alter type public.org_member_status add value if not exists 'resigned';
alter type public.org_member_status add value if not exists 'deceased';
alter type public.org_member_status add value if not exists 'expelled';
