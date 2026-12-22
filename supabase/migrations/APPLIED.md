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
| `20261206223000_v2_core.sql` | v2 project (`c--220ddd3a…`) | 2026-12-06 21:15 UTC | Lovable (verbatim; 9/9 tables; RLS test not yet run) | `082618bb2f95` |
| `20261207090000_v2_ledger.sql` | v2 project (`c--220ddd3a…`) | 2026-12-06 | Lovable (verbatim) | `c0ccbfc6cb67` |
| `20261207091000_v2_pool.sql` | v2 project (`c--220ddd3a…`) | 2026-12-06 | Lovable (verbatim) | `ec81a526a245` |
| `20261207093000_v2_pool_statement.sql` | v2 project (`c--220ddd3a…`) | 2026-12-07 | Lovable (verbatim) | `1fd4f480a1bd` |
| `20261207110000_v2_platform.sql` | v2 project (`c--220ddd3a…`) | 2026-12-07 | Lovable (verbatim) | `9e29f4c12eac` |
| `20261207140000_v2_register.sql` | v2 project (`c--220ddd3a…`) | 2026-12-07 | Lovable (verbatim) | `5d64a47ef57b` |
| `20261208090000_v2_roles.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim) | `0b5425af285e` |
| `20261208091000_v2_lines.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim) | `a56459789dc5` |
| `20261208092000_v2_governance.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim, after drop-fix) | `9ae9740c4eb6` |
| `20261208100000_v2_funeral.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim) | `4b5b9954cd3a` |
| `20261208120000_v2_onboarding.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim) | `fdcfed33485c` |
| `20261208140000_v2_documents.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim) | `5e2fe3bca7fc` |
| `20261208150000_v2_housekeeping.sql` | v2 project (`c--220ddd3a…`) | pending | — | `5bb5d55c07d1` |
| `20261208160000_v2_loans.sql` | v2 project (`c--220ddd3a…`) | failed (42804 + legacy collision); fixed in place, re-apply | — | `c97a92d76b1a` |
| `20261208161000_v2_stokfella.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim, after default fix) | `123a20b1dc3a` |
| `20261208170000_v2_operator_names.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim) | `fa6187ad0e82` |
| `20261208180000_v2_loan_policy.sql` | v2 project (`c--220ddd3a…`) | pending | — | `35ffc9229a4d` |
| `20261208190000_v2_reports.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim) | `389b8d8c88c9` |
| `20261208200000_v2_slots.sql` | v2 project (`c--220ddd3a…`) | pending | — | `8a4f20ccc89a` |
| `20261208210000_v2_proofs.sql` | v2 project (`c--220ddd3a…`) | pending (re-apply after storage-policy fix) | — | `0f3f1189c283` |
| `20261208220000_v2_member_statuses.sql` | v2 project (`c--220ddd3a…`) | pending | — | `68cf8562895e` |
| `20261208230000_v2_rules_statements.sql` | v2 project (`c--220ddd3a…`) | pending | — | `4c8815806831` |
| `20261208233000_v2_fifo_exit.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim) | `5c828e53acb0` |
| `20261208234000_v2_fixes.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim) | `29404a39bd55` |
| `20261208235000_v2_loan_module.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim) | `98401562da51` |
| `20261209000000_v2_backdating.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim) | `a44506c11f55` |
| `20261209010000_v2_emergency_fees.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim) | `ea010c453af8` |
| `20261209020000_v2_realtime.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 | Lovable (verbatim) | `4cff04754157` |
| `20261209030000_v2_join_backfill.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 20:54 UTC | Lovable (verbatim; verified) | `0209eb4f27dc` |
| `20261209040000_v2_suspension_guard.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 20:54 UTC | Lovable (verbatim; verified) | `92f11c235223` |
| `20261209050000_v2_operator_hub.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 20:54 UTC | Lovable (verbatim; verified) | `bcf8cd7a00cd` |
| `20261209060000_v2_security_fixes.sql` | v2 project (`c--220ddd3a…`) | 2026-12-08 21:15 UTC | Lovable (verbatim; verified) | `ace39c651e2b` |
| `20261209070000_v2_anon_revoke.sql` | v2 project (`c--220ddd3a…`) | 2026-12-09 15:20 UTC | Lovable (verbatim; verified) | `58e1faa14fd5` |
| `20261209100000_v2_import.sql` | v2 project (`c--220ddd3a…`) | 2026-12-09 15:20 UTC | Lovable (verbatim; verified) | `e7b48b9c2662` |
| `20261209110000_v2_shell_reads.sql` | v2 project (`c--220ddd3a…`) | 2026-12-09 15:20 UTC | Lovable (verbatim; verified) | `aca20eec9e2b` |
| `20261209120000_v2_raf_subkind.sql` | v2 project (`c--220ddd3a…`) | 2026-12-09 15:20 UTC | Lovable (verbatim; verified) | `f8b9677c9607` |
| `20261209130000_v2_officer_fix.sql` | v2 project (`c--220ddd3a…`) | 2026-12-09 | Lovable (verbatim; verified) | `ee3c2ee47872` |
| `20261209140000_v2_event_register.sql` | v2 project (`c--220ddd3a…`) | 2026-12-09 | Lovable (verbatim; verified) | `5ba3904f8a9a` |
| `20261217000000_v2_settlement_accounts.sql` | v2 project (`c--220ddd3a…`) | pending | — | `903f8e60740b` |
| `20261217010000_v2_settlement_actions.sql` | v2 project (`c--220ddd3a…`) | pending | — | `d02f55d7d600` |
| `20261217020000_v2_profit_tiers.sql` | v2 project (`c--220ddd3a…`) | pending | — | `45d38554d768` |
| `20261217030000_v2_exit_transfer_recovery.sql` | v2 project (`c--220ddd3a…`) | pending | — | `f889bb459b99` |
| `20261217040000_v2_bank_reconciliation.sql` | v2 project (`c--220ddd3a…`) | pending | — | `cf3987079e8c` |
| `20261222000000_v2_register_history.sql` | v2 project (`c--220ddd3a…`) | pending | — | `da4f109543a1` |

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

