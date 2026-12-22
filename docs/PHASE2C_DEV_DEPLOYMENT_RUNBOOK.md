# Phase 2C development deployment readiness (21 December 2026)

**Target:** only `amanah-digital-dev` (`vjkqyvnyboncjvfrdmde`). This is a review
runbook, not authorization to write to the project. The public website, public
registration, SMS, bookings and identity verification remain disabled.

## Evidence and findings

| Check | Result | Evidence or gate |
| --- | --- | --- |
| Branch and source scope | PASS | `feature/amanah-supabase-foundation`, HEAD `84e089ed72ab043a506416755c3f47cc8ff0ad2e` at review. Phase 2C migration, Edge files and tests are untracked; `supabase/config.toml` and the earlier resume checkpoint are modified. The Phase 2B.4 audit files and `supabase/.temp/` are also untracked. Review all files before staging. |
| Deployed foundation migration | PASS (local) | `git diff --exit-code -- supabase/migrations/20261221000000_backend_foundation.sql` succeeds. The new migration sorts after it as `20261221200000_secure_backend.sql`. |
| Linked project | PASS (local) | `supabase/.temp/project-ref` contains `vjkqyvnyboncjvfrdmde`; `config.toml` names `amanah-digital-dev`. This is not a fresh remote identity check. |
| Remote migration history | PASS (user-confirmed, 21 December 2026) | The user's read-only SQL Editor screenshot shows exactly `20261221000000` remotely; `20261221200000` has not been applied. Codex did not independently access the project: its earlier read-only CLI attempt returned `401 Invalid access token`. Recheck immediately before a future push to detect drift. |
| Restricted database role | PASS (source and prior local tests) | Migration creates `amanah_edge LOGIN NOINHERIT NOBYPASSRLS` without `PASSWORD`; grants `USAGE` on `private`, no direct table grants, and `EXECUTE` on exactly seven operation functions. Two internal helpers are not granted to it. Privileges inherited from a hosted role/default ACL need catalog verification after migration. |
| Function boundary | PASS (source and prior local tests) | Nine new functions use `SECURITY DEFINER`, empty `search_path`, qualified relations and bound query parameters at the Edge boundary. Reviewer checks use `private.reviewers` plus current confirmed email. Edge obtains the actor from Supabase Auth `/auth/v1/user`; request-body IDs are only operation targets. A stolen restricted DB credential could still supply an arbitrary actor UUID, so its confidentiality is critical. |
| Local validation | PASS (local) | Earlier disposable PostgreSQL: 47 foundation + 36 Phase 2C pgTAP assertions passed; those SQL tests were not rerun for the TLS-only change. The production-source function was bundled and served again in Supabase Edge Runtime `v1.74.2`: one trusted-CA database query returned 200, 12/12 HTTP cases passed, 4/4 validation tests passed, and app TypeScript typecheck passed. Prior local GoTrue/restricted-role/concurrent diagnostics used a temporary copy outside this repository. None are hosted tests. |
| Gateway and Auth | UNVERIFIED (hosted) | `verify_jwt = true` is a gateway check, and the handler independently sends the bearer token to this project's Auth `/user` endpoint. A valid Auth user ID, not a body field, is passed as `p_actor`. Supabase's gateway can admit an API key alone for compatibility, but the handler's `Bearer` check and Auth `/user` call must reject it. Test all cases through the real hosted URL. |
| TLS certificate and hostname verification | PASS (local), UNVERIFIED (hosted) | Postgres.js `3.4.3` now receives `ssl: { ca: AMANAH_DB_CA_PEM, rejectUnauthorized: true, servername: <pooler URL hostname> }`. Actual Edge Runtime accepted a trusted synthetic CA (HTTP 200) and rejected expired, wrong-host and untrusted-chain certificates (fresh-isolate HTTP 503). Pinned-driver errors were `CERT_HAS_EXPIRED`, `ERR_TLS_CERT_ALTNAME_INVALID` and `UNABLE_TO_VERIFY_LEAF_SIGNATURE`. Supabase project certificate and hosted chain remain untested. |
| Supavisor transaction pooling | UNVERIFIED (hosted) | No hosted shared-pooler test exists. Postgres.js keeps `max: 1` per warm isolate, `prepare: false`, `max_pipeline: 0`; aggregate connections can still grow with isolate count. A stale local connection briefly timed out after replacing the test server; a fresh isolate returned a sanitized 503. Hosted reconnection and concurrency need explicit tests. |
| Reviewer provisioning | **UNVERIFIED** | Migration creates an empty `private.reviewers` table with RLS and no client/Edge table grant. A trusted database administrator must separately approve and provision active reviewer rows for synthetic, confirmed-email invitees; no reviewer or account is provisioned here. |

The Phase 2B.4 catalog audit has incomplete retained result sets. After the new
migration, inspect effective schema/table/function privileges, object ownership,
policies, role attributes and exposed API schemas in the hosted catalog. Catalog
inspection does not replace hosted authorization and state-transition tests.
The seven edge-callable functions take `p_actor` as an argument and trust the
restricted connection; PostgreSQL cannot cryptographically bind that UUID to a
JWT. Only the Edge handler's validated Auth response supplies `p_actor`. A leaked
`amanah_edge` password would permit forged actor IDs in direct function calls.
Keep the password solely in approved server-side secret storage, rotate it on
suspected exposure, and verify that no other role can connect as `amanah_edge`.

## Runtime configuration to review, never print in logs

- `AMANAH_DB_URL`: secret URI for **only** `amanah_edge.<project-ref>` via the
  dedicated project's shared transaction pooler on port `6543`. Generate a
  unique role password using an approved secret-management path; never commit it,
  put it in `VITE_*`, paste it into chat, or use the `postgres` or `service_role`
  credential. The Edge code rejects the wrong username, host suffix or port.
- `AMANAH_DB_CA_PEM`: PEM text of the trusted **server root certificate for
  this project's database/pooler**, obtained from the dedicated project's
  Database Settings by an approved operator. Store it as an Edge secret or
  equivalent controlled runtime value; do not commit a test CA or private key.
  The function refuses to start without it. Replace it deliberately when the
  project CA rotates; a wrong/expired CA must fail closed.
- `AMANAH_PROJECT_REF`: `vjkqyvnyboncjvfrdmde`.
- `SUPABASE_URL` must be the exact HTTPS API URL of that same project; verify
  this at provisioning, since startup code does not cross-check it against the
  project ref. The pooler host must also be copied from that project's Connect
  panel; the source checks its suffix and port, not a pinned host identity.
- `AMANAH_ALLOWED_ORIGIN`: exact pilot client origin; no wildcard.
- `SUPABASE_URL` and a project publishable/legacy anon key are used only to ask
  Auth to validate the bearer token. Hosted Supabase injects these names; verify
  availability and key mode without logging values. The code accepts
  `SUPABASE_PUBLISHABLE_KEY`, the `default` member of
  `SUPABASE_PUBLISHABLE_KEYS`, or `SUPABASE_ANON_KEY`. No service-role key is used.
- `[functions.amanah-pilot] verify_jwt = true` must be preserved at deployment;
  never use `--no-verify-jwt`. Confirm actual user-token gateway behavior, as
  well as rejection of API-key-only calls, before use.

The connection now passes the trusted CA, `rejectUnauthorized: true`, and the
pooler URL hostname as `servername` to Postgres.js/Node TLS. In pinned
Postgres.js `3.4.3`, the previous `ssl: 'require'` path explicitly disabled
certificate validation, while an SSL options object is forwarded to
`tls.connect`. The URL hostname is checked as a pooler domain and used for
certificate hostname verification. Do not use `rejectUnauthorized: false`, an
insecure Deno TLS flag, or an IP address that bypasses hostname checking.
Supabase also warns that Postgres.js pipelining can misbehave with the shared
transaction pooler; the code retains `max_pipeline: 0` and does not use
`sql.begin()`. Hosted CA compatibility, reconnection and concurrency still need
testing.

## Controlled, development-only sequence

1. **Local commit gate.** Review `git status --short`, `git diff --check`, the
   full Phase 2C SQL/Edge/test/config diff, and the untracked audit files. Confirm
   the foundation migration checksum against the previously approved commit.
   Re-run local SQL and Edge runtime tests. Stage only explicitly reviewed Phase
   2C files and approved documentation; leave `supabase/.temp/` unstaged. Commit
   locally after review. Do not push as part of this gate.
2. **Target and dry-run gate.** With an operator's existing authenticated CLI,
   independently confirm the linked ref is `vjkqyvnyboncjvfrdmde` and inspect
   `supabase migration list --linked`. Take a fresh development schema backup
   and retain it outside the repository. Run
   `supabase db push --dry-run --linked`. Proceed only if remote history has
   foundation `20261221000000` and **exactly one** pending migration,
   `20261221200000_secure_backend.sql`. The 21 December screenshot is the
   baseline, not a substitute for this immediate pre-push check. Any 401, other
   ref, checksum mismatch, extra migration or unexplained warning halts the
   process.
3. **Migration approval gate.** Obtain explicit approval for that exact file and
   target. Only then run `supabase db push --linked`. Confirm migration history,
   role attributes, function owners/search paths, grants, RLS, reviewer table
   access and expected object count with read-only catalog queries. Do not use
   `migration repair` to conceal a failure.
4. **Credential and reviewer gate.** Verify the exact pooler host and obtain
   the dedicated project's server root certificate through an approved operator
   path; review its validity and install its PEM text as `AMANAH_DB_CA_PEM`.
   Separately approve secure password creation
   for `amanah_edge`, store it in an approved secret manager, and configure the
   Edge secret without echoing it to a shell, logs or source. Provision only
   specifically approved synthetic reviewer Auth IDs through a trusted DBA
   path; verify each has confirmed email. Reinspect effective grants. A SQL
   Editor password literal or checked-in `.env` is not an acceptable path.
5. **Edge deployment approval gate.** Confirm the gateway/key mode and
   certificate source/configuration, then obtain explicit approval to
   deploy only `amanah-pilot` to the verified development ref. Confirm the
   deployed function retains JWT verification and the API exposes only `public`
   and `graphql_public`, never `private`.
6. **Hosted test gate.** Run the matrix below using separately approved,
   disposable invite-only accounts and supported Auth admin/test workflows.
   Keep public sign-up, SMS and bookings disabled. Record sanitized HTTP status,
   catalog and state evidence. Stop on any failure before website integration.

## Hosted integration acceptance matrix (not yet run)

Use the real `https://vjkqyvnyboncjvfrdmde.supabase.co/functions/v1/amanah-pilot`
gateway, the restricted role's hosted pooler path and approved synthetic users.
The cited HTTP statuses are the current handler's expected responses; a gateway
may reject earlier with 401. Never copy tokens, connection strings or personal
data into test reports. Auth confirmations must be changed only through supported
Auth workflows, not direct writes to `auth.users`.

| Test | PASS criterion; anything else is FAIL |
| --- | --- |
| Gateway and actor | Missing/malformed/tampered/expired/cross-project JWT and API-key-only request cannot perform an operation (401 at gateway/handler). Valid same-project user JWT reaches a permitted operation. An `actor_id` or equivalent body field is rejected (400), and a reviewer target UUID never becomes the actor. |
| Client permissions | `anon`/`authenticated` cannot call private functions or read/write private tables via Data API or direct permitted test connection. `amanah_edge` has no direct table DML, `BYPASSRLS`, role inheritance or internal-helper `EXECUTE`; only the seven approved operation grants are effective. Hosted API schemas exclude `private`. |
| Reviewer authorization and roles | Nonreviewer and inactive reviewer get 409 for queue, role changes, decisions and publication; no state changes. Active confirmed-email reviewer can assign only `customer`/`provider` to confirmed-email accounts. Removing provider role suspends a published profile in the same committed operation. Reviewer IDs are provisioned only by the approved DBA path. |
| Draft and submission | Confirmed-email provider can save/read only own draft; another provider's data never appears. Draft remains draft when phone is absent, unconfirmed, changed or non-`+923...`; submission returns 409. With current confirmed email and canonical confirmed Pakistan mobile, submission returns 200 and state becomes pending once. Body-supplied actor fields and oversized/malformed payloads are rejected. |
| Review and resubmission | Nonreviewer cannot decide. Active reviewer rejects pending application to rejected; rejected-to-pending resubmission fails 409 after confirmation loss, succeeds 200 only after fresh Auth confirmation. Approval fails 409 with lost email or phone confirmation and succeeds 200 from pending only with current confirmation. Invalid transitions fail without changing state. |
| Publication | Only active reviewer publishes an approved, currently confirmed provider: 200, visible in public reads with `verification_status = unverified`. Unapproved or no-longer-confirmed provider returns 409; no public row appears. OTP never marks identity verified. |
| Revocation and atomicity | After publication, change the provider's phone through an approved Auth test workflow and confirm the new number is not yet confirmed. Active reviewer `revoke` returns 200 despite contact loss; application becomes rejected and profile suspended, disappearing from public reads. Concurrent publish/revoke never leaves a published profile with a rejected application. Failed operations leave both states unchanged; forced mid-transaction failure remains a local-only test unless a separately approved hosted fixture is designed. |
| Pooler and TLS | Under concurrent function calls, every authorized operation completes with correct actor/result, no hangs, row mix-ups or connection exhaustion; inspect sanitized pooler metrics. After a controlled connection interruption, requests recover or fail promptly with sanitized errors. Verify the hosted project CA chain and exact pooler hostname using the deployed runtime setting; a wrong CA or hostname fails closed. |

## Failure and rollback

- Before migration, stop if the dry run differs; no rollback is needed.
- If migration application fails, retain the CLI error and current migration
  history, inspect catalog state read-only, and prepare a reviewed forward
  corrective migration if needed. Determine whether the role, table, functions
  or migration-history row exist before any retry. Do not rerun blindly, use
  `migration repair` to mask drift, or use `db reset` remotely.
- If credential provisioning fails, do not deploy the Edge function. Revoke or
  rotate any partially provisioned role password/secret through the approved
  operator path, verify the role cannot be used with the abandoned credential,
  and reconcile secret-manager state before retrying. No reviewer should be
  activated until the restricted connection and grants are validated.
- If Edge deployment or hosted tests fail, disable/stop invocations, rotate the
  restricted role credential and Edge secret when exposure is possible, and
  deactivate affected reviewer access through approved operations. Redeploy a
  reviewed prior function artifact only after separate approval. Confirm the
  function is no longer callable and public profiles are not incorrectly visible.
  Schema/data restoration from backup is a separate decision because it can
  discard newer development records; a schema dump does not contain passwords
  or data.

References: [Supabase CLI migration dry run](https://supabase.com/docs/reference/cli/introduction),
[Edge secrets](https://supabase.com/docs/guides/functions/secrets),
[Postgres connection and TLS](https://supabase.com/docs/guides/database/connecting-to-postgres),
[Postgres.js pooler caveat](https://supabase.com/docs/guides/database/postgres-js),
[Edge authentication headers](https://supabase.com/docs/guides/functions/auth-headers).
