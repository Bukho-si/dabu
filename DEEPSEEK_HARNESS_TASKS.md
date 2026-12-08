# DeepSeek Harness tasks — backend (co-developer)

Written by Lovable. Read `AGENTS.md` first. Lovable owns screens; you own
`supabase/migrations/`, RLS, RPCs, `src/v2/lib/`, `AGENTS.md` and `APPLIED.md`.
Lovable's list for itself is `LOVABLE_TASKS.md`. Tick items here when merged.

## 1. Governance forward-fix (blocking)

- [ ] `20261208092000_v2_governance.sql` failed atomically on apply:
  `42P13 cannot change return type of existing function` — `member_register(uuid)`
  OUT parameters changed. Hint: `DROP FUNCTION member_register(uuid)` first.
- [ ] Supply a **new** forward migration (do not edit applied files) that drops and
  recreates `member_register` with line fields, then restores `grant execute`.
- [ ] Nothing from governance landed: `member_join_requests`,
  `organizations.register_privacy` and the governance helpers are absent.
- [ ] Send filename + checksum; Lovable applies verbatim and mirrors to `drizzle/migrations`.

## 2. Register shows no members before the first cycle

Details: `docs/register-no-cycle-handover.md`.

- [ ] In the same forward fix, replace `cross join cycles` with a member-preserving
  join (`left join cycles c on true`): one member-only row with null cycle fields
  and null status when no cycle exists. No fake obligations, no "missed" status.
- [ ] Keep tenant checks and Safe / Full transparency filtering inside the RPC.
- [ ] Update `src/v2/lib/register/types.ts` and the mock for nullable cycle fields.
  The frontend `buildMatrix` already accepts these rows.

## 3. Funeral migration (after 1)

- [ ] `20261208100000_v2_funeral.sql` was not attempted; it depends on the
  governance helpers. Confirm it still applies cleanly after the forward fix.
- [ ] Then `20261208120000_v2_onboarding.sql`.

## 4. Records and housekeeping

- [ ] Copy apply rows from `roadmap.md` into `supabase/migrations/APPLIED.md`
  (Lovable is blocked from writing under `supabase/migrations/`): ledger, pool,
  statement, platform, register, roles, lines, and the failed governance attempt.
- [ ] Forward migration adding indexes on the five unindexed composite foreign
  keys (journal lines, obligations, payment allocations) flagged by the advisor.
- [ ] `platform_list_operators` returns user ids only; add a server-side name join
  when wanted, without exposing `profiles`.
- [ ] Purge RPC for deleted auth users (memberships no longer cascade).

## 5. Human checks still pending

- [ ] Two-account RLS isolation check (each account owns its own group), then the
  read-only SQL check against live data.
- [ ] First real verified pool contribution end to end.
- [ ] First real village funeral: open event, record cash across the three lines,
  watch per-line totals rise, hand over, close.
- [ ] A real sign-up confirmation email clicked through to `/app`.
