# Amanah Digital handover

Workspace: `/home/tahirali/github-build/Amanah/app`

- Branch: `feature/amanah-supabase-foundation`.
- Working tree has uncommitted changes. Current uncommitted paths: `docs/PHASE2A_RESUME.md`, `docs/PHASE2C_DEV_DEPLOYMENT_RUNBOOK.md`, `supabase/config.toml`, `supabase/.temp/`, `supabase/functions/`, `supabase/migrations/20261221200000_secure_backend.sql`, `supabase/tests/database/phase2c_backend_test.sql`, `docs/PHASE2B4_READ_ONLY_AUDIT.md`, and `docs/PHASE2B4_READ_ONLY_AUDIT.sql`.
- Phase 2C.7 changed `supabase/functions/amanah-pilot/index.ts` to require `AMANAH_DB_CA_PEM` and verify the pooler certificate chain and URL hostname (`rejectUnauthorized: true`, `servername` set from the pooler URL). Credentials and private keys are not in source.
- Local TLS checks in Supabase Edge Runtime `v1.74.2` with Postgres.js `3.4.3`: trusted synthetic CA succeeded (HTTP 200); expired, untrusted-chain and hostname-mismatch certificates were rejected; Edge returned sanitized 503 responses. Pool settings remain `max: 1`, `prepare: false`, `max_pipeline: 0`.
- Previously passed: 83/83 pgTAP assertions (47 foundation + 36 Phase 2C), 12/12 Edge HTTP cases, and 4/4 validation tests. The SQL suite was not rerun for the TLS-only change.
- Remote migration status, confirmed by the user's SQL Editor screenshot: only foundation `20261221000000` is applied; secure backend `20261221200000` remains pending.
- Hosted checks remain: actual Supabase CA and pooler, gateway JWT behavior, concurrency, and reconnect behavior.
- Next task: Phase 2C.8 local review and selective commit, followed by separate development deployment gates and approvals.
- Safety: preserve the deployed foundation migration; never stage `supabase/.temp`; no remote writes, secrets, commits, pushes or deployments without separate explicit authorization.
