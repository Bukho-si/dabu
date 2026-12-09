# Lovable tasks — next

Read `AGENTS.md` first. Apply verbatim, mirror to `drizzle/migrations`, and do
not rewrite SQL. If a migration errors, stop and report the exact message.

## 1. Three migrations applied (2026-12-08)

Applied verbatim as drizzle `0028`–`0030`; source checksums matched:

1. `20261209030000_v2_join_backfill.sql` — `0209eb4f27dc` (backfill obligations for mid-cycle joins)
2. `20261209040000_v2_suspension_guard.sql` — `92f11c235223` (suspend locks money writes)
3. `20261209050000_v2_operator_hub.sql` — `bcf8cd7a00cd` (tenant list, lifecycle, tiered billing)

## 1. Four migrations to apply (in order)

Apply verbatim, mirror to `drizzle/migrations`:

1. `20261209070000_v2_anon_revoke.sql` — `58e1faa14fd5` (anon EXECUTE revoke)
2. `20261209100000_v2_import.sql` — `e7b48b9c2662` (bulk roster + payments import, slots off outside pool)
3. `20261209110000_v2_shell_reads.sql` — `aca20eec9e2b` (home cards, activity feed, catch-up, officer overview, statement export, freeze)
4. `20261209120000_v2_raf_subkind.sql` — `f8b9677c9607` (RAF subkind label)

## 2. Build the bank-style shell

From `docs/UX_FLOW_V2.md` and `useShell()` in `src/v2/lib/shell/useShell.ts`:

- **Home** — group-card carousel from `my_groups_summary()`, catch-up banner, quick actions, active loan card.
- **Activity** — compact feed from `member_activity()`, statements tab.
- **More** — groups, rules, about.
- **Officers tab** (4th tab) — workstation from `officer_overview()` + register + verify + financials + members.
- **Catch-up** — `member_catch_up()` + the freeze flag; lock the app to catch-up mode when frozen.
- **Import** — CSV → `importRoster` (secretary) then `importPayments` (treasurer), showing per-row results.

Terminology (binding, per `docs/UX_FLOW_V2.md`): Stokfella = rounds/slots/loans; Burial = claims/benefits (no slots, no loans); RAF = emergency event; Officers = verify/record cash/arrears.

## 2. Operator control room built and live-tested

From `useOperator()` in `src/v2/lib/operator/useOperator.ts`:

- **Tenant directory** — list every society (name, template, seat count, status,
  derived last-activity, plan) with suspend / activate / archive actions.
- **Billing** — list plans (tiered bands), assign a plan + seat snapshot,
  record an invoice and mark it paid. Manual tracking only — no gateway yet.
- **Operators** — show and change operator roles (owner / operator / support).

The operator screen shows tenant metadata only; there is no member-level data in
any operator RPC.

## 3. Keep the suite honest

- [ ] 10 legacy Hustlers Fund role-matrix tests fail (pre-existing). Either fix
      the legacy role matrix or retire those assertions.
- [ ] Later, not blocking: monthly accrual journal entries for
      `monthly_accruing` interest (currently computed on read).

Everything else on the previous list is done and applied.

## 2. Walk the journeys with a real account

The system is feature-complete. What is missing is not code — it is a person
using it:

- [ ] Two accounts, each creating its own group, then the isolation read-back.
- [ ] One contribution submitted and verified, then read on the statement.
- [ ] One funeral or emergency event: open, collect across the lines, hand over, close.
- [ ] One round: create, collect, pay a member out of their own savings.
- [ ] One loan: issue, repay, penalise, mark defaulted, read the history.
- [ ] One exit: settle a resigning member with the offset and payout channel choices.

## 3. Keep the suite honest

- [ ] 10 legacy Hustlers Fund role-matrix tests fail (pre-existing). Either fix
      the legacy role matrix or retire those assertions so the suite is green.
- [ ] Later, not blocking: monthly accrual journal entries for
      `monthly_accruing` interest (currently computed on read).

Everything else on the previous list is done and applied.

---

## Status update — 2026-12-08 (Lovable)

Done and applied (verbatim, checksums matched):

- `20261208235000_v2_loan_module.sql` (`98401562da51`) — "Mark defaulted" and loan history timeline on Loans.
- `20261209000000_v2_backdating.sql` (`a44506c11f55`) — date pickers (default today) on Record cash, Add member, funeral/emergency contributions.
- `20261209010000_v2_emergency_fees.sql` (`ea010c453af8`) — Funeral / Emergency choice; joining fee switch + amount on rules; "Record joining fee" on Register.
- `20261209020000_v2_realtime.sql` (`4cff04754157`) — live updates on Verify and Register (filtered by `organization_id`).

Note for co-developer: `src/v2/lib/register` `recordPayment` gained an optional
`paidOn` (passes `p_paid_on`) — a Lovable edit in your area, needed for the backdate picker.

Still open:
- Walk each journey with a real treasurer account (none tested with real accounts yet).
- Later, not blocking: monthly accrual journal entries for `monthly_accruing` interest (currently computed on read).
- 10 legacy Hustlers Fund role tests fail (pre-existing, unrelated to v2).

## Housekeeping — 2026-12-08 20:10 UTC (Lovable)

Refreshed this file and `DEEPSEEK_HARNESS_TASKS.md`: the old stokfella apply and
linking items are closed (applied as `0015`, launcher Live), and the stale
backend blockers are archived with their checksums. `DABU_MAP.md` now lists every
module at its real status.

## Corrected handoff outcome — 2026-12-08 21:04 UTC (Lovable)

- All three updates applied in order, byte-identical; APPLIED.md records these applies.
- `/platform/societies` directory/lifecycle and `/platform/billing` plans, subscriptions, invoices are built through useOperator. Operator saved-role controls and first-owner setup are built.
- Live test operator: plan assignment, R12.34 invoice pending → paid → reload, suspend → activate → archive, first-owner appointment, support role save/reload, last-owner demotion refusal. 360px and desktop checked; 72 Dabu tests pass, preview build OK.
- Both temporary operator grants revoked. Two clearly named archived test societies remain; original operator role unchanged.
- Do NOT certify full least privilege: legacy platform_grant_operator/review/revoke still accept support, and settle_member_exit owner fallback bypasses suspension. Forward fixes required from co-developer; detailed reproduction in DEEPSEEK_HARNESS_TASKS.md.
- No src/v2/lib or AGENTS.md edits. Shared App routes added per requested handoff.
