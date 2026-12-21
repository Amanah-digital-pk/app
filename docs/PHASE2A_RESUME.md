# Phase 2A resume checkpoint

Workspace: `/home/tahirali/github-build/Amanah/app`

## Current Phase 2 status

- Branch: `feature/amanah-supabase-foundation`. The foundation migration and 47-assertion local test suite were committed at `f91dd3482bc5903ddb6ec6f3e3356c0b2ef445ca`.
- The user independently confirmed that the dedicated `amanah-digital-dev` project (`vjkqyvnyboncjvfrdmde`) records migration `20261221000000` in both local and remote history. Codex has not independently confirmed the remote result.
- The Phase 2B.4 post-migration security audit is pending. No remote catalog or behavioral check was completed in that audit.
- Codex cannot access the user's terminal-only Supabase credentials; its CLI attempt returned `401 Invalid access token`. Do not ask the user to paste credentials into chat or logs.
- Remote SQL, Auth settings changes, user creation, frontend deployment and merge remain outside this checkpoint. The user separately authorized committing and pushing this documentation update.

## Historical Phase 2A repository state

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

## Historical local validation

- The migration and all 19 pgTAP assertions passed inside a temporary, network-disabled local Postgres container. The container was removed.
- `npm run typecheck` passed.
- `git diff --check` and config/whitespace checks passed.
- Direct `supabase test db` could not connect to a CLI-managed local database. Use the successful isolated SQL test run as evidence; do not claim the CLI command passed.

## Historical Phase 2A work list

1. Review the current migration and documentation before editing.
2. Keep Supabase Auth as the source for `email_confirmed_at` and `phone_confirmed_at`; do not store duplicate email/phone verification flags.
3. Design mandatory confirmed-email role assignment, provider application submission gated on confirmed email and phone, and customer phone verification before a future first booking request. No booking table or flow is active yet.
4. Add a private, server-only Pakistan mobile normalizer for canonical `+923...` values; preserve uniqueness through Auth rather than a second phone registry. Do not enable SMS. Document Auth phone-change confirmation and rate/abuse controls.
5. Keep identity verification separate and server-controlled; OTP must never set identity verification. Preserve RLS and extend pgTAP coverage.
6. Re-run the existing 19 security assertions plus focused new tests. Check secrets, project references, and that public app source/workflows remain unchanged.
7. Only if validation passes and the working tree is exactly expected: fetch/check remote `main`, create `feature/amanah-supabase-foundation` from synchronized `main`, then commit and push only the approved Phase 2A files. Stop on divergence or unexpected changes. Never deploy or merge.

## Historical resume instruction

From the desired terminal:

```sh
cd /home/tahirali/github-build/Amanah/app
codex resume --last
```

Next instruction: “Continue the Phase 2A verification-architecture task from `docs/PHASE2A_RESUME.md`. Preserve all current untracked files, complete the local validation, then create and push the feature branch only if all checks pass. Do not connect to Supabase or deploy.”
