# Stokvel 2.0 delivery roadmap

## Completed

- [x] Phase 1: retire petrol and legacy emergency presentation; preserve roles, financial records, and archived source.
- [x] Phase 1: verify five-tab member navigation and focused core-shell/wallet tests; commit cleanup.
- [x] Phase 2: document architecture, existing/proposed data models, accounting boundaries, and phased roadmap in README.md.

Phase-one validation: 26 core-shell/wallet tests passed; signed-in member navigation verified. Admin presentation used mocked roles because the copied account has no admin role. Six pre-existing legacy role-matrix assertions remain failing; access redesign is not complete.

## Planned backlog — not implemented or part of the README-only delivery

- [ ] Current request: apply the co-developer's P1 migration verbatim, verify nine tables, run isolation tests, and record the successful apply/checksum; blocked by legacy object collisions and unsupported Auth references/trigger location pending a co-developer correction.

Pre-apply inspection (2026-12-06): merge `a0d42e6` is visible; unchanged migration SHA-256 is `3b05384c012665b656b6aba030f16334b81124deb24477b3cfc2b19efe9baf05`. The nine-table query returns **1 row**, legacy `notifications`, whose columns are `id`, `user_id`, `title`, `message`, `is_read`, `created_at`, `type`, not the proposed v2 fields. `CREATE TABLE IF NOT EXISTS` would reuse that legacy table and then change its grants/policies. Existing `member_status` is `pending`, `active`, `suspended`, `exited`, not the proposed v2 enum containing `left`. Cloud rules also prohibit the new non-profile references to `auth.users`, require the Auth lifecycle trigger to call a function in `public` rather than `private`, and require explicit service-role table grants. **No SQL applied; isolation tests not run; no SQL execution error exists.** Co-developer correction is required before retrying; legacy objects and contracts remain untouched. `APPLIED.md` remains pending: an attempted inspection-only ledger update was rejected by the platform's migration-directory protection, so these findings are recorded here instead.

- [ ] Frontend: welcome, create/join, active-group switcher, refined member/treasurer screens.
- [ ] Phase 3: tenant groups, memberships, invites, scoped settings/roles/storage, reviewed migration, and isolation tests.
- [ ] Phase 3b: double-entry posting, reconciled statements/reports, and accounting migration gates.
- [ ] Phase 4a: dedicated free village funeral events, offline cash recording, proof verification, WhatsApp sharing, and handover reports.
- [ ] Phase 4b: driver, hospitality, and salon earnings utility with private shifts and optional stash suggestions.
- [ ] Phase 5: paid monthly burial and other society templates, opt-in directory, and approved affordable group subscriptions.
- [ ] Phase 6: optional WhatsApp automation, Android/iOS distribution, and operational readiness.

Full scope, completion gates, and unresolved product decisions are in README.md. Future phases require separate implementation requests; no app or database changes were made for the documentation milestone.

## P1 screens (Dabu v2)
- [x] /welcome, /app/signin, /app (groups), /app/new, /app/join, /app/:orgId with invite code
- [ ] RLS isolation gate: PENDING. Read-only query engine cannot run v2_core_rls.sql fixtures; verify with two real accounts (create a group each) and the co-developer's read-only check
- [ ] Walk create group and join with code end to end with a real account
