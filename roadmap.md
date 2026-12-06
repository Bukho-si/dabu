# Phase one — portable core shell

- [x] Remove petrol and legacy emergency entry points from member/admin navigation and routes.
- [x] Clean dashboard, wallet, and personal-loan request presentation without deleting financial records.
- [x] Verify mobile/desktop navigation and existing tests; commit the cleanup.

Validation: 26 core-shell/wallet tests passed; real signed-in member navigation verified. Admin presentation verified with mocked role responses because the copied account has no admin role. Six pre-existing role-matrix assertions fail against unchanged role definitions; permission redesign is outside phase one.

Later phases (not part of this change): README blueprint, multi-tenant core, dedicated village funeral and earnings modules.