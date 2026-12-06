# Applied migrations

Git does not apply SQL to Lovable Cloud. This file records what was actually run
against which database, so the repo and the database cannot drift silently.

Rules:

- Apply the file **verbatim**, through the Supabase SQL editor or Lovable's
  database engine. A rewritten migration is a new file, not a shortcut.
- Never edit an already-applied file. Forward-fix with a new migration.
- Record the environment, date, and checksum after applying.
- If a migration fails partway, stop, inspect, and write a new forward-fix
  migration. Do not "repair" the applied file.

| File | Environment | Applied at | Applied by | Checksum (sha256, first 12) |
|---|---|---|---|---|
| `20261206223000_v2_core.sql` | v2 project (`c--220ddd3a…`) | pending | — | `082618bb2f95` |

## Verification after applying

Run, as the project owner in the SQL editor:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'profiles','organizations','organization_members','invitations',
    'organization_settings','deposit_channels','audit_events',
    'org_notifications','platform_operators'
  )
order by table_name;
-- expect 9 rows
```

Then run `supabase/tests/v2_core_rls.sql`; it ends with
`v2 core rls: all checks passed` and rolls back.

Then regenerate the TypeScript database types from the v2 project and replace
`src/integrations/supabase/types.ts`.

## Apply log

| File | SHA-256 | Date (UTC) | Environment |
|---|---|---|---|
| 20261206223000_v2_core.sql | 082618bb2f95d97b008ef11118a4e929f542d59c64a2801e9a20a06b657ea0ce | 2026-12-06 | Lovable Cloud v2 (fdgiaijotdxhowfemqwm), applied verbatim; nine-table check 9/9; v2_core_rls.sql not yet run |
