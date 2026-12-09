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

## 2026-12-09 — Hello Paisa + Standard Bank handoff to DeepSeek

Read this alongside `LOVABLE_TASKS.md` §0 (JOINED APP). The owner is asking for the already-discussed bank-style experience, not a new design proposal and not more disconnected module pages. The uploaded handoff confirms the joined-shell direction is already agreed. The shell is still unbuilt; applied data contracts do not make the UX complete.

### Visual references and what to retain
These are the owner's reference screenshots, not assets to display inside Dabu. Original uploads are under `/mnt/user-uploads/projects/05109c9f-035c-4b08-888b-d25cafc42200/` in Lovable; filenames identify them for a co-developer who needs the owner to reshare the images.

| Reference | Dabu direction |
|---|---|
| Hello Paisa `Screenshot_20261209_105810_com_hellogroup_HelloFinSurv_HomePageActivity.jpg` and `105856` | Brand at top, notification bell, personal welcome with initials and role, clear priority notice, large icon-led quick actions, clean readable rows. Replace remittance/card-order promotions with real group status and contribution actions. |
| Hello Paisa `Screenshot_20261209_110004_com_hellogroup_HelloFinSurv_MessagesActivity.jpg` | Compact activity/receipt reading, not another oversized dashboard. |
| Standard Bank `Screenshot_20261209_112341_com_sbg_mobile_phone_AppShellActivity.jpg` and `112406` | White rounded account cards with distinct icon badges, strong group names, secondary membership context, separated labeled figures and a clear Join or Start a Group entry. Adapt to the agreed swipeable group-card carousel. |
| Standard Bank `Screenshot_20261209_112452_com_sbg_mobile_phone_ManageCardsActivity.jpg` and `112530` | Inspectable individual account/group cards and consistent identity while changing the selected group. |
| Standard Bank `Screenshot_20261209_112440_com_sbg_mobile_phone_AppShellActivity.jpg` | Categorized More hub: group purpose, rules, committee, help/trust, personal details and security, with familiar icons, short subtitles and clear chevrons. |
| Standard Bank `Screenshot_20261209_121221_com_sbg_mobile_phone_CurrentAccountViewActivity.jpg` | Dense, readable selected-group details, tabs, search/filter controls and transaction rows rather than repeated full-page tiles. Use the agreed Overview / Transactions / Statements tabs. |

Keep Dabu's existing brand and semantic styling, not the banks' logos, advertising, remittance products or blue/red brand palettes. Earlier example amounts, deadlines, membership numbers and benefits were illustrative, never defaults or real records.

### One connected layout
```text
Personal welcome / notifications
Group account cards — choose a group once
Selected group's priority status / catch-up notice
Four relevant quick actions
Recent receipts / activity
-------------------------------------------------
Home          Activity          More     Officers*
                                         *committee
```

- **Home:** one login, multiple groups treated as separate account cards; selected group identity stays visible. Actions and notices follow that group, not a separate module menu. Do not show recurring arrears or weeks behind for once-off collections.
- **Activity:** retain selected group, show Overview / Transactions / Statements with compact dated rows, references and authorized receipt/proof access. Use the server-provided transaction direction; do not infer debit/credit solely from a word such as repayment or claim.
- **More:** explain the selected group's purpose and actual rules in plain language; include group switching/joining, committee details, how Dabu records and protects money, profile and sign-out. Do not promise banking services, instant claims, unimplemented preferences or legal guarantees.
- **Officers:** a first-class fourth tab, not the earlier proposed drawer. Same selected group and navigation; overview figures, action queues, permanent register, members, all statements and books. Reuse existing screens inside the joined experience rather than adding standalone module routes or drawers.
- **Catch-up:** member and officer views remain part of this layout for applicable recurring groups. Oldest-first gaps and the actual freeze state come from the existing contracts; do not invent new locking or financial rules.

### Product distinctions override older screenshot examples
- Community Contributions means once-off funeral/emergency/RAF collections, not Stokfella: permanent roster before incidents, event-specific contributions and historical collections, contribution/handover language. No phantom cycles, slots, loans or recurring-sub arrears.
- Burial Society means membership, regular subs, cover/waiting period and claims/benefits. No slots, loans or repayments.
- Existing Stokfella screens remain separate and use their own savings/rounds/slots/loan terminology; never relabel them as Community Contributions.
- Every group keeps its register, including the 700-plus participants. Once-off uses `event_register`; recurring groups use `member_register`. Preserve server privacy and archived history.

### Team responsibilities and acceptance
DeepSeek: keep `LOVABLE_TASKS.md` §0 aligned with this visual direction and identify genuine contract gaps; do not send another list of standalone screens or imply Lovable must wait for a new design decision. Lovable: implement the agreed connected frontend when asked to build, using existing hooks and screens; do not independently change the direction or cross ownership boundaries.

Use `my_groups_summary`, `member_activity`, `member_statement`, `member_catch_up`, `officer_overview`, `statement_export`, `event_register` and the existing rules hooks. No invented totals, browser balance arithmetic or direct financial writes. An applied function is not proof of a verified user journey.

Completion requires a signed-in member switching between real groups and reading back a payment/statement, plus a signed-in officer opening register, queues and financials without losing the selected group or bottom navigation; verify at 360 px and desktop. Record actual results and blockers, not "feature-complete" on the strength of individual module screens. The platform operator hub remains distinct from the society officers' workspace.
