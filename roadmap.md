# Stokvel 2.0 delivery roadmap

## Current handoff — 2026-12-16

- [x] Apply settlement accounts, settlement actions, and profit tiers verbatim as Drizzle 0038–0040; checksums and RPC catalog presence verified.
- [ ] Correct and apply exit/transfer/recovery and bank reconciliation: blocked by missing table grants in both supplied source files; settlement frontend remains offline.
- [x] Confirm the contribution amount is an open exact-slip amount, not a locked slot multiple; clarify the entry hint.
- [x] Restore permanent officer navigation to contribution cycles and village lines; verified signed in at 360px and desktop, with a treasurer-role navigation check and no writes.
- [ ] After the corrected migrations apply: mount and style Settlement, replace UUID fields with report/register pickers, and walk authorised journeys.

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
- [x] Applied `20261207093000_v2_pool_statement.sql` verbatim; applied copy is byte-identical and `member_statement` is present as a stable security-definer function.
- [x] Built cycle list and owner/treasurer next-cycle flow against `usePool()`.
- [x] Built contribution submission against `usePool()` with locked, debounced, exact minor-unit input.
- [x] Built owner/treasurer/verifier payment queue with verify and reject actions.
- [x] Built member statement using only `member_statement` totals; no browser balance summation.
- [x] Walked the 360 px mock owner journey end to end: opened cycle 2, rejected invalid three-decimal input, submitted and verified R75.25 with receipt R-00001, read the statement, then submitted and rejected R20 with no ledger entry. Empty queue and success states observed; 15 amount/role tests and TypeScript passed.
- [x] Recorded statement apply details below; APPLIED.md remains co-developer-owned.
- [ ] Signed-in contribution submission/verification journey: PENDING; needs a real account and contribution.
- [ ] Two-account isolation check: PENDING; a second confirmed account with its own group is still needed.

### Earlier P2 ledger and pool apply

- [x] Confirm main was `d2c4896`; ledger checksum `c0ccbfc6cb67` and pool checksum `ec81a526a245` matched.
- [x] Applied ledger first, pool second, verbatim; compared applied copies byte-for-byte with the source SQL.
- [x] Verified eight new tables with RLS, four public pool RPCs, and eight correctly denominated account rows for the sole existing organisation, Amabhinca.
- [ ] Copy the verified apply records below into `supabase/migrations/APPLIED.md`: BLOCKED by platform protection of all files under supabase/migrations, including Markdown. APPLIED.md remains co-developer-owned.

Written ownership note: APPLIED.md remains co-developer-owned. The merged P2
contract in `src/v2/lib/pool/` was consumed unchanged; no co-developer-owned
library, AGENTS.md, source migration, RPC, RLS policy, or financial logic was
edited. The new screens live in `src/v2/pages/pool/`; the shared App route mount
was explicitly requested. Browser checks used `VITE_V2_MOCK=1` and made no real
financial writes.

### Verified apply records for APPLIED.md

| File | Environment | Applied at | Applied by | Checksum (sha256, first 12) |
|---|---|---|---|---|
| `20261207090000_v2_ledger.sql` | v2 Lovable Cloud project (preview/published shared backend) | 2026-12-07 08:04 UTC (apply confirmed) | Lovable (verbatim; ledger first) | `c0ccbfc6cb67` |
| `20261207091000_v2_pool.sql` | v2 Lovable Cloud project (preview/published shared backend) | 2026-12-07 08:04 UTC (apply confirmed) | Lovable (verbatim; pool second; 8/8 new tables verified) | `ec81a526a245` |
| `20261207093000_v2_pool_statement.sql` | v2 Lovable Cloud project (preview/published shared backend) | 2026-12-07 08:19 UTC | Lovable (verbatim; statement function verified) | `1fd4f480a1bd` |

- Source commit: `d2c489697c0e0cf1c0880ba14c8245b1750f2945`.
- Ledger SHA-256: `c0ccbfc6cb67025b799e47597136ef67e868d326b07f6334bce8be093c109960`.
- Pool SHA-256: `ec81a526a2452b5eee1b9844673a5c05cfca044d14b00e87b461ba0a4a4e8421`.
- Applied copies: `drizzle/migrations/0001_v2_ledger.sql`,
  `drizzle/migrations/0002_v2_pool.sql`, and
  `drizzle/migrations/0003_v2_pool_statement.sql`; each passed `cmp` with its
  source file. All applies succeeded with no SQL errors.
- Statement SHA-256: `1fd4f480a1bd7993006b7f24a672e27a04c923f29bf058f834435c4ebad88460`.
  Source commit: `b96cc13`. Catalog check confirmed `member_statement(p_organization uuid)`,
  stable and security definer.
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

## Current request: P5 platform owner console

- [x] Confirm merged main is `7a72643` and platform migration checksum `9e29f4c12eac` matches.
- [x] Apply `20261207110000_v2_platform.sql` verbatim; applied copy is `drizzle/migrations/0004_v2_platform.sql`.
- [x] Verified the platform request table, authenticated read policy, all seven RPCs, and byte-identical applied SQL.
- [x] Bootstrapped the supplied owner account as the first platform operator; it is the sole operator after testing.
- [x] Built `/platform` dashboard, approvals, and operators screens against `usePlatform()` only.
- [x] Tested the non-operator access gate, request access, empty queue, approval, direct grant, revocation, invalid UUID input, and self-revoke protection at 360 px with real accounts.
- [x] Two focused access-rule tests and all 15 existing pool tests passed; TypeScript and the latest preview build passed.
- [x] Signed-in owner-console journey passed end to end with a temporary confirmed user; no browser, page, or failed-network errors. The test operator was revoked, leaving zero pending requests.
- [x] Record apply details below; APPLIED.md remains co-developer-owned.

### Verified P5 apply record for APPLIED.md

| File | Environment | Applied at | Applied by | Checksum (sha256, first 12) |
|---|---|---|---|---|
| `20261207110000_v2_platform.sql` | v2 Lovable Cloud project (preview/published shared backend) | 2026-12-07 09:21 UTC | Lovable (verbatim) | `9e29f4c12eac` |

- Source commit: `7a72643`; full SHA-256: `9e29f4c12eace3ec472b5980384ad91e480db0d10bad0be9741a18dbbaf214ec`.
- Applied copy: `drizzle/migrations/0004_v2_platform.sql`; `cmp` passed against the source file.
- `platform_operator_requests` has RLS enabled and an authenticated read policy limited to the requesting user or an existing operator. All seven platform RPCs are present and security-definer as supplied.
- First operator: the user-supplied owner account, verified in Auth before the one-time grant. No group-finance or member-identity access was added.
- Ownership note: the merged `src/v2/lib/platform/` contract, source migration, RPCs, policies, and AGENTS.md were consumed unchanged. Only pages, tests, the explicitly requested shared route mount, generated migration records/types, and this roadmap were changed.

The two-account pool journey and isolation check remain open human steps.

## Current request: unified Dabu v2 onboarding

- [x] Replace `/welcome` with one account-creation action and one sign-in action.
- [x] Replace the zero-membership state in `/app` with create-group and join-with-code choices.
- [x] Replace inactive next-phase modules with a role-aware first-cycle checklist in `GroupHome`.
- [x] Keep existing routes, loading/error states, Shell behaviour, and submission locking consistent; sign-out now disables while in flight.
- [x] Verified at 360 px with two confirmed test accounts: welcome to sign-up mode, empty-group choices, real group creation, owner checklist, invite-code creation and scrolling, first-cycle link, sign-out, second-account join, member contribution checklist, and both returning-user switchers.
- [x] All 17 focused Dabu tests, TypeScript, and the preview build passed. The temporary test group was removed after the journey; no cycle or payment was created.
- [ ] Clicking a real sign-up confirmation link remains PENDING: the isolated test accounts were already confirmed and no receiving test inbox is available.

## P4 register (2026-12-07)
- Applied `20261207140000_v2_register.sql` verbatim (sha256 5d64a47ef57b…); mirrored byte-identical as `drizzle/migrations/0005_v2_register.sql`. APPLIED.md row pending (co-developer-owned).
- Built `/app/:orgId/register`: member × cycle matrix (✅ ❌ — 🅾️), Add member + Record cash gated to owner/treasurer, via `useRegister()` only.
- Open: real cash-record journey not yet walked; lines-as-groups vs branches decision pending.

## Current request: P3/P4a committee, lines and village funeral
- [x] Applied `20261208090000_v2_roles.sql` and `20261208091000_v2_lines.sql` verbatim, in that order. Applied copies `0006_v2_roles.sql` and `0007_v2_lines.sql` passed byte-for-byte comparison. Checksums: roles `0b5425af285e`, lines `a56459789dc5`.
- [x] (Resolved 2026-12-08: governance 9ae9740c4eb6, funeral 4b5b9954cd3a, onboarding fdcfed33485c applied verbatim; byte-identical 0008-0010) Governance and funeral apply was BLOCKED: `20261208092000_v2_governance.sql` failed atomically with PostgreSQL `42P13: cannot change return type of existing function`; detail `Row type defined by OUT parameters is different`; hint `Use DROP FUNCTION member_register(uuid) first`. A catalog check confirmed that `member_join_requests`, `funeral_events`, and `organizations.register_privacy` remain absent. `20261208100000_v2_funeral.sql` was not attempted because it depends on the governance helpers. Co-developer forward-fix required; do not edit the supplied SQL on Lovable's side.
- [x] Built line creation and member line assignment for the membership committee through a page-owned React Query/RPC adapter; no co-developer-owned library files changed.
- [x] Built the members dashboard: member creation, join-request approval/rejection with line assignment, suspension/reinstatement, owner role assignment, and owner/chair register-privacy controls.
- [x] Built treasurer/vice-treasurer funeral event opening, payer-aware line-filtered cash entry, server-supplied per-line/village totals, family handover, closure, and aggregate-only WhatsApp summary.
- [x] Built `/f/:token` using only `get_public_funeral_event`; no member names, arrears, non-payers or individual payments are displayed.
- [x] Grouped the register by line and kept member visibility dependent on the server privacy result. Split member creation from cash-recording role gates.
- [x] Restricted pool cycle and verification controls to treasurer and vice_treasurer only; removed stale owner/verifier UI copy.
- [x] Added `/app/:orgId/lines`, `/members`, `/funeral`, and public `/f/:token`; added group-home links without removing legacy routes.
- [x] 24 focused amount/role/register tests passed; TypeScript passed; latest preview build is OK.
- [x] At 360 px, an isolated network-stubbed journey passed: owner group/lines/members/register rendered; treasurer opened an event, recorded R50 for one member in each of Nkwalini/Sipepa/Mkhethwa with a distinct payer note, saw R150 village and R50 line totals, generated the WhatsApp card, recorded family handover, closed the event, and read the public page. No page errors or failed responses; no real financial rows were written.
- [ ] First REAL funeral journey remains PENDING on the governance/funeral forward-fix and application. The isolated UI journey is not evidence that the real RPCs or ledger postings passed.
- [ ] Copy the roles/lines apply records into co-developer-owned `supabase/migrations/APPLIED.md`; record the failed governance apply there if desired.

## Register without cycles — monitoring finding 2b9ab5eb-6875-540b-b19b-26dd8bd72d40
- [x] Confirmed the live RPC still uses a cross join; two groups have active members but no cycles and therefore no register rows.
- [x] Prepared frontend pivot for nullable member-only rows, preserving names/lines without invented statuses; cash action stays disabled during loading/errors.
- [x] Added regression tests for member-only rows and an empty authorised result.
- [ ] Co-developer forward migration and nullable typed contract required; handover in `docs/register-no-cycle-handover.md`. Do not rewrite the applied register or pending governance migration. Library, RPC and privacy policy ownership unchanged.
- [ ] Apply the supplied forward migration verbatim, verify the signed-in add/reload/cash receipt flow and privacy/isolation, then resolve the finding. Frontend preparation alone does not fix the live missing rows.

## Documents & onboarding checklist (2026-12-08)
- [x] Applied `20261208140000_v2_documents.sql` verbatim (sha256 `5e2fe3bca7fc…`) → `drizzle/migrations/0011_v2_documents.sql` (identical except missing final newline). Co-developer: copy row into `APPLIED.md`.
- [x] Group home checklist driven by `useOnboarding()` / `organization_setup` per template (pool: cycle; burial: lines + cycle; funeral: event).
- [x] `/app/:orgId/documents` — constitution / rules / notice versions, archive, structured contribution rules (owner/chair edit).
- [ ] Walk one signed-in journey per template in the preview.
- Note: legacy `roles*.test.ts` (10 tests) fail — pre-existing, legacy modules retired; not touched.

## Module launcher and housekeeping (2026-12-08)
- [x] Applied `20261208150000_v2_housekeeping.sql` (source sha256 `5bb5d55c07d1…`) → `drizzle/migrations/0012_v2_housekeeping.sql`; eight indexes and `detach_deleted_users` verified.
- [x] Built `/welcome` from `src/v2/lib/modules.ts`: all seven modules, mapped Lucide icons, Live / Coming soon badges, no links on coming-soon cards, live group routes resolved to the active group.
- [x] Verified at 360 px: seven cards, two live links, five non-link coming-soon cards; signed-out live links go to `/app`, signed-in funeral opens the active group's funeral page, no page errors. All 40 focused Dabu tests passed; preview build OK.
- Ownership note: the shared `/welcome` route mount wraps the existing public screen in `OrgProvider` solely to resolve the signed-in user's active group; no library or authorization logic changes.
- Apply-copy note: the applied housekeeping SQL has two extra blank lines and no final newline compared with the canonical source; statements are otherwise unchanged. Do not edit the applied copy; canonical source remains authoritative.

## Stokfella rounds and gain-side loans (2026-12-08)
- [ ] BLOCKED: `20261208160000_v2_loans.sql` (source sha256 `1026efb456ec…`) failed atomically with `42804: column "type" is of type account_type but expression is of type text` at the account-seeding `insert ... select ... cross join (values ...)`. Nothing applied; `20261208161000_v2_stokfella.sql` (`f36be969e337…`) was not attempted.
- [ ] CRITICAL naming correction required before another apply: live `public.loans` and `public.loan_repayments` are legacy Hustlers Fund tables with different columns. The proposed `create table if not exists` would reuse them and alter their grants/policies. Co-developer must use distinct v2 names (suggested `org_loans` / `org_loan_repayments`), update the adapter, and supply new checksums. Exact handover is in `DEEPSEEK_HARNESS_TASKS.md`.
- [x] Built `/app/:orgId/stokfella` and `/app/:orgId/loans` against `useStokfella()` only: round creation/closure, own-savings payout, flat-interest loan issue, and principal/interest repayment with receipts.
- [x] Treasurer/vice-treasurer gates, exact integer-cent and basis-point conversion, 500 ms submission locks, loading/error/empty/success states, and contribution-pool-only access. No browser balance totals or direct financial writes.
- [x] All 55 Dabu tests and TypeScript passed; latest preview build is OK.
- [x] Isolated signed-in 360 px journey passed with simulated API records: created a R75.25 round, recorded a R500 payout receipt, issued R1,000 at 10% (R100 interest), and recorded the R1,100 repayment. No real financial rows were written.
- [ ] Keep the Stokfella launcher card and group-home gain-side links offline until the forward fixes apply, the repayment bounds are server-enforced, and the real money journey passes.
- Ownership note: the co-developer’s migrations and `src/v2/lib/stokfella/` contract were consumed unchanged. New presentation code is under `src/v2/pages/stokfella/`; the shared route mount and tests are the only other application changes.

- 2026-12-08: loans migration applied (0013); Group loans linked on pool groups. Stokfella rounds still blocked on create_round parameter order (see DEEPSEEK_HARNESS_TASKS.md).

## Operator names (2026-12-08)
- [x] Applied `20261208170000_v2_operator_names.sql` verbatim (sha256 `fa6187ad0e82…`, Drizzle `0014`); Operators screen shows display names.
- [ ] Stokfella rounds still blocked: `20261208161000_v2_stokfella.sql` unchanged (`f36be969e337`), parameter-order fix pending from co-developer.

## Stokfella live (2026-12-08)
- [x] Applied `20261208161000_v2_stokfella.sql` verbatim (sha256 `123a20b1dc3a…`) as Drizzle `0015`; copy identical except missing final newline.
- [x] Stokfella card marked Live on /welcome; "Stokfella rounds" link on contribution-pool group home. 55 Dabu tests pass.
- [ ] Human: first real round and payout.

## Loan policy + treasurer reports (Dec 8)
- [x] Applied `20261208180000_v2_loan_policy.sql` (35ffc9229a4d, drizzle 0016) and `20261208190000_v2_reports.sql` (389b8d8c88c9, drizzle 0017), byte-identical.
- [x] `/app/:orgId/reports` (committee only) via `useReports()`; linked from group home.
- [ ] Loan-limit fields in the Constitution & rules edit dialog (needs `useDocuments` contract to pass the two new params).
- [ ] Proofs: private `payment-proofs` bucket already exists (legacy) — co-developer to wire upload + signed URL.
- [ ] Slots: answered (shares per member) — handed to co-developer.

- 2026-12-08: Applied proofs (0019), member statuses (0020), rules/statements (0021), FIFO/exit (0022) verbatim. Built Defaults tab + WhatsApp copy, End membership dialog (offset + funeral toggles), statement loan block, loan penalty action. Open: co-dev review notes in DEEPSEEK_HARNESS_TASKS.md; proof slip view in Verify not yet wired.

## 2026-12-08 fixes
- [x] Applied `20261208234000_v2_fixes.sql` verbatim (`29404a39bd55`, Drizzle `0023`): per-obligation arrears in `member_statement`; penalties become extra interest (no 1310/4020 posting).
- [x] Exit dialog: payout channel (cash / bank / mobile money).
- [x] Verify: "View deposit slip" via `signedProofUrl` → `createSignedUrl(path, 300)`.

## Preview connection check (2026-12-08)
- [x] Restore erased helper types in the SDK-generated MCP module through the Vite generation hooks; retain SDK ownership, typechecking and existing authenticated read-only behavior.
- [x] MCP manifest extraction succeeded with the five existing tools; no services enabled or financial rules changed. The published connection revision still requires republishing.

- Applied `20261208235000_v2_loan_module.sql` (checksum `98401562da51`, Drizzle 0024). Loans screen: "Mark defaulted" (money officers, confirm dialog) and "View history" timeline with running balance. Untested with a real account.

## 2026-12-08 — backdating, emergency, joining fee, realtime
- [x] Applied `20261209000000_v2_backdating.sql` (`a44506c11f55`, Drizzle 0025), `20261209010000_v2_emergency_fees.sql` (`ea010c453af8`, 0026), `20261209020000_v2_realtime.sql` (`4cff04754157`, 0027) verbatim. APPLIED.md stays the co-developer's to update.
- [x] Date pickers (default today) on Record cash, Add member, and funeral/emergency contributions.
- [x] Funeral screen: Funeral / Emergency choice when opening; label and icon follow the kind.
- [x] Rules: joining fee switch + amount. Register: "Record joining fee" (money officers, only when the fee is on).
- [x] Live updates on org_payments, cycles, obligations via every pool-frame screen (Verify, Cycles, Register, …).
- Note to co-developer: `src/v2/lib/register` `recordPayment` gained an optional `paidOn` (passes `p_paid_on`) — Lovable edit in your area, needed for the backdate picker.
- [ ] Later (not blocking): monthly accruing interest is computed on read; add monthly accrual journal entries if a group runs it.
- [ ] Walk each with a real treasurer account.

## 2026-12-08 20:10 UTC — status refresh, nothing applied
- [x] Confirmed the whole stack is applied: 28 migrations, drizzle `0000`–`0027`, checksums recomputed from the repo and matched (`DEEPSEEK_HARNESS_TASKS.md` carries the table).
- [x] Cleaned `DEEPSEEK_HARNESS_TASKS.md`: resolved loans / governance / stokfella / proofs / review-note blockers moved to an archive; only the open items remain (anon EXECUTE revoke on `member_register` and `detach_deleted_users`, `APPLIED.md` housekeeping, monthly accrual entries, and the human walks).
- [x] Refreshed `DABU_MAP.md`: loans, stokfella, committee/lines, documents & rules, reports and the onboarding checklist now show at their real status, and the posting table covers 2020 advances, 4030 joining fee, 2050 funeral, and loan issue/repayment/penalty.
- [x] Closed the stale stokfella items in `LOVABLE_TASKS.md`.
- [ ] Human: two-account isolation, first verified contribution, first funeral, first round, first loan, first exit. No code left blocking them.

- 2026-12-08: Live walkthrough done with two test accounts — isolation PASSED; contribution, register, funeral, round, loan journeys pass. Fixed: group screens stuck loading for members of 2+ groups. Open (co-dev): late-added members not obligated for already-open cycles; confirm loan cap with savings 0.

## 2026-12-08 20:45 UTC — Operator control room handoff
- [x] Read the uploaded handoff and LOVABLE_TASKS.md; all three source checksums match.
- [x] Record preflight blockers in DEEPSEEK_HARNESS_TASKS.md; no SQL or app changes made.
- [x] Superseded: corrected three-migration handoff applied verbatim on 2026-12-08.
- [x] Superseded: tenant lifecycle, billing and role screens built through useOperator.
- [x] Live operator walks completed; two uncovered authorization paths require co-developer forward fixes below.

## Corrected operator handoff — 2026-12-08
- [x] Apply and verify join-backfill 0209eb4f27dc, suspension guard 92f11c235223, operator hub bcf8cd7a00cd in order, byte-identical.
- [x] Build society directory/lifecycle, subscriptions/manual invoices and role read-back.
- [x] Verify signed-in control room using approved temporary operators; grants revoked.
- [x] Record outcome in DEEPSEEK_HARNESS_TASKS.md and DABU_MAP.md.
Ownership note: shared App route additions are requested by the handoff; APPLIED.md apply records updated without altering source SQL. No co-developer library changes planned.
- User approved temporary test operator access for live write verification; revoke access afterward and retain clearly named test billing records.

- [ ] Co-developer forward-fix: legacy operator access RPCs permit support privilege escalation; member-exit owner path bypasses society suspension. Ownership prevents Lovable re-authoring RPCs; applied SQL stays unchanged.

- 2026-12-08 21:15 UTC: security fixes migration applied verbatim (ace39c651e2b). Least-privilege/suspension model complete server-side.
- 2026-12-09: applied anon revoke, import, shell reads, RAF subkind migrations (0032–0035) verbatim.

## Current request — joined bank-style experience (2026-12-09)
- [x] Join Home / Activity / More and role-aware Officers with persistent selected-group navigation.
- [x] Replace the module-menu home with real group cards, contextual actions and catch-up status.
- [x] Connect compact transactions, product-specific statements, rules and permanent registers.
- [x] Verify signed-in group switching, existing statement read-back and officer paths at 360 px and desktop; record DeepSeek handoff.
Read-only journey verified as the owner in Amabhinca and zama: selected-group changes, zero-valued real statement, no-collection permanent roster (two rows), officer summary/statements/trial-balance navigation, bottom navigation retained, no horizontal mobile overflow or page errors. New payment submission, receipt/proof opening, a populated collection, a 700-plus roster and treasurer write actions are not verified by this read-only check. No real financial records changed.
