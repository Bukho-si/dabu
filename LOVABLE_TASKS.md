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
