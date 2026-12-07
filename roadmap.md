# Stokvel 2.0 delivery roadmap

## Completed

- [x] Phase 1: retire petrol and legacy emergency presentation; preserve roles, financial records, and archived source.
- [x] Phase 1: verify five-tab member navigation and focused core-shell/wallet tests; commit cleanup.
- [x] Phase 2: document architecture, existing/proposed data models, accounting boundaries, and phased roadmap in README.md.

Phase-one validation: 26 core-shell/wallet tests passed; signed-in member navigation verified. Admin presentation used mocked roles because the copied account has no admin role. Six pre-existing legacy role-matrix assertions remain failing; access redesign is not complete.

## Planned backlog — not implemented or part of the README-only delivery

- [x] P1 migration applied verbatim after the co-developer corrected the preflight blockers; nine tables verified and application recorded in APPLIED.md. Isolation remains pending below.

Historical preflight (2026-12-06, superseded): the original P1 file was not applied because of legacy `notifications`/`member_status` collisions and unsupported Auth references. The co-developer corrected the source before its successful verbatim application; APPLIED.md now records the applied checksum `082618bb2f95`. Legacy objects remain untouched.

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

## Current request: P2 statement migration and four pool screens

- [x] Confirm merged main is `b96cc13` and statement migration checksum `1fd4f480a1bd` matches.
- [ ] Apply `20261207093000_v2_pool_statement.sql` verbatim; verify `member_statement` is available.
- [ ] Build cycle list and owner/treasurer next-cycle flow against `usePool()`.
- [ ] Build contribution submission against `usePool()` with locked minor-unit input.
- [ ] Build officer/verifier payment queue with verify and reject actions.
- [ ] Build member statement using only `member_statement` totals.
- [ ] Walk the four screens and their loading, empty, error, success, and role-restricted states in mock mode.
- [ ] Record statement apply details in roadmap.md; APPLIED.md remains co-developer-owned.
- [ ] Signed-in contribution submission/verification journey: PENDING; needs a real account and contribution.
- [ ] Two-account isolation check: PENDING; a second confirmed account with its own group is still needed.

### Earlier P2 ledger and pool apply

- [x] Confirm main was `d2c4896`; ledger checksum `c0ccbfc6cb67` and pool checksum `ec81a526a245` matched.
- [x] Applied ledger first, pool second, verbatim; compared applied copies byte-for-byte with the source SQL.
- [x] Verified eight new tables with RLS, four public pool RPCs, and eight correctly denominated account rows for the sole existing organisation, Amabhinca.
- [ ] Copy the verified apply records below into `supabase/migrations/APPLIED.md`: BLOCKED by platform protection of all files under supabase/migrations, including Markdown. APPLIED.md remains co-developer-owned.

Written ownership note: APPLIED.md changes were explicitly authorised by this
request, but rejected by the platform. No changes were made to co-developer-owned
src/v2/lib/, AGENTS.md, source migrations, or financial logic. The current
types/adapter/useOrg expose only P1 membership/create/join/invite operations.
Do not invent pool fields or overlap the co-developer's in-progress extension.
The user was asked whether to wait for that merged contract (default) or
authorise a coordinated mock extension.

### Verified apply records for APPLIED.md

| File | Environment | Applied at | Applied by | Checksum (sha256, first 12) |
|---|---|---|---|---|
| `20261207090000_v2_ledger.sql` | v2 Lovable Cloud project (preview/published shared backend) | 2026-12-07 08:04 UTC (apply confirmed) | Lovable (verbatim; ledger first) | `c0ccbfc6cb67` |
| `20261207091000_v2_pool.sql` | v2 Lovable Cloud project (preview/published shared backend) | 2026-12-07 08:04 UTC (apply confirmed) | Lovable (verbatim; pool second; 8/8 new tables verified) | `ec81a526a245` |

- Source commit: `d2c489697c0e0cf1c0880ba14c8245b1750f2945`.
- Ledger SHA-256: `c0ccbfc6cb67025b799e47597136ef67e868d326b07f6334bce8be093c109960`.
- Pool SHA-256: `ec81a526a2452b5eee1b9844673a5c05cfca044d14b00e87b461ba0a4a4e8421`.
- Applied copies: `drizzle/migrations/0001_v2_ledger.sql`, then
  `drizzle/migrations/0002_v2_pool.sql`; each passed `cmp` with its source file.
  Both tools reported successful applies, with no SQL errors.
- Verified tables: `accounts`, `org_sequences`, `journal_entries`, `journal_lines`,
  `cycles`, `obligations`, `org_payments`, `payment_allocations`.
  RLS is enabled on all eight; authenticated users have SELECT only on the seven
  readable tables and no table grant on `org_sequences`; service_role has ALL.
- Verified public pool RPCs in `pg_proc`: `open_cycle`, `submit_payment`,
  `verify_payment`, `reject_payment`. The restricted reader's
  `information_schema.routines` returned no rows, so catalog verification was used.
- The sole existing organisation, Amabhinca
  (`d239460e-7dd6-48da-9846-2f72b7d7409a`), has exactly eight seeded accounts:
  `1010`, `1020`, `2010`, `2020`, `4010`, `4020`, `4030`, `5010`.
  Every account currency matches the organisation currency.
- RLS isolation remains **PENDING**: only one organisation with one active owner
  exists. No fixture data was inserted. Contribution verification remains
  **PENDING**; schema presence is not evidence of a passed signed-in journey.

Co-developer follow-up: the apply advisor found five non-blocking unindexed
composite foreign keys (journal lines to obligations/payments, obligations to
cycles, allocations to members/obligations). Forward-fix separately; do not edit
either applied migration. No SQL apply error occurred.
