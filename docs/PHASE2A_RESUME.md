# Phase 2A resume checkpoint

Workspace: `/home/tahirali/github-build/Amanah/app`

## Current repository state

- Branch: `main`, HEAD `e475d6c` (`origin/main` at the last local check).
- Five existing Phase 2A files are untracked and preserved:
  - `docs/SUPABASE_DEV_SETUP.md`
  - `docs/supabase-env.example`
  - `supabase/config.toml`
  - `supabase/migrations/20261221000000_backend_foundation.sql`
  - `supabase/tests/database/foundation_rls_test.sql`
- `docs/PHASE2A_RESUME.md` is this new checkpoint.
- No verification-architecture edits, commit, push or deployment have been made for the latest request.
- No Supabase project has been created or connected; no dependencies were installed.

## Existing validation

- The migration and all 19 pgTAP assertions passed inside a temporary, network-disabled local Postgres container. The container was removed.
- `npm run typecheck` passed.
- `git diff --check` and config/whitespace checks passed.
- Direct `supabase test db` could not connect to a CLI-managed local database. Use the successful isolated SQL test run as evidence; do not claim the CLI command passed.

## Remaining requested work

1. Review the current migration and documentation before editing.
2. Keep Supabase Auth as the source for `email_confirmed_at` and `phone_confirmed_at`; do not store duplicate email/phone verification flags.
3. Design mandatory confirmed-email role assignment, provider application submission gated on confirmed email and phone, and customer phone verification before a future first booking request. No booking table or flow is active yet.
4. Add a private, server-only Pakistan mobile normalizer for canonical `+923...` values; preserve uniqueness through Auth rather than a second phone registry. Do not enable SMS. Document Auth phone-change confirmation and rate/abuse controls.
5. Keep identity verification separate and server-controlled; OTP must never set identity verification. Preserve RLS and extend pgTAP coverage.
6. Re-run the existing 19 security assertions plus focused new tests. Check secrets, project references, and that public app source/workflows remain unchanged.
7. Only if validation passes and the working tree is exactly expected: fetch/check remote `main`, create `feature/amanah-supabase-foundation` from synchronized `main`, then commit and push only the approved Phase 2A files. Stop on divergence or unexpected changes. Never deploy or merge.

## Resume

From the desired terminal:

```sh
cd /home/tahirali/github-build/Amanah/app
codex resume --last
```

Next instruction: “Continue the Phase 2A verification-architecture task from `docs/PHASE2A_RESUME.md`. Preserve all current untracked files, complete the local validation, then create and push the feature branch only if all checks pass. Do not connect to Supabase or deploy.”
