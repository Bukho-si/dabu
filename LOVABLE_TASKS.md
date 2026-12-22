# Lovable tasks — next

Read `AGENTS.md` first. Apply verbatim, mirror to `drizzle/migrations`, and do
not rewrite SQL. If a migration errors, stop and report the exact message.

## Settlement migrations — partial apply on 2026-12-16

Applied verbatim and mirrored, with source checksums and catalog presence verified:

1. `20261217000000_v2_settlement_accounts.sql` — `903f8e60740b` → Drizzle `0038`
2. `20261217010000_v2_settlement_actions.sql` — `d02f55d7d600` → Drizzle `0039`
3. `20261217020000_v2_profit_tiers.sql` — `45d38554d768` → Drizzle `0040`

**FIXED — table grants added. Apply these two now (new checksums):**

4. `20261217030000_v2_exit_transfer_recovery.sql` — `e6a1bc2f2cba`
5. `20261217040000_v2_bank_reconciliation.sql` — `813d7ccc8da0`

Each table now carries `GRANT SELECT ... TO authenticated` and
`GRANT ALL ... TO service_role` before RLS. Apply both, then the settlement
route, transfer/recovery and bank-reconciliation screens can come online.

## Masikhalisane register backfill (owner trial)

1. Apply `20261222000000_v2_register_history.sql` — `da4f109543a1` (the
   `import_register_history` RPC).
2. Parsed register (354 members, Nkwalini 68 / Sipepa 74 / Mkhethwa 212,
   17 weekly cycles) is in `docs/masikhalisane-register.json`; a ready SQL seed
   is `docs/masikhalisane-import.sql` (replace `<ORG_ID>`, run once after the
   owner creates the village group, then refresh).
3. Build the clean **Name Surname | Tick** register screen for the treasurer
   trial — reads `member_register` (✅ paid / ❌ default / 🅾️ not-joined).

Applied RPCs: `profit_earned`, `member_credit_tier`, `settle_loan_from_savings`,
`write_off_loan`, `distribute_profit`, and the tier-aware `issue_loan`.
Still pending: `transfer_slot`, `recover_bad_debt`, `remit_recovery`,
`record_bank_charge`, `record_bank_interest`, `record_unallocated_deposit`,
`reconcile_deposit`.

Contract: `useSettlement()` / `useProfitEarned()` / `useMemberCreditTier()` in
`src/v2/lib/settlement/useSettlement.ts`.

## Settlement frontend — co-developer built a skeleton, Lovable to finish

I (co-developer) already built a working committee screen that wires all the new
RPCs through `useSettlement()`:

- **Built:** `src/v2/pages/settlement/SettlementAdmin.tsx` — profit card +
  distribute, settle-from-savings / write-off, slot transfer, bad-debt recovery +
  remit, and bank reconciliation (charge / interest / unallocated / reconcile).
  Committee-gated; money actions are treasurer-only. Typecheck clean.

**Lovable to do after the two corrected migrations apply:**
- Mount the route — suggest `/app/:orgId/settlement`, linked from the Officers
  tab (or a tile in the office workstation).
- Replace the raw **UUID text fields** (loan id, member ids) with pickers from
  the outstanding-loans report and the member register.
- Match the styling/copy to the joined shell (the co-developer screen is a plain skeleton).

**Done:** Contribute already accepts an editable exact-slip amount, not a locked
slot multiple; its helper copy now says so explicitly. Officer navigation also
has permanent Cycles and Village lines links, with existing role gates preserved.

Business rules: `docs/YEAR_END_SETTLEMENT.md`.

## 0. JOINED APP — one shell (owner directive, build this first)

The owner wants **one connected app, not separate screens**. Everything below
already has its read contract applied; your job is to build the shell that wires
them, not new screens.

**One shell, one bottom nav (member = 3 tabs; committee = +Officers):**

```
Home      — group-card carousel (my_groups_summary): type badge, my standing
            (Up to date ✅ / Behind ❌ n weeks), headline figure; catch-up banner;
            4 quick actions (Pay / Slip / Statement / Rules, +Loan for stokfella);
            active-loan card.
Activity  — selected group: OVERVIEW | TRANSACTIONS | STATEMENTS.
            Feed from member_activity(); statement from member_statement().
More      — My groups (switch/join), group rules in plain words (get_group_rules),
            "how your money is protected", profile/sign-out.
Officers  — (committee only) header from officer_overview(); action queues
            (verify / missed payments / events-claims); register (member_register
            or event_register for once-off); members; books (trial balance, cash
            book, loans, audit).
```

**Rules:**
1. The group-card carousel is the ONLY entry into a group. No module screen is
   reachable except through a group card (member) or the Officers tab (officer).
2. Do not add more standalone routes or drawers for modules — wire the existing
   module screens into this shell.
3. Every figure comes from the applied read RPCs (`my_groups_summary`,
   `member_activity`, `member_statement`, `member_catch_up`, `officer_overview`,
   `statement_export`, `event_register`). No client-side sums, no invented figures.
4. Preserve per-template terminology and registers (burial = claims/benefits,
   no slots/loans; once-off = collections/register; stokfella = rounds/loans).

## 1. Applied (2026-12-08)

Applied verbatim as drizzle `0028`–`0030`; source checksums matched:

1. `20261209030000_v2_join_backfill.sql` — `0209eb4f27dc` (backfill obligations for mid-cycle joins)
2. `20261209040000_v2_suspension_guard.sql` — `92f11c235223` (suspend locks money writes)
3. `20261209050000_v2_operator_hub.sql` — `bcf8cd7a00cd` (tenant list, lifecycle, tiered billing)

## Applied (2026-12-09)

Applied verbatim as drizzle `0036`–`0037`:

1. `20261209130000_v2_officer_fix.sql` — `ee3c2ee47872` (officer summary fix + funeral title fix)
2. `20261209140000_v2_event_register.sql` — `5ba3904f8a9a` (per-member event register for once-off groups)

Nothing left to apply.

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
