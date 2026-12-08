# Lovable tasks — next

Read `AGENTS.md` first. Apply these in order, verbatim, and mirror each to
`drizzle/migrations`. Do not rewrite SQL; if a migration errors, stop and report
the exact message for a forward-fix.

## 0. Welcome screen module grid

Render `/welcome` from the catalog in `src/v2/lib/modules.ts` — one card per
module with its `title`, `description`, `icon`, and a status badge from
`status` (`live` vs `coming_soon`). Do not hardcode the list; map `icon` to the
lucide component. "Coming soon" cards must not be tappable as if live.


## 1. Apply pending migrations (in order)

1. `20261208092000_v2_governance.sql` — checksum `cf02c3964baa`
2. `20261208100000_v2_funeral.sql` — checksum `4b5b9954cd3a`
3. `20261208120000_v2_onboarding.sql` — checksum `fdcfed33485c`

After applying, record each in `roadmap.md` (the co-developer owns `APPLIED.md`).

## 2. Wire the committee screens to the real contract

The screens exist; ensure they call the RPCs from the AGENTS P3 contract and not
raw table writes:

- **Members** — `add_member` (secretary/vice-secretary), `approve_join_request` /
  `reject_join_request` (secretary/chair), `suspend_member` / `reinstate_member`
  (chair/vice-chair), `assign_role` (owner), `set_register_privacy` (owner/chair).
- **Lines** — `create_line`, `assign_line`, `list_lines`.

## 3. Group home checklist

Replace any static "next step" rows with the output of `useOnboarding()`
(`src/v2/lib/onboarding/useOnboarding.ts`): render one checklist adapted to the
template — pool opens a cycle, burial sets lines then opens a cycle, funeral
opens an event. Drive every done/pending state from `organization_setup`, not
from client-side counting.

## 4. Register

Confirm the register is line-aware and honours `register_privacy`
(`safe` = member sees only their own row; `full_transparency` = whole sheet).

## 5. Money gate

`pool-utils.ts` must allow only `treasurer` and `vice_treasurer` to open cycles
and verify payments (already changed — verify it stayed correct).

## 6. Verify

Run the unit tests and walk one signed-in journey per template. Report results.
