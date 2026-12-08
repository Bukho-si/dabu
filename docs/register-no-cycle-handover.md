# Register without cycles: co-developer handover

Monitoring finding: `2b9ab5eb-6875-540b-b19b-26dd8bd72d40` (confirmed; unresolved).

## Verified state

The live `member_register(uuid)` still has the original nine-column return shape and `from members m cross join cycles c`. Two real groups have active members but no cycles; the register produces zero rows for them. The adapter has no fallback. The repository contract already expects line fields, but the governance return-shape change has not landed.

## Requested backend change

Supply a new forward migration, coordinated with the governance forward-fix, that preserves visible active members when there are no cycles. A member-preserving join such as `left join cycles c on true` should return one member-only row per authorised member. Return null cycle ID, sequence, deadline, obligation amount and status when there is no cycle; do not label absent obligations as missed payments.

Preserve tenant access checks and Safe / Full transparency filtering inside the authorised RPC. Do not introduce unrestricted table reads as a frontend fallback. Restore explicit execution grants if the existing function must be dropped/recreated for the line-aware return shape. Keep all applied migration files unchanged.

Update `src/v2/lib/register/types.ts` and the mock with nullable cycle fields and status. The real adapter remains RPC-only. Provide the migration filename/checksum and a merged contract for verbatim application.

## Frontend preparation

`buildMatrix` now accepts nullable member-only rows while remaining compatible with the current contract. It retains member names and line groups, emits no artificial cycle or status, and retains existing cycle behaviour. The Register already displays the no-cycle message when members exist; cash selection now also respects loading and errors. The library and SQL were not changed by Lovable.

## Acceptance checks after application

- Add a member as an authorised membership officer before opening any cycle; see the name immediately and after reload.
- As treasurer/vice-treasurer, select that member and record cash; confirm receipt and persisted result using the real authorised flow, without adding a fake cycle.
- Ordinary members see only their own row in Safe view; Full transparency follows the server policy.
- An account outside the society cannot retrieve its rows.
- Existing cycle statuses and line grouping remain unchanged.

The finding stays open until the real flow and visibility checks pass.