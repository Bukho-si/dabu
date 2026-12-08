# Show Register members before the first cycle

## Confirmed issue
The live `member_register` function combines members with cycles using a cross join. Two existing groups have active members and no cycles, so the function returns no rows. `useRegister()` passes that empty result to the screen: saved members disappear and treasurers cannot select them for cash recording.

The current screen wording has changed since the review, but the underlying fault remains. There is no fallback in the adapter. This finding is not resolved yet.

## Proposed fix
1. **Co-developer: supply a forward migration and matching typed contract.** Make `member_register` return active, authorised members even when no cycles exist. Preserve tenant isolation and the intended Safe / Full transparency visibility rules. Do not edit previously applied migrations or expose members through an unrestricted fallback query.
2. **Lovable: apply that migration verbatim.** Mirror the applied SQL into `drizzle/migrations` and record the checksum and outcome in `roadmap.md`; leave `APPLIED.md` to the co-developer.
3. **Lovable: complete the Register presentation.** Keep names and line headings visible with no cycle columns; show the existing no-cycle message. Enable Record cash for treasurer/vice-treasurer when selectable members exist and loading has finished. Keep the genuine empty state for a result with no visible members. Continue to use `useRegister()` exclusively.
4. **Verify before resolving the finding.** Add regression tests for members with zero cycles, normal cycle statuses, and visibility. Walk a signed-in test journey: add a member before opening a cycle, reload and see that member, then record cash as a treasurer and confirm the receipt and persisted result. Test ordinary-member privacy and cross-group exclusion. Mark the monitoring finding fixed only after the real flow passes.

## Technical details and coordination
- Replace `cross join cycles c` with a member-preserving join (for example `left join cycles c on true`). With no cycle, return null cycle fields and no invented payment status or obligation amount.
- Update the co-developer-owned `RegisterRow` contract and mock to allow nullable `cycle_id`, `cycle_sequence`, `due_on`, and no-cycle `status`. Keep the adapter's RPC-only read path.
- `buildMatrix` already creates members before checking `cycle_id`; narrow nullable cycle/status fields when adding real cycle columns and cells. Never manufacture a cycle or payment status for an absent cycle.
- Coordinate with the pending governance forward-fix: the live RPC still has the old return shape, while the repository expects line fields. Any return-shape change requires the co-developer's explicit drop/recreate and restored execution grants; do not independently repair the blocked governance migration.
- No balance arithmetic, financial-write changes, new dependency, role expansion, legacy-route changes, or real-member test data.

## Approval boundary
Approval authorises the frontend work and handover, not rewriting the co-developer's migrations. Application and end-to-end verification wait for their reviewed forward migration and contract.
