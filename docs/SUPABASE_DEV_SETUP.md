# Supabase Phase 2A: local and separate development setup

This repository contains schema and policy preparation only. The public Vite app
does not import Supabase or connect to a database. No accounts, bookings, payments,
identity uploads or SMS sign-in are enabled. The fictional `DEMO · AA` profiles
remain hardcoded frontend examples and must never be seeded into these tables.

## Schema and access

`public.account_profiles` stores minimal per-user display settings; email stays
in Supabase Auth. `private.account_roles` assigns customer/provider roles.
`private.provider_applications` records manual decisions. Published
`public.professional_profiles`, active `public.service_categories`, and their
`public.professional_services` links are the only anonymous reads. All six tables
have RLS. There are no browser write grants, no policies for writes, and no client
access to the private schema. Only a privileged administrator can create accounts,
assign roles, review applications or change profile publication. The migration
blocks `verified` until a later reviewed verification workflow is implemented.
Approval means **Registered — unverified**, not identity verification.

## Contact confirmation architecture

Supabase Auth is the source of truth for `email_confirmed_at`, `phone`, and
`phone_confirmed_at`. No application table copies their status or maintains a
second phone registry. Only an Auth-confirmed email may receive a customer or
provider role. A provider application can remain a draft, but submission
requires a provider role, confirmed email, and confirmed Pakistan mobile in
Auth. Approval and publication still require manual review; an OTP never marks
identity or professional verification as complete.

`private.normalize_pakistan_mobile(text)` accepts `03...`, `923...`, or
`+923...` mobile input and returns canonical `+923...`. It has no client
execute grant and must be called only by a privileged server before an eventual
Auth phone update. Supabase Auth must handle phone uniqueness and the phone
change confirmation challenge. The server must use Auth's supported phone
update and verification APIs, never write Auth confirmation timestamps itself.
It must require a fresh confirmation for a changed number and recheck Auth
state at each protected action. These SQL tests set timestamps directly only
for disposable synthetic fixtures.

Before enabling phone confirmation, configure an SMS provider, consent and
privacy notices, per-number and per-account rate limits, resend cooldowns,
attempt caps, cost limits, and abuse monitoring. Keep public sign-up and SMS
disabled in this phase. A future privileged booking transaction must call
`private.assert_customer_booking_eligible(uuid)` before accepting its first
or any later request; it checks customer role plus confirmed email and phone.
No booking table or API is active yet. The future integration must use the
authenticated caller's Auth user ID, not a client-supplied customer ID.

## Local validation before a remote migration

Use an isolated local Supabase CLI stack, never another product's project. The
CLI's local configuration disables public sign-up, anonymous sign-in and SMS
sign-up. No remote project ID or credentials are stored in this repository.

From this `app/` directory, with an existing Supabase CLI and Docker runtime:

```sh
supabase start
supabase db reset
supabase test db
supabase stop
```

`db reset` **deletes local database data**; use it only on a disposable local
stack. Tests create synthetic users inside a transaction and roll them back.
If the runtime is unavailable, do not claim the SQL tests passed. Review SQL
statically and rerun the commands when an isolated local stack is available.

## Dedicated development project (migration requires separate approval)

The dedicated `amanah-digital-dev` Supabase project already exists. Its actual
project reference is distinct from the local `project_id` in `supabase/config.toml`.
Confirm its region, retention, privacy notices and operator ownership before a
migration. Confirm in that project's Auth settings that public sign-up and
phone/SMS providers are disabled, email confirmation is enabled, and redirect
URLs are limited to exact development
callbacks. Invite only synthetic test users through an authorised admin workflow;
never collect real personal data for schema tests. Review the migration and test
results locally before applying it to that project. Do not link this checkout
until the target and migration are separately approved; never use another
project's credentials.

The installed Supabase CLI is v2.109.1. After separate approval, check the
project reference, available `pgtap` extension, empty target tables, remote API
schema exposure and a fresh backup. Use explicit `--linked` flags to keep the
remote target clear:

```sh
supabase link --project-ref <ACTUAL_AMANAH_DEV_PROJECT_REF>
supabase migration list --linked
supabase db dump --linked -f /tmp/amanah-before-phase2a.sql
supabase db push --dry-run --linked
# After reviewing the exact target and pending migration, and separate approval:
supabase db push --linked
```

Repeat role, cross-user and REST access tests against that development project
before any frontend integration. The
environment example in `docs/supabase-env.example` contains only the public URL
and publishable key; **never** put service-role keys or database passwords in
`VITE_*` variables, Git or browser assets.

To test transactional rollback, use a disposable local Supabase database **before**
this migration is applied (for example a temporary validation copy). In `psql`
connected to that local database, run `BEGIN;`, then `\i` the migration file,
then `ROLLBACK;`. `SELECT to_regclass('public.account_profiles');` must return
NULL. Apply the migration normally in that disposable copy and run the SQL tests.
Do not use `db reset` on a remote project. For a populated environment, prefer a
reviewed forward corrective migration; restoring a backup can discard newer
records and requires a separate data-impact decision.

Phone possession verification is future work only. Do not turn on SMS Auth,
add real phone numbers or label profiles verified in this phase.
