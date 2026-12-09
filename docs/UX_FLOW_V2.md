# Dabu UX/UI blueprint v2 (bank-style)

References: Hello Paisa (home, quick actions, high contrast), Standard Bank (account cards, compact transaction feed, "More" hub), Capitec (radical simplicity, one thumb, reads separate from writes).
Palette/brand unchanged: navy #0F172A, gold #EAB308, bg #F8FAFC, Plus Jakarta Sans, rounded-2xl cards. 360 px first.

## Terminology (per module — never mix)
| Module | Terms |
|---|---|
| Stokfella / rounds | contributions, slots, rounds, payout/distribution, savings |
| Loans (Stokfella only) | loan, principal, interest, repayments, penalty, overdue, defaulted |
| Burial / Bereavement | membership, subs, waiting period, benefit, **claims** (no slots, no loans) |
| RAF / Emergency once-off | emergency event, contribution, target, handover |
| Officers | verify, record cash, receipt, arrears, catch-up |

## Shell: one login, many groups, 3 tabs
```text
┌──────────────┬────────────────┬──────────────┐
│ Home         │ Activity       │ More         │
└──────────────┴────────────────┴──────────────┘
```
Officers get a 4th tab **Officers** (first-class workstation, not a drawer).

### 1. Home
- Horizontal **group card carousel** (Standard Bank cards): one colored card per group — name, type badge, my standing (Up to date ✅ / Behind ❌ n weeks), key figure (savings for Stokfella; cover/benefit for Bereavement; target progress for RAF).
- Catch-up alert banner when behind.
- 4 quick action tiles, adapted to group type (Pay / Upload slip / Statement / Rules; Stokfella adds Loan).
- Active loan card (Stokfella only) with principal, interest, overdue flag.

### 2. Activity (per selected group)
- Top tabs: OVERVIEW | TRANSACTIONS | STATEMENTS.
- Compact bank feed grouped by month: green + contributions/receipts, dark − payouts/claims/repayments, receipt ref, tap → slip.
- Statement download/share (PDF / WhatsApp).

### 3. More
- My groups: switch, join with code.
- Group purpose & rules explained in plain words (benefit, waiting period, interest, penalty).
- About Dabu / how your money is protected (committee holds the keys).
- Profile, security, sign out.

## Catch-up & missed payments
Member: "My catch-up" — list of missed weeks oldest first, each must be filled in order (FIFO, no skipping), total owed, Pay/Upload slip. Locked app state when the treasurer freezes catch-up: only catch-up actions available.
Officer: Missed payments by line — name, phone, weeks missed, amount; actions: WhatsApp reminder, Record cash catch-up.

## Officers workstation
- Overview: today's verify queue count, collected this cycle, arrears total, open events/claims.
- Register grid (✅ ❌ — 🅾️) per line / per cycle, paper-sheet parity.
- Verify queue with slip viewer; Record cash (backdate).
- Financials: all statements, trial balance, cash book, outstanding loans, audit trail.
- Members: add, approve, suspend, exit/archive.
Role gates: only treasurer/vice move money; chair approves/suspends; secretary keeps register; everyone else read-only.

## States
Real loading/empty/error/disabled states; low-bandwidth Android; receipt refs on every money row.
