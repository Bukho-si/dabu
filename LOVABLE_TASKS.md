# Lovable tasks — next

Read `AGENTS.md` first. Apply verbatim, mirror to `drizzle/migrations`, and do
not rewrite SQL. If a migration errors, stop and report the exact message.

## 1. One migration left to apply

All migrations through `drizzle/migrations/0027` are applied. Apply this one,
verbatim, and mirror to drizzle:

`20261209030000_v2_join_backfill.sql` — checksum `0209eb4f27dc`

It backfills obligations when a member is added with a join date on or before an
already-open cycle's start, so they read ❌/✅ instead of 🅾️ and their cash
counts for the week. No screen change needed; the register/record-cash flows are
unchanged.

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
