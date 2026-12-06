# Stokvel 2.0

A mobile-first community-finance platform being rebuilt from **Hustlers Fund** for independent stokvels across South Africa and the wider SADC region.

The goal is one portable app where people can create or join groups, record contributions, see understandable statements, and manage shared money without mixing one group's records with another's. Free village funeral funds are the adoption engine; affordable paid group tools and optional earnings tracking support the wider platform.

> **Status — 6 December 2026:** Phase one, the presentation-only core-shell cleanup, is complete. This README is phase two, the rebuild blueprint. Multi-tenant access, new group models, dedicated village funeral tools, and earnings tracking are **planned, not implemented in this repository**. This documentation update does not change screens, database records, roles, or financial calculations.

## Contents

- [Product direction](#product-direction)
- [Built versus planned](#built-versus-planned)
- [Current architecture](#current-architecture)
- [Target architecture](#target-architecture-planned)
- [Data models](#data-models)
- [Accounting and reporting](#accounting-and-reporting)
- [Member and treasurer journeys](#member-and-treasurer-journeys-planned)
- [Security and operating boundaries](#security-and-operating-boundaries)
- [Phased roadmap](#phased-roadmap)
- [Local development](#local-development)
- [Co-developer handover](#co-developer-handover)

## Product direction

### Free community entry point

**Event-based village funeral contributions must have no paywall.** When a death occurs, the society opens an event, shares its notice and deposit details, and records contributions. Members submit proof; an administrator can record cash or a payment on behalf of an elder or someone without mobile data. This is a dedicated society template, not a renamed version of Hustlers Fund's old emergency screens.

A generated WhatsApp message should include an event link and the approved deposit instructions. The linked page can show live verified totals as records change. A previously sent WhatsApp message does **not** automatically rewrite itself; updated messages or a future messaging service are separate mechanisms.

### Paid group management

- Monthly burial societies are distinct from free, event-based village funeral funds and will have a fee.
- Grocery, rotating/kiti, savings, and lending groups are planned templates.
- The preferred direction is an affordable **group subscription paid by the treasurer**, rather than a compulsory subscription for every joining member.
- A searchable, opt-in burial society directory should support discovery by location and society type.
- Subscription amounts, tiers, payment collection, and optional paid extras are not finalized or built. Do not treat previous example prices as approved rates.

### Daily usefulness beyond contributions

A lightweight earnings tracker is planned for drivers, waiters/hospitality workers, and salon workers. The driver tracker exists in a separate project; it has **not** been imported here. Individual tracking is intended to be accessible without an expensive subscription; final packaging remains to be agreed.

The tracker should show actual take-home income and an optional “Stokvel Stash” suggestion. A suggestion is not a payment, bank transfer, or contribution credited to the society.

### Experience principles

- Mobile-first, low-data, clear, and usable with one hand.
- Reusable group screens rather than hardcoded driver-specific workflows.
- Clear financial labels, meaningful actions, and polished states—not decorative “AI slop.”
- Retain the existing Plus Jakarta Sans and semantic design-token foundation while refining the experience.
- Explain the product clearly on the future public welcome page; do not advertise unbuilt capabilities as available.

## Built versus planned

“Built” below means implementation exists in this copy, not that every copied workflow has been re-certified for production.

| Area | Status in this repository | Remaining work |
| --- | --- | --- |
| Email/password, Google sign-in, recovery | Existing auth screens and integration | Recheck provider configuration and recovery in the remixed environment |
| Member dashboard, wallet, payments, loans, activity, profile | Existing screens | Refine mobile flow and make them group-aware |
| Five-tab member navigation | **Phase one complete:** Dashboard, Wallet, Loans, Activity, Profile | Add group context without clutter |
| Petrol and legacy emergency/accident/funeral navigation | Retired at presentation boundary | Preserve source and history; do not reactivate as the new burial template |
| Contribution cycles and payment proofs | Existing submission and verification implementation | Group-specific schedules, arrears, and isolation |
| Personal loans and repayments | Existing administration, schedules, interest tooling, and balances | Reconcile and tenant-scope before multi-group use |
| Member mini statements | Existing member/admin view with separate savings and loan balances | Group-scoped reconciled statements |
| Admin members, reports, settings, roles, ledger | Existing screens | Tenant treasurer workspace and improved reporting |
| PWA | Existing manifest, service worker, icons, installation guidance | Recheck branding/cache behavior and release preparation |
| MCP agent integration | Existing function and consent route | Tenant-aware authorization audit before multi-group exposure |
| Public welcome, create/join flow, group switcher | **Planned** | Frontend design followed by authorized group operations |
| Independent stokvels and membership roles | **Planned** | Schema, tenant isolation, migration, access tests |
| Dedicated village funeral template | **Planned** | Events, offline cash recording, proofs, sharing, handover |
| Monthly burial society directory and billing | **Planned** | Recurring dues, discovery consent, subscription model |
| Driver/waiter/salon earnings tracker | **Planned here** | Import/adapt driver logic and define other worker models |
| Unified double-entry accounting | **Planned** | Journal model, posting rules, migration, reconciliation |
| WhatsApp bot and automatic alerts | **Planned** | Messaging provider, consent, routing, delivery operations |
| Google Play and Apple App Store listings | **Planned** | Packaging, signing, platform requirements, review |

### What phase one did—and did not do

`src/lib/coreShell.ts` is the presentation boundary for retired paths and core dashboard routing. Member/admin navigation and the visible personal-loan flows were simplified. Old module entry points redirect into the core experience.

**Not deleted:** legacy source, tables, roles, accounting history, or archived records. Hiding an entry point is not a data migration or a replacement security policy. Existing database roles remain unchanged until the multi-tenant redesign.

Recorded phase-one validation: 26 core-shell/wallet checks passed; member navigation was exercised while signed in. Admin presentation used simulated role responses because the copied account lacked admin access. Six pre-existing role-matrix assertions remain failing against unchanged legacy role definitions. They must not be reported as resolved.

## Current architecture

### Stack and responsibility boundaries

| Layer | Current implementation |
| --- | --- |
| Browser application | React 18, TypeScript, Vite 5 |
| Navigation and state | React Router, TanStack Query |
| UI | Tailwind CSS 3, shadcn/Radix components, semantic CSS tokens |
| Forms | React Hook Form and Zod; submission locking/debounce patterns |
| Charts and exports | Recharts; CSV, Excel, PDF, and Word tooling |
| Backend | Lovable Cloud: PostgreSQL database, auth, storage, and edge functions |
| Mobile installation | `vite-plugin-pwa` |
| Tests | Vitest and Testing Library |

This is a browser application, not a persistent Node/Python server. Sensitive operations belong in authorized backend functions and database transactions—not in trusted client state.

### Source map

- `src/App.tsx`: application routes and retired-path redirects.
- `src/lib/coreShell.ts`: presentation-only retirement and dashboard resolver.
- `src/pages/`: member/auth/install/statement screens.
- `src/pages/admin/`: existing administration screens.
- `src/components/`, `src/hooks/`, `src/lib/`: reusable UI, data access, and shared helpers.
- `src/integrations/`: generated backend client and schema types.
- `supabase/migrations/`: historical database changes; inspect these alongside the actual database before migration work.
- `supabase/functions/`: backend functions, including member creation, member-email lookup, password reset, interest processing, and MCP.
- `src/test/`: current regression tests.
- `roadmap.md`: lean delivery checklist; this README holds the fuller blueprint.
- `AGENTS.md`: repository architecture rules.

The current `/` route redirects to `/dashboard`; there is **no new Stokvel 2.0 public welcome experience yet**.

## Target architecture (planned)

```text
Member PWA / Treasurer workspace / Platform operations
                         |
           Authentication + active group context
                         |
         Tenant-scoped reads and authorized commands
                         |
    Shared group core: memberships, settings, contributions,
       proof verification, statements, journal, audit
                         |
     Optional modules: village funeral / monthly burial /
           grocery / rotating / lending / earnings
                         |
          Private storage + notifications + sharing
```

### One identity, multiple memberships

A person signs in once and can belong to several stokvels. Each group has its own membership status, role, rules, currency, deposit details, balances, reports, and optional modules. Switching groups must change the complete data context, not just the displayed name.

The active group selected in the browser is a convenience—not proof of authorization. Every read and write must independently check membership and permissions.

### Separate platform and society administration

- **Platform operator:** manages the service, group lifecycle, subscriptions, and operational health. Membership in platform operations should not mean routine unrestricted access to every society's private financial records.
- **Society owner/treasurer:** manages only their own group's members, verified payments, rules, and reports.
- **Verifier or other delegated officer:** limited group permissions, to be defined explicitly.
- **Member:** their own group participation and permitted society information.
- Any exceptional support access should be deliberate, limited, and audited.

These are target capabilities, **not a claim that the existing global admin roles already implement them**.

### Tenant naming and schema boundary

Past discussions used both `stokvel_id` and `organization_id`. This blueprint uses **`organization_id` as the proposed canonical tenant key**, with `stokvels` as the group table and `stokvel_members` as the membership table. Their names and exact migration are to be confirmed during phase three; do not create two competing tenant schemes.

The current generated schema types have neither tenant key and no group/membership tables. Multi-tenancy described in older knowledge notes is an intention, not evidence of completed isolation.

## Data models

### Existing models (confirmed in current generated types)

| Model | Key fields / purpose |
| --- | --- |
| `member_profiles` | Identity-linked profile, member status, membership slots, joining-fee progress |
| `user_roles` | `user_id`, global `role`; legacy access model |
| `contribution_cycles` | Contribution period, deadline, and closing state |
| `contribution_settings`, `loan_settings` | Existing financial configuration; not group-specific yet |
| `payments` | Member, optional `cycle_id`, amount breakdown, method, proof reference, status, verification metadata |
| `loans` | Member, type, principal amount, interest, status, due date, outstanding balance |
| `loan_repayments` | `loan_id`, amount, paid date, recorder |
| `personal_loan_schedule` | Loan/member references, original/current balance, due date, late-month tracking |
| `member_wallets` | Materialized contribution/joining-fee/loan totals, including preserved legacy fields |
| `wallet_transactions` | Member transaction amount/type/reference and creator |
| `financial_ledger` | Member transaction amount/type/reference; not a balanced journal-header/line system |
| `audit_log`, `notifications`, `personal_loan_activity` | Operational history, alerts, and loan activity |
| Legacy petrol/emergency models | Preserved source and historical structures, not the new village funeral model |

Generated types are an implementation reference, not a substitute for checking deployed constraints, functions, triggers, and policies. This README is not a live-data reconciliation or security certification.

### Proposed group core (not created)

Field lists below are design proposals, not executable migrations.

| Model | Proposed key fields | Essential rules |
| --- | --- | --- |
| `stokvels` | `id`, name, template, country, currency, timezone, status, creator | One independently managed group; tenant key references this ID |
| `stokvel_members` | `id`, `organization_id`, user ID, role, status, joined date | Unique membership per group/user; roles cannot be self-escalated |
| Group invitations | Group, code/token reference, expiry, revocation, usage policy | Codes/links resolve a group; joining rules still require validation |
| Group settings/modules | Group, schedule, fee/loan rules, enabled modules | No singleton setting or hardcoded driver assumption |
| Deposit channels | Group, bank/mobile-money provider, currency, approved instructions | Restricted editing; no bank passwords or account-access credentials |
| Contributions/obligations | Group, member, period/event, amount due/paid, status | Support arrears and recurring/event-based obligations without duplication |
| Payment evidence/allocations | Group, payer/member, proof storage path, amount, currency, verification, allocated obligation | Proof is evidence, not automatic receipt confirmation |
| Group loans/repayments | Group, member, loan, schedule, principal, interest, repayment allocations | Parent and child records must belong to the same group |
| Audit/notifications | Group, actor, action, entity, timestamps, metadata | Tenant scope and least-privilege reads |

Existing operational tables must either be safely tenant-scoped or mapped into replacements through reviewed migrations. Extend their relationships and uniqueness constraints together; adding a tenant column alone does not secure them.

### Proposed funeral and monthly burial models

| Model | Proposed key fields | Purpose |
| --- | --- | --- |
| Society member registry | Group, optional app-user link, name, contact/consent, status | Allows elders/offline members without creating fake login accounts |
| Bereavement events | Group, notice, relevant dates, status, amount requested, deposit channel, public token | Dormant society becomes active when an event opens |
| Event obligations | Event, society member, amount due, exemptions if applicable | Track who owes what separately from proof uploads |
| Event contributions | Event, member/donor, amount, cash/bank method, evidence, recorder, verifier | Support both member uploads and admin recording on behalf of others |
| Event handovers | Event, recipient, verified total, cash/bank totals, acknowledgment, closing date | Reconciled handover report and closeout |
| Monthly society periods | Group, month/period, due amount, deadline | Recurring dues and arrears; paid template, separate from free events |
| Directory listings | Group, approved public description, location, contact, visibility | Opt-in discovery; no member list or private finance exposure |

Waiting periods, dependants, benefit/claim rules, exemptions, and payouts for monthly societies need further product and legal definition. They are not assumed to be configured or insured benefits.

### Proposed earnings models

- A personal work profile selects driver, hospitality, or salon mode.
- Shifts contain date, income lines, expense/deduction lines, and optional savings targets.
- Driver inputs reuse the separate tracker's platform income, fuel, and running-cost logic where suitable.
- Hospitality inputs cover wages, cash/card tips, tip-outs, and transport.
- Salon inputs should cover services/commission/tips and relevant expenses; the precise model remains to be agreed.
- Earnings are private personal data by default; society officers should not automatically see members' wages or tips.
- A stash earmark remains separate from the society ledger until an actual payment is verified.

## Accounting and reporting

### Existing rules to preserve

- **Savings and loan debt are separate.** Issuing a loan must not subtract it from a member's accumulated savings figure.
- Loan owed is principal plus legitimately accrued interest minus recorded repayments.
- Contributions, joining fees, fines/fees, loans issued, repayments, and interest need separately labeled totals.
- Loan repayment and joining-fee balance updates rely on database logic; do not manually overwrite them from the browser.
- Admin adjustments require a reason and an audit trail.
- Saved financial settings govern current amounts. Old Hustlers Fund defaults must not become universal group rules.
- Statements show separate savings and loan-owed running balances. “Net position” is a derived comparison, not spendable bank cash.

### Planned double-entry journal

The target is a shared, server-posted journal with group-scoped accounts, journal headers, and journal lines. Every posted entry balances debits and credits **within the same group and currency**.

Proposed models:

- Accounts: group, account code/type, currency, active state.
- Journal headers: group, date, source record, status, idempotency key, actor, optional reversal link.
- Journal lines: journal, account, debit/credit amount, optional member/event/loan dimensions.
- Reconciliation records: group, statement/bank reference, matching status, exceptions, reviewer.

Use exact decimal or minor-unit money representation in persistence. Post verification, loan issuance, repayments, interest, and reversals atomically. Never double-post a retried command; do not edit or delete posted financial history to “fix” balances.

Indicative posting rules, to be reviewed before implementation:

| Event | Debit | Credit |
| --- | --- | --- |
| Verified member savings contribution | Cash/bank | Member savings liability |
| Loan issued | Loan receivable | Cash/bank |
| Principal repayment | Cash/bank | Loan receivable |
| Interest accrued | Interest receivable | Interest income |
| Interest paid | Cash/bank | Interest receivable |

Funeral receipts, earmarked funds, fees, distributions, and arrears need their own approved posting policies. A pledge, unpaid obligation, pending proof, or membership savings total must not be mistaken for cash in the bank.

### Reporting acceptance

Reports must distinguish contributions received, member savings, cash/bank liquidity, loan principal issued, principal repaid, interest accrued, interest collected, outstanding debt, arrears, and funeral funds held/handed over.

The target reconciliation is:

```text
Outstanding principal = principal issued - principal repayments
Outstanding interest  = interest accrued - interest repayments
Total loan owed       = outstanding principal + outstanding interest
```

Use mutually exclusive components: do not subtract the same repayment twice or add interest already included in a stored total. Document the accounting basis for each figure. Filters, exports, and statements must agree for the same group, currency, period, and verified statuses. Never combine currencies into one unlabeled total.

## Member and treasurer journeys (planned)

1. **Create/join:** sign in, create a group or open its shared code/link, satisfy the group's joining policy, and select an active membership.
2. **Member home:** show the current group, relevant contribution/event, separate savings/debt summaries, and a short recent-history list.
3. **Pay:** show approved deposit instructions and a reference; submit amount/proof or have an officer record an offline payment; await verification.
4. **Treasurer:** review evidence, approve/reject with explanations, resolve arrears, and reconcile cash/bank receipts.
5. **Funeral event:** open notice, share link, record contributions, review separate cash/bank tallies, produce handover report, and close with an audit record.
6. **Statements:** read and download understandable, group-specific statements.
7. **Earnings:** log a short shift, see take-home income, optionally earmark a stash, and separately choose to make a contribution.

Frontend design is the immediate focus. Welcome, create/join, group switcher, dashboard, and treasurer prototypes may precede the tenant migration, but mock data must be clearly separated from real operations. No public group-finance launch until authorization and accounting gates pass.

## Security and operating boundaries

### Multi-tenant release requirements (planned)

- Enable row-level security and explicit grants/policies on application tables; verify each group-scoped operation server-side.
- Test two independent groups and a multi-group member, including cross-group URLs, forged IDs, uploads, exports, and privileged commands.
- Partition proof storage by group and restrict access; use short-lived authorized links rather than publicly readable proofs.
- Keep service credentials out of the browser and repository; edge functions validate identity and permissions.
- Public event pages expose only approved notices, deposit instructions, and safe aggregates—not private balances, contact lists, or proof files.
- Public proof submissions require abuse protection, validation, and moderation; a public token is not administrative access.
- Apply consent, retention, deletion, and privacy practices consistent with POPIA and applicable local requirements.
- Record offline payments with the contributing person and recording officer separately identified.

### SADC and payments

Country, currency, timezone, phone formatting, and deposit channels must become explicit group settings. Start with controlled launch coverage; supporting a country selector does not mean every local payment provider is integrated. Banking/mobile-money instructions and proof tracking are not automated custody, settlement, or bank-account access. Any later payment/insurance offering needs appropriate provider and regulatory review.

### WhatsApp and mobile releases

Start with generated share links and live event pages. A later WhatsApp Business integration can use one central number, membership-aware routing, a group selector, and join codes. Automatic notifications require provider setup, approved messaging practices, consent, and operating costs.

The existing PWA is the starting point. Android packaging via a trusted web activity/PWABuilder and iOS packaging via Capacitor are discussed options, not completed releases. Signing, domain association, privacy/account-deletion flows, platform sign-in requirements, testing, and store review remain separate work.

## Phased roadmap

The agreed sequence remains shell cleanup → blueprint → multi-tenant core → dedicated modules. Frontend refinement can continue after the blueprint without claiming the tenant backend is ready.

| Phase | Status | Deliverable and completion gate |
| --- | --- | --- |
| **1. Portable shell** | **Complete, with known legacy test limitations** | Retire petrol/emergency presentation, keep records and roles, verify five-tab navigation |
| **2. Blueprint and frontend direction** | **README documented; new screens planned** | Current/target architecture, models, scope and handover; design welcome, create/join, group switcher, member/treasurer flow |
| **3. Multi-tenant foundation** | **Planned** | Groups, memberships, roles, settings, invites, storage isolation, migration mapping; cross-tenant denial tests and real treasurer/member checks |
| **3b. Accounting and reporting gate** | **Planned** | Balanced journal, atomic/idempotent posting, preserved opening/history mapping, separate cash/savings/debt/interest; statements reconcile to source data |
| **4a. Free village funeral template** | **Planned; first new society module** | Events, offline elders, proof review, approved public live page, WhatsApp share, cash/bank handover; verify a full event lifecycle |
| **4b. Earnings utility** | **Planned** | Adapt separate driver tracker; add hospitality/salon profiles; private shift data and non-posting stash suggestion |
| **5. Paid society templates and directory** | **Planned** | Monthly burial, then agreed grocery/rotating/lending scope; recurring dues, opt-in search, approved affordable group billing |
| **6. Distribution and operations** | **Planned** | WhatsApp automation where justified, Android/iOS release, monitoring, backups/restore checks, support access and capacity testing |

Do not move destructive cleanup, legacy role removal, or production financial backfills into frontend work. Mapping existing Hustlers Fund records into a future tenant requires its own reviewed migration and reconciliation; this README does not migrate the original fund.

### Decisions still open

- Final platform name and per-group branding rules.
- Paid-plan pricing, tiers, payment provider, and whether optional individual-paid features are needed.
- Invitation expiry, public/private groups, approval policy, and delegated officer permissions.
- Monthly burial benefit/claim rules and public-directory moderation.
- Launch countries/languages/payment channels and final salon earnings inputs.
- Detailed journal policies, migration mapping, and store release sequence.

These are product/design checkpoints, not hidden blockers to completing this documentation task.

## Local development

### Run the existing app

Use a current Node.js LTS environment and Bun. Clone the repository through your own Git connection, then run from its root:

```sh
bun install
bun run dev
```

Useful commands:

```sh
bun run test -- --maxWorkers=2
bun run lint
bun run build
```

The full test suite has known legacy role-matrix failures; do not interpret the focused phase-one pass as a fully green suite. For the phase-one regression scope:

```sh
bunx vitest run src/test/core-shell.test.ts src/test/wallet.test.ts --maxWorkers=2
```

### Configuration and environment safety

The client expects `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_SUPABASE_PROJECT_ID`, supplied by the connected Lovable Cloud environment. These are existing variable names, not instructions to change providers. No credential values belong in this README.

- Generated integration files and cloud-managed configuration should not be hand-edited.
- Never put private function credentials or database passwords in browser variables.
- Downloading code does not download database records, auth users, storage files, or backend secrets.
- Local code using a connected environment can change that environment's data. Confirm the target before testing writes or applying migrations; do not assume a code copy is automatically isolated.
- Deploying frontend code does not by itself deploy schema changes or backend functions.
- Commit source changes to save them; publishing the web app is a separate action.

## Co-developer handover

Start with `AGENTS.md`, this README, `roadmap.md`, the current routes, generated types, migrations, and relevant tests.

For every delivery:

1. State whether the change is frontend-only, data/access-related, or accounting-related.
2. Preserve history and implement only the approved scope.
3. Add focused tests for financial rules and access boundaries; verify real signed-in journeys, not only empty/demo screens.
4. Reconcile any migrated amounts to reviewed source records, with an exception report and a safe recovery plan.
5. Update this built/planned inventory and the roadmap when a milestone actually passes its gate.

**Success means:** a villager can contribute without a paywall, a treasurer can account for every verified payment, a member can understand their statement, and no society can access another society's private records.
