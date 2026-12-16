# Dabu — points for the committee to decide (developer observations)

These are the money-handling questions that need a committee decision so the
books always match the bank. Each one has the developer's recommended default —
the committee can confirm or change it.

---

## 1. Bank charges (the main gap)

Today we record a cash-deposit fee when it happens, but the *other* bank
charges are not recorded at all. If every charge isn't recorded, the bank
statement will not equal our books at year-end.

The rule we need: for each charge below, decide **who pays** — the club
(shared by all members) or the member.

**1.1 Cash deposit fee**
A member pays R1,000 cash; the bank credits R955 because it took a R45 fee.
Question: does the member get full R1,000 credit (club absorbs R45), or only R955?
Developer default: **club absorbs** — the member is credited what their slip says.

**1.2 EFT / PayShap / immediate-clear fee**
An urgent loan or funeral payout costs extra (R10–R45) to send instantly.
Question: who pays?
Developer default: **club pays** — it is the club's payout, recorded as a bank charge.

**1.3 Monthly account fee + SMS bundle**
The bank debits these automatically (e.g. R60 account fee + R25 SMS bundle).
Question: confirm these come from club funds.
Developer default: **club pays**, recorded every month.

**1.4 Bank interest earned**
The bank pays interest (roughly 6–8%) on the positive balance.
This is **income to the fund**, not a member's contribution, and should feed the
year-end profit pool.
Developer default: **group income**, shared at year-end.

---

## 2. Money that is hard to identify (the reasons books don't balance)

**2.1 Unidentified deposits**
Someone pays but writes "Taxi 4" or a nickname instead of their name/phone.
The bank shows the money, but we don't know whose it is.
Proposal: hold it in a **suspense account** until the member claims it with their slip.

**2.2 One deposit, many members**
A rank manager collects from 5 members and makes ONE deposit.
Proposal: the system must let us **split one bank line across the 5 members**.

**2.3 Bounced / reversed transfers**
An EFT can reverse 24 hours later (insufficient funds).
Proposal: a **reverse payment** action that un-does the credit but keeps the
history, so we know who bounced.

**2.4 Cash on hand vs bank**
Cash that has not been deposited yet.
Proposal: keep **cash separate from bank**; only bank money is reconciled.

**2.5 Unauthorized debit orders**
Small unexpected debits (e.g. R99) that hit the account.
Proposal: flag as **disputed** until the bank reverses it.

---

## 3. Year-end settlement rules (for awareness)

- **Rule A** — member is current on subs but defaulted on a loan: loan principal
  is taken from their savings, the interest is waived, and they get **no profit share**.
- **Rule B** — member defaulted on both loan and subs: written off as bad debt,
  evicted, and the **recovery committee** chases them.
- **Slot reduction** — a member can reduce their slots mid-year; past savings stay
  locked, future payments drop, and profit share is weighted by what they actually funded.
- **Slot transfer** — a slot can move to another member, with official sign-off.
- **Profit share** — shared by slots, weighted by what each member actually funded
  over the year.

---

## 4. Decisions we need from the committee

1. Cash deposit fee: club absorbs vs member net? (developer: club absorbs)
2. EFT / immediate-clear fee: club pays? (developer: yes)
3. Monthly account + SMS fees: club pays? (developer: yes)
4. Bank interest earned: group income, shared at year-end? (developer: yes)
5. Unidentified deposits: hold in suspense until claimed? (developer: yes)
6. Confirm Rule A, Rule B, and the slot reduction / transfer rules.
