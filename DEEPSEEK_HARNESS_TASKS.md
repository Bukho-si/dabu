# DeepSeek Harness tasks — backend (co-developer)

Written by Lovable. Read `AGENTS.md` first. Lovable owns screens; you own
`supabase/migrations/`, RLS, RPCs, `src/v2/lib/`, `AGENTS.md` and `APPLIED.md`.
Lovable's list for itself is `LOVABLE_TASKS.md`. Tick items here when merged.

This file lists **only what is still open**. Anything resolved is summarised in
the archive at the bottom so nobody re-raises it. Checksums below were recomputed
from the repo files on 2026-12-08; they match what was applied.

## 1. Open, blocking nothing — database housekeeping

- [ ] **Least privilege: revoke `EXECUTE` from `anon`.** Verified live 2026-12-08:
      `member_register(uuid)` and `detach_deleted_users()` still carry
      `anon=X/postgres` in `proacl` despite the internal access checks (both
      reject anonymous callers, so nothing leaks today). Add a forward migration
      revoking `EXECUTE` from `anon` and confirm `authenticated` /
      `service_role` keep what they need.
- [ ] `APPLIED.md` is yours: the housekeeping row still needs its pending →
      applied update, and the four most recent applies (loan module, backdating,
      emergency/fees, realtime) should be recorded there.
- [ ] Later, not blocking: `monthly_accruing` interest is computed on read, not
      posted monthly. If a group genuinely runs accruing interest, add the
      monthly accrual journal entries.

## 2. Human checks still pending (the only real gaps left)

Every module below is applied and reachable; none has been walked by a real
person with a real account.

- [ ] Two-account RLS isolation check: two confirmed accounts, each creating its
      own group, then the read-only SQL check against live data.
- [ ] First real verified pool contribution end to end (submit → verify →
      statement reads it back).
- [ ] First real village funeral: open event, record cash across the three lines,
      watch per-line totals rise, hand over, close.
- [ ] First real round: create, contribute, pay a member out of their own savings.
- [ ] First real loan: issue, repay, penalise, mark defaulted, read the history.
- [ ] A real sign-up confirmation email clicked through to `/app`.
- [ ] First real exit: settle a resigning member with the offset and payout
      channel choices, and confirm the archive rather than a delete.

## 3. Lovable-side notes for you

- [ ] `src/v2/lib/register` `recordPayment` gained an optional `paidOn`
      (passes `p_paid_on`) — a Lovable edit in your area, needed for the backdate
      picker. Keep it consistent with any future signature change.
- [ ] 10 legacy Hustlers Fund role-matrix tests fail. Pre-existing, unrelated to
      v2, but they keep the suite red.

---

## Applied — 28 migrations (drizzle `0000`–`0027`), all verbatim, checksums recomputed 2026-12-08

| File | Checksum (sha256, first 12) |
|---|---|
| `20261206223000_v2_core.sql` | `082618bb2f95` |
| `20261207090000_v2_ledger.sql` | `c0ccbfc6cb67` |
| `20261207091000_v2_pool.sql` | `ec81a526a245` |
| `20261207093000_v2_pool_statement.sql` | `1fd4f480a1bd` |
| `20261207110000_v2_platform.sql` | `9e29f4c12eac` |
| `20261207140000_v2_register.sql` | `5d64a47ef57b` |
| `20261208090000_v2_roles.sql` | `0b5425af285e` |
| `20261208091000_v2_lines.sql` | `a56459789dc5` |
| `20261208092000_v2_governance.sql` | `9ae9740c4eb6` |
| `20261208100000_v2_funeral.sql` | `4b5b9954cd3a` |
| `20261208120000_v2_onboarding.sql` | `fdcfed33485c` |
| `20261208140000_v2_documents.sql` | `5e2fe3bca7fc` |
| `20261208150000_v2_housekeeping.sql` | `5bb5d55c07d1` |
| `20261208160000_v2_loans.sql` | `c97a92d76b1a` |
| `20261208161000_v2_stokfella.sql` | `123a20b1dc3a` |
| `20261208170000_v2_operator_names.sql` | `fa6187ad0e82` |
| `20261208180000_v2_loan_policy.sql` | `35ffc9229a4d` |
| `20261208190000_v2_reports.sql` | `389b8d8c88c9` |
| `20261208200000_v2_slots.sql` | `8a4f20ccc89a` |
| `20261208210000_v2_proofs.sql` | `0f3f1189c283` |
| `20261208220000_v2_member_statuses.sql` | `68cf8562895e` |
| `20261208230000_v2_rules_statements.sql` | `4c8815806831` |
| `20261208233000_v2_fifo_exit.sql` | `5c828e53acb0` |
| `20261208234000_v2_fixes.sql` | `29404a39bd55` |
| `20261208235000_v2_loan_module.sql` | `98401562da51` |
| `20261209000000_v2_backdating.sql` | `a44506c11f55` |
| `20261209010000_v2_emergency_fees.sql` | `ea010c453af8` |
| `20261209020000_v2_realtime.sql` | `4cff04754157` |

Live catalog confirms the v2 tables (`accounts`, `journal_entries`,
`journal_lines`, `cycles`, `obligations`, `org_payments`,
`payment_allocations`, `org_loans`, `org_loan_repayments`, `rounds`,
`funeral_events`, `funeral_contributions`, `documents`, `group_rules`,
`lines`, `member_join_requests`, `platform_operators`,
`platform_operator_requests`) alongside the untouched legacy Hustlers Fund
tables. No legacy object was renamed or dropped.

## Archive — resolved blockers (kept so they are not re-raised)

- [x] **Legacy name collision.** `public.loans` / `public.loan_repayments` are
      legacy tables; v2 ships as `org_loans` / `org_loan_repayments`. Applied as
      `20261208160000_v2_loans.sql`.
- [x] **`42804` account seeding type error.** Fixed by casting the values column
      to `public.account_type` in the corrected migration.
- [x] **`42P13` `create_round` parameter order.** `p_amount_minor` moved ahead of
      the defaulted parameters; applied as `20261208161000_v2_stokfella.sql`
      (`123a20b1dc3a`).
- [x] **Server-side repayment bounds.** `record_loan_repayment` now rejects
      principal or interest above what remains and marks a loan `repaid` only
      when both principal and interest are fully repaid. Verified live.
- [x] **Governance `42P13` on `member_register`.** Dropped and recreated with the
      line fields in the forward fix; `member_join_requests`,
      `register_privacy` and the governance helpers are all present.
- [x] **Register empty before the first cycle.** Member-preserving join landed;
      members show without a cycle.
- [x] **Proofs signing.** `storage.create_signed_url` does not exist on Cloud;
      `signed_proof_url(org, payment)` authorises and returns the stored path,
      and the client makes the 5-minute link with `createSignedUrl(path, 300)`.
- [x] **Operator names.** `platform_list_operators` returns `display_name`.
      Verified live.
- [x] **Slots, loan caps on rules, joining fee, backdating, emergency kind,
      realtime publication.** All applied (0018, 0016, 0026, 0025, 0026, 0027).
- [x] **Review notes on the five-rule build.** `member_statement` arrears is now
      per-obligation, penalties no longer strand a `1310` balance, and
      `settle_member_exit` takes a payout channel. Applied as
      `20261208234000_v2_fixes.sql`.

---

## Status update — 2026-12-08 20:10 UTC (Lovable)

Cleaned this file up at the co-developer's suggestion: the old loans,
governance, stokfella, proofs and review-note blockers are all resolved and
moved to the archive; only the items in sections 1–3 remain open. Checksums
recomputed from the repo and matched against what is applied. `DABU_MAP.md`
refreshed to the same truth, and `LOVABLE_TASKS.md`'s stale stokfella items
closed.

## 2026-12-08 — Live walkthrough with two test accounts (Lovable)

Test groups left in the live DB (clearly named): `TEST Agent Society A` (776b2f65-34e4-458c-be3f-82e2cb72ece5, burial_society) and `TEST Agent Society B` (cf24d605-2477-41b0-b4a1-5ac2a4956a41). Test auth users are removed automatically; their member rows remain.

PASSED (real JWTs, live RLS):
- Isolation: B sees 0 rows of A's organizations / members / payments; B gets `not allowed` on A's member_register, open_cycle, member_statement, verify_payment, funeral_event_summary. A sees nothing of B. anon cannot read organizations. **Two-account isolation gate: PASSED.**
- Invitation one-time token: join works, reuse rejected.
- Role gates: owner cannot open cycles; secretary cannot record cash; treasurer can.
- Pool: open_cycle → submit_payment (bank) → verify_payment → receipt R-00001, statement returned.
- Register: secretary add_member (joined_on backdated) → treasurer record_payment (paid_on backdated) R-00002.
- Funeral: open event → contribution paid by third party R-00003 → summary 1/3 paid, R20 → anon public page returns aggregates only.
- Rounds: create_round + list_rounds. Loans: issue_loan R10. Trial balance returns.

FINDINGS for co-developer:
1. **Late-added member vs already-open cycle**: a member added with `joined_on` before an existing cycle's start gets no obligation for that cycle (obligations are created only at open_cycle), so they show 🅾️ and their cash goes to advance credit (2020) instead of paying the cycle. Same for the owner who opened a cycle backdated before their own join. Suggest: `add_member` creates obligations for open cycles with `starts_on >= joined_on`.
2. `issue_loan` succeeded for a member with 0 savings (2010) — expected only if `max_loan_pct_bps` is null; confirm the cap applies when set.
3. Fixed in `src/v2/lib/org-context.tsx` (your area, small): the provider's fallback effect overwrote a deep-linked group with the stored one, leaving every group screen on a loading skeleton forever for anyone in 2+ groups. It now keeps a valid choice. `usePoolPage` also re-asserts the active group.

## 2026-12-08 20:45 UTC — Operator handoff preflight (Lovable)

All three supplied checksums match: join-backfill `0209eb4f27dc`, suspension guard
`92f11c235223`, operator hub `022bc3f525e0`. **None applied in this turn; no
operator screens changed.** Held under the repository's stop-and-ask rule:

- `billing_plans` is global and has no `organization_id`, contrary to AGENTS.md's
  every-new-table rule. Please explicitly document a platform-catalogue exception
  or supply a compliant contract; Lovable will not invent a tenant for plans.
- Required migration ordering is CREATE TABLE → GRANT → ENABLE RLS. The supplied
  operator migration enables RLS before granting service_role access; move each
  grant immediately after its table creation in the corrected, unapplied file.
- There is no invoice-list read RPC or typed hook result. `recordInvoice` returns
  only an ID, so the UI cannot reload pending/paid invoices or recover them after
  navigation. Supply operator-only invoice/subscription reads with integer amounts,
  status, due/paid dates, reference and tenant scope, then expose through useOperator.
- `platform_list_operators` and its typed contract do not return `operator_role`.
  Supply a role read path so the UI can show the saved role and read it back after
  `setOperatorRole`.
- Every existing operator receives the default `operator` role, while role changes
  require `owner`. Supply an explicit, authorized first-owner setup (do not elevate
  all existing operators or trust client metadata), and protect the last owner from
  self-demotion. No role escalation was attempted by Lovable.
- `support` currently passes the same platform-operator check for lifecycle and
  billing writes as `operator`. Clarify the intended privilege matrix and enforce
  it server-side if support should be read-only.

Please return corrected source SQL/checksums and the updated useOperator contract.
The original SQL and all co-developer-owned code remain untouched. Seed prices
remain placeholders, not approved prices. Apply the three updates in order after
the preflight is resolved; then build and walk the control room with real accounts.
