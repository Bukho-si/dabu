# Dabu (Stokvel 2.0) — repository rules

Binding for Lovable and the external co-developer. Read every turn. If a change
cannot follow these rules, stop and ask; do not improvise around them.

## What this repo is

- `src/` — legacy Hustlers Fund app. Phase one retired petrol/emergency modules
  at the presentation boundary (`src/lib/coreShell.ts`); old routes redirect.
  Tables, roles, accounting history, and archived source stay intact.
- `src/v2/` — the new Dabu app, mounted at `/app` and `/welcome`. Legacy routes
  are untouched until cutover.
- `supabase/migrations/` — new files only. The legacy schema is not in this
  repo; do not try to reconstruct it here.

## Non-negotiables

1. **Vite + React + Supabase.** No Next.js, no new framework, no new dependency
   without asking first.
2. **Money is integer minor units** (cents) in the database. No floats, no
   client-side balance arithmetic, no invented totals.
3. **Financial writes go through RPCs or edge functions.** No direct inserts or
   updates into financial tables from the browser.
4. **RLS is the only authority.** Access is proven from `(select auth.uid())`
   and `organization_members`. A client-supplied `organization_id` is a filter,
   never authorisation. Never write a policy that trusts an id from the client.
5. **Every new table carries `organization_id`**, with composite foreign keys
   where a child must belong to the same organisation as its parent.
6. **Cloud policy: no `auth.users` foreign keys outside `profiles`.** Lovable
   Cloud permits that reference only from `profiles` (and legacy `user_roles`);
   every other user reference is a plain UUID validated by the RPCs.
7. **Migrations are co-developer-owned.** Apply them verbatim; never edit an
   applied file; forward-fix with a new file. Record each apply in
   `supabase/migrations/APPLIED.md` (filename, checksum, date, environment).
8. **No secrets in the repo.** No service-role keys, no database passwords, no
   tokens. `.env` is local only; do not add new secrets to tracked files.
9. **No fake data in real tables.** Demo content lives in `src/v2/lib/mock.ts`
   and only runs with `VITE_V2_MOCK=1`.
10. **Legacy screens and routes stay working** until the cutover phase. Do not
    delete legacy source to "clean up".

## Ownership

| Area | Owner |
|---|---|
| `supabase/migrations/`, RLS, RPCs, `src/v2/lib/` | Co-developer |
| `src/v2/pages/`, components, styling, copy, states | Lovable |
| `src/App.tsx` route mount, `package.json` dependencies | Shared — coordinate first |
| `AGENTS.md`, data contracts | Co-developer |

Do not edit the other owner's area without a written note in the same change.

## Housekeeping on every change (memory)

Before pushing any change, the co-developer must:

1. **Update `LOVABLE_TASKS.md`** with the exact next steps for Lovable — the
   migrations to apply (filename + checksum, in order) and the screens to build.
   Never leave it stale or listing already-done items.
2. **Update `DABU_MAP.md`** so every module reflects its real status
   (`✅` built and applied, `🧭` built awaiting real-data verification, `⬜`
   planned), and the money-flow/posting table stays current.
3. Record new migrations in `supabase/migrations/APPLIED.md` (filename,
   checksum, date, environment), and mark them applied when Lovable reports a
   clean apply.

## P1 contract (already written)

Tables: `profiles`, `organizations`, `organization_members`, `invitations`,
`organization_settings`, `deposit_channels`, `audit_events`,
`org_notifications`, `platform_operators`. Migration:
`supabase/migrations/20261206223000_v2_core.sql`.

Names are intentionally distinct from legacy objects: the old database already
has a `notifications` table and a `member_status` enum, so v2 uses
`org_notifications` and `org_member_status`. Never reuse a legacy name.

RPCs, the only client write paths:

- `create_organization(p_name, p_template, p_country, p_currency, p_timezone)`
- `create_invitation(p_organization, p_role, p_days, p_max_uses)` → one-time token
- `join_organization(p_token)` → organisation id

Client access is through `useOrg()` in `src/v2/lib/org-context.tsx` and the
types in `src/v2/lib/types.ts`. Screens must not query Supabase directly.

## P2 contract (pool)

Tables: `accounts`, `org_sequences`, `journal_entries`, `journal_lines`,
`cycles`, `obligations`, `org_payments`, `payment_allocations`. Migrations:
`20261207090000_v2_ledger.sql`, `20261207091000_v2_pool.sql`,
`20261207093000_v2_pool_statement.sql`.

RPCs: `open_cycle`, `submit_payment`, `verify_payment`, `reject_payment`,
`member_statement`.

Client access is through `usePool()` in `src/v2/lib/pool/usePool.ts`. Screens
never sum balances in the browser — `member_statement` is the only source of
totals. Money is integer minor units; every amount field ends in `_minor`.

## P5 contract (platform)

Table: `platform_operator_requests` (in addition to `platform_operators`).
Migration: `20261207110000_v2_platform.sql`.

RPCs: `platform_request_operator`, `platform_review_operator_request`,
`platform_grant_operator`, `platform_revoke_operator`,
`platform_list_operators`, `platform_list_operator_requests`,
`platform_overview`.

Client access is through `usePlatform()` in `src/v2/lib/platform/usePlatform.ts`.
Platform operators govern the platform only: the overview is aggregate counts,
never member balances or identities. No operator RPC may read group finance.

## P4 contract (burial society register)

Migration: `20261207140000_v2_register.sql`. RPCs: `add_member`,
`record_payment` (officer records cash on behalf, verified and posted),
`member_register` (per member per cycle status: paid / default / not_due /
not_joined — ✅ / ❌ / — / 🅾️ of the paper sheet).

Client access is through `useRegister()` in `src/v2/lib/register/useRegister.ts`.
Members may be added without a login; they are registry rows, not auth users.

## P3 contract (committee roles, lines, governance)

Migrations: `20261208090000_v2_roles.sql` (enum values only),
`20261208091000_v2_lines.sql`, `20261208092000_v2_governance.sql`.

- Roles: owner, chairperson, vice_chairperson, secretary, vice_secretary,
  treasurer, vice_treasurer, committee_member, member.
- **Only treasurer and vice_treasurer move money.** Everyone else is read-only
  on funds, for transparency.
- chairperson / vice_chairperson approve and suspend members; secretary /
  vice_secretary add members and keep the register; owner assigns roles and
  transfers ownership (the committee can `claim_ownership`).
- `lines` is a grouping dimension inside a tenant (Nkwalini, Sipepa, Mkhethwa);
  members have a `line_id`. Reporting runs per line or society-wide.
- `register_privacy` on organisations: `safe` (members see only their own row,
  default) or `full_transparency`.

RPCs: `create_line`, `assign_line`, `request_join`, `approve_join_request`,
`reject_join_request`, `suspend_member`, `reinstate_member`, `assign_role`,
`transfer_ownership`, `claim_ownership`, `set_register_privacy`.

## P4a contract (once-off village funeral)

Migration: `20261208100000_v2_funeral.sql`. A funeral is a campaign inside a
tenant: every line contributes separately toward the shared fund, handed over
once. Account `2050` "Funeral events held" is the restricted liability.

RPCs: `open_funeral_event`, `record_funeral_contribution` (payer ≠ member, via
`paid_by`), `disburse_funeral_funds`, `close_funeral_event`,
`funeral_event_summary`, `funeral_event_lines`, and
`get_public_funeral_event` (anon-safe: aggregates + deposit details only).

Client access is through `useFuneral()` in `src/v2/lib/funeral/useFuneral.ts`.
The public page reads only `get_public_funeral_event`; never expose arrears,
non-payer names, or per-member status to `anon`.

## Onboarding contract (every group type)

Migration: `20261208120000_v2_onboarding.sql`. RPCs: `organization_setup`
(template, member/line/cycle/event counts, committee assigned, privacy) and
`list_lines`. Client access is through `useOnboarding()` in
`src/v2/lib/onboarding/useOnboarding.ts`.

One guided first-run for every group type: create group → pick type → invite
members → first action. The group home renders the same checklist, adapted to
the template (pool opens a cycle; burial opens a cycle and sets lines; funeral
opens an event). The checklist is driven by `organization_setup`, never by
client-side counts of money.

## Documents and rules contract

Migration: `20261208140000_v2_documents.sql`. Each group holds its own
constitution / rules / notices (`documents`), versioned with one active per kind,
and a structured `group_rules` row for cycle frequency, amount, due day, grace,
penalty and benefit. Client access is through `useDocuments()` in
`src/v2/lib/documents/useDocuments.ts`.

RPCs: `create_document`, `archive_document`, `list_documents`,
`get_group_rules`, `set_group_rules`. The starter constitution and disclaimers
live in `docs/LEGAL_DRAFTS.md` and are drafts for legal review, not binding.

## Stokfella and loans contract (gain side)

Migrations: `20261208160000_v2_loans.sql`, `20261208161000_v2_stokfella.sql`.

- `org_loans` / `org_loan_repayments` with `issue_loan` and
  `record_loan_repayment` (flat simple interest; money officers only).
- `rounds` with `kind` (`cash_pool` | `rotating`), `purpose` (grocery, livestock,
  meat, cash, …), `frequency`, `amount_minor`. RPCs: `create_round`,
  `close_round`, `list_rounds`.
- `disburse_to_member` pays a member out of their **own savings** (distribution)
  — never more than their savings balance, so a round never creates debt.

Client access is through `useStokfella()` in `src/v2/lib/stokfella/useStokfella.ts`.
Loans are gain-side only — never on the burial/funeral (death) side.

## Loans policy and reports contract

Migrations: `20261208180000_v2_loan_policy.sql`, `20261208190000_v2_reports.sql`.

- `group_rules` gains `max_loan_pct_bps` and `max_loan_term_days`; `issue_loan`
  enforces them against the pool (member savings, account 2010).
- Treasurer reports (committee, read-only, server-computed): trial balance,
  cash book, outstanding loans, audit trail. Client access is through
  `useReports()` in `src/v2/lib/reports/useReports.ts`.

## Slots and proofs contract

Migrations: `20261208200000_v2_slots.sql`, `20261208210000_v2_proofs.sql`.

- `organization_members.slots` (default 1) scales what a member owes and is paid;
  `set_member_slots` (money officer, logged) changes it; `open_cycle` multiplies
  obligations by slots.
- `signed_proof_url` authorizes the caller (committee or the submitting member)
  and returns the stored path from the private `payment-proofs` bucket (reused
  from legacy). The app creates the short-lived link itself with the storage-js
  client (`createSignedUrl(path, 300)`). Upload path is
  `payment-proofs/<auth.uid()>/<file>`.

## Banking-grade separation, arrears, exit and advances contract

Migrations: `20261208220000_v2_member_statuses.sql` (enum only),
`20261208230000_v2_rules_statements.sql`, `20261208233000_v2_fifo_exit.sql`.

- `org_member_status` gains `resigned`, `deceased`, `expelled`. Members are
  archived, never deleted.
- `group_rules` gains `loan_interest_model` (`flat_simple` default |
  `monthly_accruing`), `loan_late_penalty_minor`, `funeral_benefit_minor`,
  `funeral_waiting_period_days`. `monthly_accruing` = simple interest on the
  outstanding principal per whole month since issue.
- `member_statement` returns separate `savings_balance_minor` (2010),
  `advance_credit_minor` (2020), and `active_loan` columns with derived
  `is_overdue` (due_on < today and outstanding > 0). 2010 is never offset
  against 1300/1310 automatically.
- `record_loan_penalty` (money officer) adds to the loan's outstanding interest
  (recognised as income on payment); `mark_loan_defaulted` sets a loan defaulted
  manually.
- `treasurer_arrears_register` lists open obligations past `due_on`, grouped by
  line, with missed-cycle sequences and total arrears.
- FIFO: `verify_payment` already allocates obligations oldest-first
  (`order by due_on`); `record_payment` inherits it. `open_cycle` now draws down
  advance credit (2020) against the new obligation (full → paid, partial →
  reduces amount_due).
- `settle_member_exit` (treasurer/owner) computes savings and outstanding loans,
  optionally offsets the loan, pays the net, archives the member, and can open
  the funeral event for a death.

Client access: `useReports().arrears`, `useStokfella().recordLoanPenalty`,
`useRegister().settleMemberExit`, and the reshaped `usePool().statement`.

## Backdating, emergency events, joining fee and realtime contract

Migrations: `20261209000000_v2_backdating.sql`,
`20261209010000_v2_emergency_fees.sql`, `20261209020000_v2_realtime.sql`.

- Officers backdate money records: `verify_payment`, `record_payment` and
  `record_funeral_contribution` take an optional entry/paid date; `add_member`
  takes a `joined_on`. The journal carries the business date; `created_at` still
  records entry time. `open_cycle` only obligates members who had joined by the
  cycle start (late joiners read 🅾️, not ❌).
- `funeral_events.kind` is `funeral` (default) or `emergency`; one collection
  and handover flow for both.
- Joining fee is optional: `group_rules.joining_fee_enabled` + `joining_fee_minor`,
  `organization_members.joining_fee_due_minor` set by `add_member`, and
  `record_joining_fee` to capture payment (posts to 4030).
- Realtime is enabled on `org_payments`, `cycles` and `obligations`. The client
  subscribes with an `organization_id=eq.<orgId>` filter; RLS still applies.

## Operator hub contract (multi-tenant management + SaaS billing)

Migrations: `20261209040000_v2_suspension_guard.sql`,
`20261209050000_v2_operator_hub.sql`.

- `private.is_org_active`; `is_money_officer` and `is_member_officer` now also
  require the organisation to be active, so suspending a society locks money and
  membership-officer writes at the database level while reads stay open.
- Operator RPCs (platform operators only, metadata never member data):
  `operator_tenant_list` (name, template, seat count, status, derived
  last-activity, plan), `list_billing_plans`, `list_subscriptions`,
  `list_invoices`, `suspend_organization`, `activate_organization`,
  `archive_organization`, `assign_subscription`, `record_invoice`,
  `mark_invoice_paid`, `set_operator_role`.
- `platform_operators.operator_role` (`owner` | `operator` | `support`);
  `billing_plans` (tiered bands, seeded with placeholder prices),
  `subscriptions`, `invoices` — manual SaaS billing, decoupled from group money.
- Privilege matrix: `owner` = everything incl. `set_operator_role`;
  `operator` = view + tenant lifecycle + billing writes; `support` = view only.
  The first owner is bootstrapped (any operator may name the first owner when no
  owner exists); the last owner cannot be demoted.
- **Platform-catalogue exception:** `billing_plans` is the shared pricing
  catalogue for the whole platform and intentionally has no `organization_id`
  (it is not a tenant record). `subscriptions` and `invoices` are tenant-scoped.
- Client access through `useOperator()` in `src/v2/lib/operator/useOperator.ts`.

## Shell, bulk import and catch-up contract

Migrations: `20261209100000_v2_import.sql`, `20261209110000_v2_shell_reads.sql`,
`20261209120000_v2_raf_subkind.sql`.

- Bulk backdated import: `import_roster` (member officer) and `import_payments`
  (money officer) take JSONB arrays, are per-row-reporting and idempotent
  (`org_payments.client_ref`). `open_cycle` multiplies by `slots` only for
  `contribution_pool`; burial/funeral owe one share.
- Shell reads (server-computed, no client sums): `my_groups_summary`,
  `member_activity`, `member_catch_up`, `officer_overview`, `statement_export`.
- Catch-up freeze: `organizations.catch_up_freeze` + `set_catch_up_freeze`
  (money officer).
- RAF: `funeral_events.subkind` free-text label on `kind = emergency`.
- Client access through `useShell()` / `useGroupsSummary()` in
  `src/v2/lib/shell/useShell.ts`.

## Definition of done for a screen

- Uses `useOrg()`; no direct table queries; no `organization_id` from the route
  treated as proof of access.
- Loading, empty, error, and disabled states are real, not decorative.
- Works at 360 px, one hand, keyboard-safe, safe-area aware.
- No invented fields — types come from `src/v2/lib/types.ts`.
- One signed-in journey walked end to end before it is called done.

## Commands

```sh
npm run dev
npm run build
npm run lint
npm run test
```

Apply SQL in the Lovable Cloud / Supabase SQL editor on the **v2 project**, then
update `APPLIED.md`. Git never auto-applies migrations.

## Current phase

P2: ledger and contributions pool. P1 tenancy and the six onboarding screens are
live; the isolation check is pending real accounts. Do not build statements or
loans against the ledger until the pool migration is applied and a contribution
has been verified end to end.
