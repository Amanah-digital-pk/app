# Phase 2B.4: read-only development database audit

Open the SQL Editor for **`amanah-digital-dev`** (project reference
`vjkqyvnyboncjvfrdmde`). Confirm the project name and reference in the SQL
Editor before pasting SQL; the script cannot identify its remote target. Copy
and run each semicolon-terminated statement in
[`PHASE2B4_READ_ONLY_AUDIT.sql`](PHASE2B4_READ_ONLY_AUDIT.sql) separately, in
order, and retain all 16 result sets. Sections 4, 7, 8, 9 and 10 contain
multiple statements. The script reads catalog and migration metadata only. It
does not use the 47-assertion pgTAP fixture because that fixture writes
synthetic Auth users inside a rolled-back transaction.

Compare the results with the committed
`supabase/migrations/20261221000000_backend_foundation.sql`:

| Query | Catalog result to expect |
| --- | --- |
| 1 | One remote history row: `20261221000000`. |
| 2 | Six expected ordinary tables (`relkind = r`), all with RLS enabled. |
| 3 | No missing, extra or mismatched columns among the six tables. |
| 4 | Sixteen defaults and 31 validated constraints; compare every displayed definition, including Auth foreign keys, state checks and publication checks. |
| 5 | Four `SELECT` policies only: owner account read, published professional read, active category read, and published/active offering read. No private-table or write policy. |
| 6 | `anon` can select only the three public catalog tables; `authenticated` can also select `account_profiles`. Neither client role has any listed write or administration privilege; inspect `explicit_acl` for other privilege types. Review `service_role` separately because it may bypass RLS; it must stay server-side. |
| 7 | Neither client role has `USAGE` or `CREATE` on `private`, or `EXECUTE` on its functions. Exactly five private functions. All have an empty `search_path`; the four authorization/trigger helpers are `SECURITY DEFINER`, while the mobile normalizer is not. Review owner and `service_role` privileges. |
| 8 | Exactly three enabled `BEFORE INSERT OR UPDATE` user triggers across all six tables, on roles, applications and professional profiles. The contact trigger source checks Auth confirmation, state transitions and `submitted_at` changes; inspect the full definition for the exact condition. |
| 9 | Four Auth user columns present (`id`, `email_confirmed_at`, `phone`, `phone_confirmed_at`); no app-owned phone or confirmation columns. |
| 10 | Six expected app tables, four policies and five private functions. Investigate every `REVIEW` row against the pre-migration schema baseline; catalog state alone cannot establish when it was created. |

Treat a mismatch, missing object, extra policy, client write grant, exposed
private function, or changed trigger source as **FAIL** pending investigation.
Mark a check **UNVERIFIED** if SQL Editor access or the required metadata is
unavailable. A matching catalog is **PASS for structure only**. Source text and
catalog privileges cannot prove that unconfirmed users are rejected at runtime,
that a rejected application cannot bypass resubmission checks, or that the
hosted API excludes `private`. Those require separately approved behavior and
API configuration checks. Do not create users or run write-based tests as part
of this audit.

## Consolidated result (user-run SQL Editor audit)

The user ran the read-only audit in `amanah-digital-dev`
(`vjkqyvnyboncjvfrdmde`). The reported visible results confirm the items
marked PASS below. The complete 16 result sets are not retained in this
repository, so unreported details remain UNVERIFIED. No remote behavioral test
was run by Codex. The 47 local pgTAP assertions were previously reported
passing; they use synthetic data in a rolled-back transaction and do not test
the deployed database or a `service_role` workflow.

| Check | Status | Evidence and limit |
| --- | --- | --- |
| Migration `20261221000000` in remote history | PASS | User-confirmed SQL Editor result. |
| Six foundation tables and RLS enabled | PASS | Visible catalog evidence reported for all six; exact relation kinds, columns, defaults and constraints remain UNVERIFIED. |
| Four public `SELECT` policies | PASS | Visible policy inventory reported; exact roles, expressions and absence of additional policies outside the reported inventory remain UNVERIFIED. |
| Five expected private functions and restricted client execution | PASS | Visible function inventory and restrictions reported; retain role-by-role results before relying on effective access. |
| Auth confirmation dependencies | PASS | Visible catalog/source evidence reported; this confirms dependencies in definitions, not runtime rejection. Exact Auth-column and app-column inventories remain UNVERIFIED. |
| Client table grants and private-schema `USAGE`/`CREATE` | UNVERIFIED | Effective privilege and schema-access result sets were not supplied in the checkpoint. RLS and lack of policies do not replace grant checks. |
| `service_role` access and server-side workflow | UNVERIFIED | Need effective private-schema `USAGE`, table DML, and `EXECUTE` on callable helpers, plus a chosen server connection/API path. |
| Trigger wiring, full gate source, owners and function `search_path` | UNVERIFIED | The reported summaries do not establish every trigger or function setting. |
| Unexpected objects and full column/constraint inventory | UNVERIFIED | Compare all remaining result sets with the committed migration and the pre-migration baseline. |
| Remote provider-submission bypass resistance and hosted API exposure | UNVERIFIED | Catalog inspection cannot prove runtime behavior or API schema configuration. |

No FAIL is established by the reported results. Phase 2C server-side writes
remain blocked pending a reviewed access design and the missing effective-grant
results. The migration explicitly revokes client access but grants no access
directly to `service_role` on `private` or its functions. Supabase defaults may
affect actual privileges; inspect the SQL Editor results rather than assuming
either access or denial. `BYPASSRLS` skips RLS checks only: it does not supply
schema `USAGE`, table privileges or function `EXECUTE`. A service-role API client
also cannot address `private` through an API that does not expose that schema.
Choose and verify a server-only path for role assignment, application review,
mobile normalization and future booking eligibility before enabling those
workflows. Keep `private` out of the public API exposure list.
