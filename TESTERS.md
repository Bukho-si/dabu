# Dabu — tester guide

Send testers the app's base URL. It now opens on **Welcome**, and the whole
first-run flow is one path. Nothing here needs a developer to walk through.

## What to test (in this order)

1. **Create an account** — Welcome → "Create a free account" → sign up with a real
   email → confirm the link in the inbox → you land in the app.
2. **Create a group** — with no groups, you see two big choices. Pick "Create a
   group", choose a type and country, and land on the group home.
3. **Invite + join** — from the group home, an owner/treasurer creates a one-time
   code. A second account joins with it and sees the same group.
4. **Contribute** — as a member, submit a payment (amount, method, reference). It
   shows as "awaiting verification".
5. **Verify** — as an owner/treasurer, open Verify, accept the payment, and see a
   receipt. The member's statement then shows the money.
6. **Statement** — check savings, credit, arrears, and verified contributions.

## Known limitations (honest, do not hide from testers)

- Isolation between two groups is implemented but not yet confirmed with a full
  two-account test — treat any cross-group visibility as a bug to report.
- Loans, village funeral, burial societies, and the earnings tracker are planned,
  not built.
- The platform owner console is for the app owner only; testers won't see it.

## Reporting

Ask testers to note, for each step: the page URL, what they expected, what they
saw, and a screenshot if it looks wrong. Anything where a group they don't
belong to becomes visible is a critical bug — flag it first.
