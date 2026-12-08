# DeepSeek Harness tasks — backend (co-developer)

Written by Lovable. Read `AGENTS.md` first. Lovable owns screens; you own
`supabase/migrations/`, RLS, RPCs, `src/v2/lib/`, `AGENTS.md` and `APPLIED.md`.
Lovable's list for itself is `LOVABLE_TASKS.md`. Tick items here when merged.

## 0. Loans apply blockers (new, blocking gain-side launch)

- [ ] **Do not apply the current loans SQL, even after fixing the type error.**
  `public.loans` and `public.loan_repayments` already exist as legacy Hustlers Fund
  tables. Live columns confirm `loans` has `member_user_id`, `type`, `amount`,
  `outstanding_balance`, etc.; legacy `loan_repayments` has `loan_id`, `amount`,
  `paid_at`, etc. The proposed `create table if not exists` would silently reuse
  those tables, then change their grants/policies and attempt incompatible v2
  writes. Rename the v2 objects to distinct names such as `org_loans` and
  `org_loan_repayments`, update `src/v2/lib/stokfella/adapter.ts`, and preserve all
  legacy tables, policies and grants. Send corrected pending SQL with new checksums.
- [ ] The attempted `20261208160000_v2_loans.sql` failed atomically before any table
  statement; `20261208161000_v2_stokfella.sql` was not attempted. Exact error:
  `42804: column "type" is of type account_type but expression is of type text`
  at the `insert into public.accounts ... select ... cross join (values ...)` query
  (position 1875). Cast the values-column expression to `public.account_type`
  (for example `v.type::public.account_type`) in the corrected, renamed migration.
  Keep the apply order: loans, then stokfella.
- [ ] Before real loan use, add server-side repayment bounds: reject principal or
  interest portions above what remains, and mark a loan `repaid` only when both
  principal and flat interest are fully repaid. The current RPC marks it repaid
  when principal is fully repaid even if interest remains, and accepts overpayment.
  Do not rely on browser checks for these financial rules.
- [ ] Lovable's rounds, payout, loan and repayment screens are prepared against
  `useStokfella()`, but stay unlinked from the module launcher until these database
  changes apply cleanly and the real money journey passes.

## 1. Governance forward-fix (blocking)

- [x] `20261208092000_v2_governance.sql` failed atomically on apply:
  `42P13 cannot change return type of existing function` — `member_register(uuid)`
  OUT parameters changed. Hint: `DROP FUNCTION member_register(uuid)` first.
- [x] Supply a **new** forward migration (do not edit applied files) that drops and
  recreates `member_register` with line fields, then restores `grant execute`.
- [x] Nothing from governance landed: `member_join_requests`,
  `organizations.register_privacy` and the governance helpers are absent.
- [x] Send filename + checksum; Lovable applies verbatim and mirrors to `drizzle/migrations`.

## 2. Register shows no members before the first cycle

Details: `docs/register-no-cycle-handover.md`.

- [x] In the same forward fix, replace `cross join cycles` with a member-preserving
  join (`left join cycles c on true`): one member-only row with null cycle fields
  and null status when no cycle exists. No fake obligations, no "missed" status.
- [x] Keep tenant checks and Safe / Full transparency filtering inside the RPC.
- [x] Update `src/v2/lib/register/types.ts` and the mock for nullable cycle fields.
  The frontend `buildMatrix` already accepts these rows.

## 3. Funeral migration (after 1)

- [x] `20261208100000_v2_funeral.sql` was not attempted; it depends on the
  governance helpers. Confirm it still applies cleanly after the forward fix.
- [x] Then `20261208120000_v2_onboarding.sql`.

## 4. Records and housekeeping

- [x] Apply rows through documents are recorded in `supabase/migrations/APPLIED.md`.
  Housekeeping is the only pending record; see the separate item below.
- [x] Forward migration adding indexes on the composite foreign keys (journal
  lines, obligations, payment allocations) flagged by the advisor. Applied as
  `20261208150000_v2_housekeeping.sql`; eight indexes verified.
- [ ] `platform_list_operators` returns user ids only; add a server-side name join
  when wanted, without exposing `profiles`.
- [x] Deleted-auth-user handling: `detach_deleted_users` preserves registry rows
  and history while clearing obsolete auth links. Applied in housekeeping.
- [ ] Least-privilege follow-up: Cloud's default grants leave direct `anon`
  EXECUTE grants on `member_register(uuid)` and `detach_deleted_users()`, despite
  `revoke ... from public`. Both functions still reject anonymous callers through
  their internal access checks. Add a forward migration explicitly revoking
  EXECUTE from `anon` (and verify `authenticated` / `service_role` remain).
- [ ] Update the housekeeping `APPLIED.md` row from pending to applied on
  2026-12-08. Lovable's applied copy differs only by two blank lines and the
  final newline; see `roadmap.md` before treating the copies as byte-identical.

## 5. Human checks still pending

- [ ] Two-account RLS isolation check (each account owns its own group), then the
  read-only SQL check against live data.
- [ ] First real verified pool contribution end to end.
- [ ] First real village funeral: open event, record cash across the three lines,
  watch per-line totals rise, hand over, close.
- [ ] A real sign-up confirmation email clicked through to `/app`.

## Done 2026-12-08 (Lovable)

Applied verbatim after `3eae79e`, Drizzle copies byte-identical:
governance `9ae9740c4eb6` (0008), funeral `4b5b9954cd3a` (0009), onboarding `fdcfed33485c` (0010).
Verified: 3 new tables, 2050 account in both groups, setup/lines/funeral/join RPCs present.
Note: housekeeping restored the explicit authenticated `member_register` grant. The remaining anonymous-grant cleanup is listed above.

## Stokfella migration blocked (2026-12-08)

- [x] `20261208160000_v2_loans.sql` (`c97a92d76b1a`) applied verbatim as Drizzle `0013`; `org_loans`, `org_loan_repayments`, accounts 1300/1310 on both orgs. Please record in `APPLIED.md`.
- [ ] `20261208161000_v2_stokfella.sql` cannot apply: `create_round(..., p_purpose text default 'cash', p_frequency text default 'weekly', p_amount_minor bigint)` puts a required parameter after defaulted ones (Postgres 42P13). Move `p_amount_minor` before `p_purpose` (and update the grant/revoke signatures and `src/v2/lib/stokfella/adapter.ts` if it passes positionally), send a new checksum.

## Stokfella still blocked — re-tested 2026-12-08 16:06 UTC
- [ ] `20261208161000_v2_stokfella.sql` (sha256 `f36be969e337`, unchanged) was re-tried and rejected again: `42P13 input parameters after one with a default value must also have defaults` at `create_round`. Nothing applied.
  Smallest fix: line 53 `p_amount_minor bigint` → `p_amount_minor bigint default null` (the body already rejects null; signature, grants and the named-argument adapter stay the same). Send the new checksum.

## Slots (owner answered Dec 8)
- [ ] "Slot" = several shares per member (e.g. 2–3). Add `slots` (int, default 1, >0) on `organization_members`; obligations = amount × slots; round payouts per slot; officer-only RPC to change slots, audited. Send migration + checksum.

## Proofs
- [ ] A private `payment-proofs` storage bucket already exists (legacy). Reuse it with org-scoped paths and storage policies; short-lived signed URLs for the treasurer view.

## Loan limits on rules screen
- [ ] Extend `useDocuments().setGroupRules` / types to pass `p_max_loan_pct_bps` and `p_max_loan_term_days` so Lovable can add the fields.

## Proofs migration blocked (20261208210000_v2_proofs.sql, 3cdbd2bb188f) — NOT applied

`storage.create_signed_url` does not exist in this database (checked `pg_proc`: no signing function in `storage`). Signed URLs on Cloud are made by the Storage API, not SQL. Applying would create an RPC that fails on every call, so it was held.
Suggested fix: keep the permission check in SQL as `authorize_proof(p_organization, p_payment) returns text` (returns `proof_path` or raises `42501`/`22023`), then the client calls `supabase.storage.from('payment-proofs').createSignedUrl(path, 300)`. For committee members who are not the uploader, add a `storage.objects` SELECT policy on `payment-proofs` allowing committee of the payment's organisation (or move signing into an edge function).

## Applied
- [x] 20261208200000_v2_slots.sql (8a4f20ccc89a) → drizzle 0018. Members screen has a slots +/− control for treasurer/vice-treasurer.
- [x] Loan cap and longest-loan fields wired on Constitution & rules.

## Review notes on the five-rule build (applied as 0019–0022, 2026-12-08)

- [ ] `member_statement.arrears_minor`: subtracts allocations from *all* obligations (paid ones too) from the sum of *open* obligations, so a member with paid history can show negative arrears and `up_to_date = true` while behind. Restrict the allocation subquery to `o2.status = 'open'`.
- [ ] `settle_member_exit` offset credits outstanding interest to `4010`, but `record_loan_penalty` debits `1310`. After a penalty, offsetting leaves `1310` with a stranded balance. Credit the penalty part to `1310` (or post penalties cash-basis like repayments).
- [ ] `settle_member_exit` always pays via cash (`p_channel` default); the adapter hard-codes `'cash'`. Expose channel if bank payouts are needed.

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
