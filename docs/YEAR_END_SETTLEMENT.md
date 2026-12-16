# Year-end settlement rules — memory

Real-world lessons from running a stokvel year-end, and the model Dabu must
enforce. Locked decisions are marked **[LOCKED]**.

## The four issues and their resolutions

### 1. Flexible subscriptions (no hard-coded slot multiples)
- Problem: locked slot amounts (R150/R300) couldn't match real bank slips (R500/R700/R1,000).
- Resolution: **open amount field** on the member's payment; the treasurer verifies the slip 1:1; the money lands in the member's savings.
- Dabu state: the backend already accepts any amount (`submit_payment`/`record_payment`), FIFO-settles dues and parks excess in advance credit `2020`. The change is the **Contribute screen** making the amount editable. **Frontend.**

### 2. Loans — flat 1× interest, no compounding, manual penalties
- Problem: compound interest ballooned; interest earned vs phantom uncollectible interest was untrackable.
- Resolution: interest is added **once at disbursement**; no compounding; manual Rand penalties with a committee reason; realised profit = upfront interest + approved penalties.
- Dabu state: `flat_simple` already does this. **[LOCKED] Remove `monthly_accruing` entirely** so no group can ever compound. `record_loan_penalty` already does manual penalties.

### 3. Savings-offset settlement (forfeit profit share)
- Rule: a member current on subs but defaulted on a loan → take loan **principal** from savings, **waive interest**, **no profit share**.
- Dabu state: new. `settle_loan_from_savings` (see build spec).

### 4. Total defaulters (loan + subs, never paid)
- Rule: write off the loan as bad debt, evict the member, isolate from the dividend pool.
- Dabu state: new. `write_off_loan` (see build spec).

## Locked decisions

1. **[LOCKED] Profit distribution = slot weighting.** Eligible member's share =
   total profit × (their slots ÷ total slots of all eligible members).
2. **[LOCKED] Rule A principal shortfall is carried** into the new season as an
   open receivable (the loan is reduced, not closed).
3. **[LOCKED] Waived interest is permanently written off**, never deferred. In
   flat-simple terms this just zeroes the loan's outstanding interest — nothing
   was posted as a receivable, so no income is ever recognised.
4. Default: **subs arrears do not disqualify**; only loan default / write-off
   flips the profit-share flag. (One-line change if this should differ.)

## Build spec (backend, in order)

1. `profit_share_eligible boolean default true` on `organization_members`;
   `6010` Bad debt / unrecoverable expense account; remove `monthly_accruing`;
   `profit_earned(org)` read = `4010` interest + `4020` penalties.
2. `settle_loan_from_savings(org, loan)` — Dr `2010` by `min(savings, principal)`,
   Cr `1300`; zero waived interest; if principal remains, stay `active` (carried)
   else `settled`; flip `profit_share_eligible = false`; audit.
3. `write_off_loan(org, loan)` — consume small savings against principal; write
   unrecovered principal to `6010`; zero interest; mark defaulted; expel member;
   `profit_share_eligible = false`.
4. `distribute_profit(org)` — split `4010` + `4020` slot-weighted among
   `profit_share_eligible = true`, post Dr `4010`/`4020` → Cr `2010` per member.

Frontend (owner): editable amount on Contribute; Settle from Savings / Write Off
buttons; profit-earned figure; dividend view.

## Follow-up observations (planned, not built)

### A. Exit settlement sign-off (undisputed, transparent)
Any member who leaves during the year — resigned, deceased, expelled — needs a
documented settlement **agreed by both parties and signed off by officials**, so
nothing is disputable later.

Proposed model:
- `settlement_agreements` table: org, member, reason, savings_minor,
  loan_principal_minor, loan_interest_minor, net_payout_minor, channel,
  agreed_at, member_acknowledged, signed_off_by (officer), reference, a
  generated settlement number.
- `settle_member_exit` writes this record (not just an audit line), requiring
  both the member (or their representative) and an official to acknowledge.
- A downloadable settlement slip (PDF/WhatsApp) both parties keep.

### B. Follow-up committee for bad debt (recovery)
A separate committee chases defaulters in the new season. Defaulters pay the
committee; the committee remits to the main; it is accounted.

Proposed model:
- `1040` Recovery in transit (asset) — money the committee has collected but not
  yet remitted.
- `recover_bad_debt(org, loan, amount, collector)` — Dr `1040`, Cr `6011` bad
  debt recovered (income); track recovery against the written-off loan.
- `remit_recovery(org, amount)` — committee hands cash to the main: Dr `1010`/`1020`, Cr `1040`.
- `loan_recoveries` table links each recovery to the loan and collector.

### C. Members who give up slots mid-year — finalized
Two flows, both official-sign-off, full audit.

**Relinquish (drop a slot):**
- Immediate target drop: future cycles use the lower count (`open_cycle` already
  does this via `set_member_slots`); no arrears for the dropped slot.
- Locked savings: contributions already made stay in `2010` and are returned at
  year-end payout (no clawback). Already the case.
- Fair profit share: slot-cycles-over-the-year weighting (sum of
  `obligation.amount_due ÷ cycle.amount`), so they're credited for the period
  they actually funded. Resolves the earlier open decision.

**Slot transfer (to another member):**
- Requires Treasurer/Chair approval before anything shifts.
- Equity shift on approval: the relinquished slot's accumulated contribution
  balance and its ongoing weekly obligation move to the receiving member.
- New: `slot_transfers` table (from_member, to_member, slots, value_minor,
  approved_by, approved_at) + `transfer_slot` RPC that posts Dr from-member
  `2010` / Cr to-member `2010` for the slot's value and adjusts both members'
  slots (−1 / +1).
- Open decision: is a slot's "accumulated balance" a **pro-rata share** of the
  member's savings (`savings ÷ slots`), or a **per-slot ledger** (more precise,
  bigger schema)? Recommend pro-rata first.

## Member credit tiers (auto-computed)

Reward good repayment with better credit access. Profit share is **not** affected —
it stays slot-weighted, so savers still earn a dividend and borrowers don't just
get their own interest handed back.

- Computed **on-demand** from loan history (like "overdue"), never stored, so it
  can't drift and is always explainable to a member.
- Inputs: loans repaid on time (no penalty, not defaulted), penalty history,
  defaulted/written-off loans, months of membership.
- Default tiers (accepted as defaults; the committee may tune the numbers later):
  - **Standard** — everyone, including savers with no loans.
  - **Silver** — ≥ 1 loan repaid on time, no penalties, no defaults.
  - **Gold** — ≥ 3 loans repaid on time, zero penalties, no defaults, ≥ 6 months
    membership.
- Effect: scales the borrowing cap (`max_loan_pct_bps`): Standard ×1.0, Silver
  ×1.5, Gold ×2.0. Replaces the single flat cap in `issue_loan`.
- Committee can override a tier manually with an audit note (rare).

## Locked decisions (final — developer recommendations accepted)

- Cash deposit fee: **club absorbs** — member credited the full slip amount, `5010` takes the fee.
- EFT / immediate-clear fee: **club pays** → `5010`.
- Monthly account + SMS fees: **club pays** → `5010`.
- Bank interest earned: **group income** → `4040`, feeds the profit pool.
- Unidentified deposits: **hold in suspense** (`2090`) until claimed.
- Slot transfer value: **pro-rata** (`savings ÷ slots`).
- Recovery committee: a **named collector inside the group**, not a separate tenant.
- Credit tiers: **auto-computed**, Standard / Silver / Gold with the default thresholds and ×1.0 / ×1.5 / ×2.0 caps.
- Profit share: **slot-weighted** (slot-cycles over the year).

All rules are now decided. Ready to build.
