-- Dabu v2 — realtime for the register and payment verification
--
-- Enables Supabase Realtime on the tables the treasurer's verify screen and the
-- register watch. Realtime still respects RLS, so subscribers only receive rows
-- they can already select; the client filters by organization_id.
--
-- Apply after 20261209010000_v2_emergency_fees.sql.

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'org_payments') then
    alter publication supabase_realtime add table public.org_payments;
  end if;

  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'cycles') then
    alter publication supabase_realtime add table public.cycles;
  end if;

  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'obligations') then
    alter publication supabase_realtime add table public.obligations;
  end if;
end $$;
