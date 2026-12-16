# Dabu — application map

A single page to navigate what Dabu is, what is built, and where money flows.
Keep this truthful: when a module changes, update its status here in the same
commit. Share it with any co-developer instead of explaining the codebase twice.

Legend:

- ✅ built and applied
- 🧭 built, awaiting real-data verification
- ⬜ planned

## Overview

```mermaid
flowchart TB
  subgraph UI["Screens (React, src/v2)"]
    W[Welcome] --- S[Sign in / up]
    S --- GR[Groups list]
    GR --- CG[Create group]
    GR --- JG[Join by code]
    GR --- GH[Group home + invite code]
    GH --- CY[Cycles]
    GH --- CO[Contribute]
    GH --- VF[Verify payments]
    GH --- ST[My statement]
  end

  subgraph DATA["Client data layer (src/v2/lib)"]
    UO[useOrg]
    UP[usePool]
  end

  subgraph API["Server (Supabase RPCs + RLS)"]
    R1[create_organization<br/>create_invitation<br/>join_organization]
    R2[open_cycle<br/>submit_payment<br/>verify_payment<br/>reject_payment<br/>member_statement]
  end

  subgraph DB["Database (public schema)"]
    T1[organizations<br/>organization_members<br/>invitations<br/>organization_settings]
    T2[accounts<br/>journal_entries<br/>journal_lines]
    T3[cycles<br/>obligations<br/>org_payments<br/>payment_allocations]
  end

  UI --> DATA --> API --> DB
```

## The onboarding journey

One guided path for a brand-new person; a returning member skips straight to the
group switcher. Same routes as before — the flow, not the URL, is what unifies it.

```mermaid
flowchart TD
  W[Welcome: one primary CTA] --> S[Sign in / up]
  S --> C{Email confirmed}
  C -- no --> E[Check your email]
  E --> S
  C -- yes --> A[/app]
  A --> Z{Any groups?}
  Z -- no --> D[Onboarding choice: Create or Join]
  D -- create --> N[/app/new]
  D -- join --> J[/app/join]
  N --> H[/app/:orgId group home]
  J --> H
  H --> X{New group?}
  X -- yes --> K[Checklist: Invite members, Open first cycle]
  Z -- yes --> SW[Group switcher]
```

Returning users with groups land on the switcher, not the onboarding choice.
The platform console (`/platform`) is operator-only and never part of this journey; support screens are read-only.

## The modules

| Module | What it does | Screens | Server pieces | Status |
|---|---|---|---|---|
| Identity | email/password sign-in and sign-up with confirmation | Welcome, Sign in/up | Supabase auth, `profiles` | ✅ |
| Tenancy | one person, many groups; active-group context; invites | Groups, Create, Join, Group home | `organizations`, `organization_members`, `invitations`, `create_organization`, `create_invitation`, `join_organization` | ✅ |
| Ledger | one balanced journal per group; the only place balances live | (none user-facing) | `accounts`, `journal_entries`, `journal_lines`, `private.post_entry` | ✅ |
| Contributions pool | cycles, obligations, member payments, officer verification, statements | Cycles, Contribute, Verify, Statement | `cycles`, `obligations`, `org_payments`, `payment_allocations`, the four pool RPCs, `member_statement` | 🧭 |
| Defaults & arrears | line-by-line arrears register per cycle, WhatsApp-ready | Reports → Defaults tab | `treasurer_arrears_register` | 🧭 |
| Loans | borrow from the pool, repay with principal/interest split, penalise, default, full history | Loans (issue, repay, penalty, mark defaulted, history timeline) | `org_loans`, `org_loan_repayments`, `issue_loan`, `record_loan_repayment`, `record_loan_penalty`, `mark_loan_defaulted`, `loan_history`, `group_rules` loan caps | 🧭 |
| Stokfella rounds | cash pools and rotating rounds, paid out of a member's own savings | Stokfella | `rounds`, `create_round`, `close_round`, `list_rounds`, `disburse_to_member` | 🧭 |
| Committee, roles & lines | who may do what; named lines inside one group | Officers → Members / Village lines; join-request approvals | `lines`, `member_join_requests`, `create_line`, `assign_line`, `assign_role`, `request_join`, `approve_join_request`, `suspend_member`, `transfer_ownership` | 🧭 |
| Community funeral (formerly village) | one-off funeral or emergency collection, cash/bank receipts, handover, close | event dashboard, per-collection register, per-line tracker, public `/f/:token` page | `funeral_events` (`kind`, `subkind`), `funeral_contributions`, account `2050`, `useFuneral`, `event_register`, `get_public_funeral_event` | 🧭 |
| Burial society | recurring dues, member registry, statements, no custody | register (member × cycle), add member, record cash, end membership | `add_member`, `record_payment`, `member_register`, `settle_member_exit` | 🧭 |
| Documents & rules | constitution, notices, and the group's money rules | Constitution & rules | `documents`, `group_rules`, `create_document`, `set_group_rules` | 🧭 |
| Treasurer reports | trial balance, cash book, outstanding loans, audit trail | Reports (committee, read-only) | `treasurer_trial_balance`, `treasurer_cash_book`, `treasurer_outstanding_loans`, `treasurer_audit` | 🧭 |
| Year-end settlement | Rule A (savings offset, waive interest, forfeit share) + Rule B (bad-debt write-off), slot-weighted profit distribution, exit sign-off, slot transfer | Screen skeleton only; route held offline | Accounts, Rule A/B, profit read/distribution applied (0038–0040); exit agreements, transfers and recovery pending corrected grants | ⬜ — partial backend only |
| Credit tiers | auto-computed Standard/Silver/Gold from repayment history; scales the loan cap | not yet shown | `member_credit_tier`, tier multiplier in `issue_loan` applied (0040) | ⬜ — server only |
| Bank reconciliation | books tie to "bank received − charges": fees, bank interest, unidentified deposits, deposit matching | Screen skeleton only; route held offline | Migration pending corrected table grants; accounts `1040`/`2090`/`4040`/`6010` applied | ⬜ |
| Onboarding checklist | one guided first run per group type | Group home checklist | `organization_setup`, `list_lines` | 🧭 |
| Operator hub | multi-tenant directory, lifecycle, separate manual SaaS billing and operator roles | `/platform/societies`, `/platform/billing`, Operators | `useOperator`, tenant/lifecycle RPCs, invoice/subscription reads, role read-back | ✅ — live-tested; security forward fixes pending below |
| Earnings | personal income/expense for drivers, waiters, salon | — | user-scoped, no group journal | ⬜ |
| Platform | billing, directory, support access | owner console: dashboards, approvals, operators | `platform_operators`, `platform_operator_requests`, the seven platform RPCs | 🧭 |

## Committee roles and lines

One tenant can have named **lines** (Nkwalini, Sipepa, Mkhethwa) — a grouping
dimension, not separate books. Members belong to a line; reporting runs per line
or village-wide. A funeral is a shared campaign: every line contributes
separately toward the same fund.

Roles, per group, assigned by the owner:

- **Chair / Vice-Chair** — approve and suspend members; read-only on money.
- **Secretary / Vice-Secretary** — add members, keep the register; read-only on money.
- **Treasurer / Vice-Treasurer** — the only roles that move money: record cash, verify, cycles, bank details, disbursements.
- **Committee Member** — read-only visibility of the register and reports.
- **Member** — own contributions and statement only.

`register_privacy` defaults to `safe`: members see only their own row plus the
aggregate; the committee can switch to `full_transparency`.

## Where money flows

A contribution never touches a balance until an officer verifies it. Verified
money posts as a balanced journal entry; statements read the journal, never a
mutable total.

```mermaid
flowchart LR
  M[Member submits] --> P[org_payments : submitted]
  P --> V{Officer verifies}
  V -- no --> R[org_payments : rejected<br/>no ledger entry]
  V -- yes --> A[payment_allocations<br/>settle obligations]
  A --> J[journal entry]
  J --> L1[Debit 1010/1020 Bank or Cash]
  J --> L2[Credit 2010 Member savings]
  J --> L3[Credit 2020 Member credit<br/>only for overpayment]
  J --> S[member_statement reads<br/>journal + obligations]
```

Posting rules:

| Event | Debit | Credit |
|---|---|---|
| Verified contribution | Bank (1010) / Cash (1020) | Member savings (2010) |
| Overpayment / paid ahead | Bank / Cash | Member credit (2020) |
| `open_cycle` with credit available | Member credit (2020) | — (obligation settled or reduced) |
| Joining fee captured | Bank / Cash | Joining fees (4030) |
| Funeral or emergency collection in | Bank / Cash | Funeral events held (2050) |
| Funeral handover | Funeral events held (2050) | Bank / Cash |
| Loan issued | Loan book (1300) | Bank / Cash |
| Loan repaid | Bank / Cash | Principal (1300) + Interest income (4010) |
| Loan penalty | — | extra interest, recognised as income (4010) on payment or offset |
| Loan settled from savings (0039) | Member savings (2010) | Loan receivable (1300); remaining interest waived |
| Loan written off (0039) | Member savings (2010) where available + Bad debt (6010) | Loan receivable (1300); remaining interest waived |
| Profit distributed (0040) | Interest (4010) + Penalties (4020) + Bank interest (4040) | Member savings (2010), slot-cycle weighted |

Only the first three settlement migrations are live (0038–0040). Slot transfers,
recovery remittance and bank-reconciliation postings remain offline pending the
corrected table grants.

Savings (2010) and loan debt (1300/1310) are separate balance-sheet items: a
statement shows both, and nothing is auto-offset. Only treasurer and
vice-treasurer move money; everyone else is read-only on funds.

## The core data shape

```mermaid
erDiagram
  ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : has
  ORGANIZATIONS ||--o{ ACCOUNTS : chart
  ORGANIZATIONS ||--o{ JOURNAL_ENTRIES : "one journal"
  JOURNAL_ENTRIES ||--|{ JOURNAL_LINES : lines
  ORGANIZATIONS ||--o{ CYCLES : runs
  CYCLES ||--o{ OBLIGATIONS : "per member"
  ORGANIZATIONS ||--o{ ORG_PAYMENTS : records
  ORG_PAYMENTS ||--o{ PAYMENT_ALLOCATIONS : settles
  OBLIGATIONS ||--o{ PAYMENT_ALLOCATIONS : credited
```

## Rules that keep it safe

- Money is integer minor units (cents); every amount column ends in `_minor`.
- Financial writes go through RPCs only; the browser never inserts or updates a
  financial row.
- Access is proven by row-level security from `auth.uid()` and membership — a
  client-supplied `organization_id` is a filter, never proof.
- No `auth.users` foreign keys outside `profiles` (Lovable Cloud restriction).
- `supabase/migrations/` is the source of truth; `drizzle/migrations/` mirrors
  what Lovable has applied. They must never drift.

## How to read a status

- ✅ means the schema is applied and the screen is reachable; not that every
  edge case is certified.
- 🧭 means the code and schema are in and the screen is reachable, but no real
  multi-account journey has run end to end yet. Every module except Earnings is
  currently in this state: the database is applied and the screens are built,
  and what is left is a live society walking through them.
- ⬜ means the module exists only as intent — do not build screens against
  tables that are not applied yet.

Update the table, this diagram, or the flows whenever a module moves status.

## Operator verification — 2026-12-08 21:04 UTC

Three corrected migrations applied as `0028`–`0030`, byte-identical. Control-room core journeys verified with temporary accounts (both operator grants revoked): plan/seat snapshot, invoice/payment persistence, lifecycle/archive, first-owner bootstrap, role read-back, support UI restrictions and last-owner demotion refusal. Backdated new members are obligated for eligible already-open cycles.

**Security gate remains open:** legacy operator grant/review/revoke RPCs still use the broad platform-operator helper, so support can escalate; the group-owner branch in settle_member_exit bypasses the suspension guard. Co-developer forward fixes needed before calling the whole least-privilege model complete. Seeded prices remain unapproved placeholders.
