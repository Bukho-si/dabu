-- Dabu v2 — committee roles (P3a)
--
-- Adds the village committee roles to org_role. This file ONLY adds enum
-- values: PostgreSQL forbids using a newly added enum value in the same
-- transaction, so every function and policy that references these roles lives
-- in a later migration.
--
-- Apply after 20261207140000_v2_register.sql.

alter type public.org_role add value if not exists 'chairperson';
alter type public.org_role add value if not exists 'vice_chairperson';
alter type public.org_role add value if not exists 'secretary';
alter type public.org_role add value if not exists 'vice_secretary';
alter type public.org_role add value if not exists 'vice_treasurer';
alter type public.org_role add value if not exists 'committee_member';
