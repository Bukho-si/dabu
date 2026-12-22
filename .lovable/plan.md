# Phone sign-in with the member's WhatsApp number

## What members will get

On the sign-in screen, members choose **Phone** or **Email**.

```text
Phone (default)                      Email (unchanged)
1. Pick country: South Africa +27    Email + password, exactly as today
   or Zimbabwe +263
2. Type WhatsApp number
3. Receive a 6-digit code by SMS
4. Enter the code -> signed in
```

- One flow for new and returning members: a number that has never been used creates the account, a known number signs in. No password to remember.
- New members are asked for their full name once, on first sign-in.
- The code arrives by ordinary SMS, not inside WhatsApp.
- Email sign-in, password recovery and existing accounts stay exactly as they are.

## What I found in the live app

- Sign-in today is email and password only.
- No phone numbers are saved yet: 0 of the 12 current members and 0 profiles have a number, and the shared Masikhalisane register file contains names and payment marks but no numbers. The numbers you have need to be loaded before WhatsApp buttons or number matching can use them.
- Joining a group with an invitation code always creates a fresh membership. It does not recognise a person the treasurer already added by name, so that person would appear twice.

## Steps

1. **Turn on phone sign-in** in Lovable Cloud (More -> Users -> Settings -> Sign in methods -> Phone). This needs an SMS sending service connected there, and each code sent is charged by that service. I have not verified which services or prices apply; I will confirm on that settings page before building and tell you what it needs from you.
2. **Rebuild the sign-in screen** (`src/v2/pages/SignIn.tsx`): Phone / Email switch, country picker, number field, code entry with resend after a short wait, change-number link, clear messages for a wrong or expired code and for too many attempts. Built for 360 px, one hand, numeric keypad.
3. **Number handling**: one small helper that turns what people type (072 123 4567, 27 72..., +263 77...) into the single international format, with tests for South African and Zimbabwean numbers.
4. **First-time name step**: after the first successful code, ask for full name before entering the app.
5. **Check the rest of the app with a phone-only account**: screens that assume an email (profile, More, password recovery row) must not break or show blanks.
6. **Walk the journey end to end** on a phone-sized screen: new number, returning number, wrong code, then join a group with an invitation code.
7. **Update the hand-off notes** (`LOVABLE_TASKS.md`, `DABU_MAP.md`, dated note in `DEEPSEEK_HARNESS_TASKS.md`).

## Needs the co-developer (not built by me)

Recognising an already-registered member by their verified number, so that signing in attaches them to the row the treasurer created instead of making a duplicate. This is a database rule change in the co-developer's area; I will write the exact request in `LOVABLE_TASKS.md`. Until it lands, phone sign-in works, but members added by name are not linked automatically.

## Technical details

- Client calls: `supabase.auth.signInWithOtp({ phone, options: { data: { full_name } } })` then `supabase.auth.verifyOtp({ phone, token, type: 'sms' })`; session delivered through the existing auth listener and `next` redirect.
- No new dependency; existing `Input`, `Button`, `Shell`, `ErrorBox`, and the project's OTP input if present in `src/components/ui`.
- Phone helper lives beside the page (`src/v2/pages/signin/phone.ts`), not in `src/v2/lib`, to stay inside Lovable's area; test in `src/test/v2-phone.test.ts`.
- Store numbers in E.164 (`+27...`, `+263...`) so the same value later drives `wa.me` links and the unique `(organization_id, phone)` index.
- Co-developer request: an RPC (for example `claim_membership_by_phone`) that reads the verified phone from the session, matches `organization_members.phone` where `user_id is null`, sets `user_id`, and audits it; plus `join_organization` checking that match first. Stored member phones must be E.164 for the match to work, so `add_member` / `import_roster` should normalise on write.
- No schema change, no migration and no financial code touched in this plan.

## Optional ideas

- Google sign-in beside Phone and Email.
- Let an email member add and verify their number later from More.
