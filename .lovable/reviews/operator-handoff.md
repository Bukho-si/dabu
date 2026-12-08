# Operator control room: handoff needs correction

The three checksums match, but no updates have been applied yet.

Your co-developer needs to supply:

- A way to load saved invoices, so pending and paid invoices remain visible when you return.
- A way to read each operator's saved role, plus an authorized way to make you the first owner without accidentally giving everyone owner access.
- Protection against removing the last owner's role.
- Confirmation of what a support operator may change; currently support can also suspend societies and change billing.
- A documented exception allowing the shared pricing catalogue to sit outside an individual society, and corrected access-grant ordering in the unapplied update.

The exact technical handoff is recorded in **DEEPSEEK_HARNESS_TASKS.md**. Existing society data and screens are unchanged. The listed prices remain placeholders.