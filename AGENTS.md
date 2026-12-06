# Architecture rules

- Retire legacy modules at the presentation boundary using `coreShell.ts`; keep database roles, accounting, records, and archived source intact so phase-one cleanup cannot erase history.
- Use the core-shell dashboard resolver for visible navigation and the admin entry screen; legacy role definitions remain unchanged until the multi-tenant access redesign.