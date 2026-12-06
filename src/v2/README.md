# Dabu v2 — frontend contract

This folder is the new app. Legacy screens live in `src/pages` and stay untouched
until cutover.

## Use the context, not the database

```tsx
import { useOrg } from '@/v2/lib/org-context';
import { TEMPLATE_LABELS } from '@/v2/lib/types';

const { memberships, activeOrg, activeMembership, createOrganization, joinOrganization } = useOrg();
```

- `memberships` — groups the signed-in user belongs to.
- `activeOrg` / `activeMembership` — the selected group and the user's role in it.
- `createOrganization(input)` — returns the new organisation id.
- `joinOrganization(token)` — returns the organisation id.
- `createInvitation({ organizationId, role })` — returns a one-time token to share.

Nothing here queries Supabase directly. Financial writes will go through RPCs in
the same way.

## Mock mode

```sh
VITE_V2_MOCK=1 npm run dev
```

Uses `src/v2/lib/mock.ts` so screens can be built before the migration is
applied. Never enable it in a deployed build.

## States that must exist

- loading: no layout jump, skeleton or spinner
- empty: "no groups yet" with create and join actions
- error: readable message and a retry that actually retries
- disabled: while create/join is in flight; prevent double submit

## Rules

- Mobile first: 360 px, one-handed, safe-area padding.
- Gold/navy design tokens from `src/index.css`. Do not import another palette.
- No money amount is calculated in a component; format only what the API returns.
- A group id from the URL is a lookup key, not permission. The API/RLS decides.
