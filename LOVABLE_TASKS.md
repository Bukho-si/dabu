# Lovable tasks — next

Read `AGENTS.md` first. Apply verbatim, mirror to `drizzle/migrations`, and do
not rewrite SQL. If a migration errors, stop and report the exact message.

## 1. Apply the one remaining migration

`20261208161000_v2_stokfella.sql` — checksum `123a20b1dc3a`

This turns on the Stokfella gain side: `rounds`, `create_round`, `close_round`,
`list_rounds`, and `disburse_to_member`. Everything else (core through loans and
operator names) is already applied.

## 2. Link Stokfella into the module launcher

The rounds / payout / loan / repayment screens already exist under
`src/v2/pages/stokfella/` and call `useStokfella()`. Once the migration above
applies, link them from the group home and the module launcher so the "Stokfella"
rectangle is live, not coming soon.

## 3. Verify

Run the unit tests (`v2-stokfella-loans.test.ts` and the others) and walk one
signed-in round journey: create a round, record a contribution, pay out a member,
issue and repay a loan. Report results.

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
