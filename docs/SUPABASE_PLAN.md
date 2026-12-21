# Amanah Supabase implementation plan — design only

Status: proposed, 21 December 2026. Nothing here enables accounts, verification,
bookings or a Supabase connection. A separate Amanah project requires explicit
approval; do not reuse another product's database or credentials.

## Scope and rollout

1. Agree on data region, controller responsibilities, retention periods, legal
   notices, moderation ownership and incident response before collecting real data.
2. After approval, create separate development/staging and production environments
   dedicated to Amanah. Use synthetic data in non-production environments.
3. Begin with invite-only customers and service providers using confirmed email
   authentication. Use Supabase email magic links with PKCE, an exact HTTPS callback
   allowlist, approved SMTP, delivery monitoring and rate limits. Prevent automatic
   account creation outside invitations (`shouldCreateUser: false`); test the invite
   and callback flows before opening access. Public registration remains disabled
   until separately approved. The current static demo remains usable without Auth.
4. Providers submit minimal professional information for manual moderation. Manual
   approval permits directory publication; it is **not identity verification**.
   An approved provider initially displays **Registered — unverified**. Use
   **Verified** only after a defined check is genuinely completed and reviewed;
   record check scope, reviewer and date. Email confirmation alone is insufficient.
5. Introduce private booking *requests* behind a separate rollout flag only after
   RLS, abuse controls and participant permissions pass review. A request is not a
   confirmed booking, payment or guarantee. No payments, uploads of CNIC/selfies,
   automatic trust scoring or identity-provider integration in the initial pilot.

## Proposed PostgreSQL model and permissions

Enable RLS on every exposed table; begin with no grants/policies, then allow only
the required operations. Use `auth.uid()` ownership checks and `WITH CHECK` for
writes. Test column protections separately: RLS alone does not restrict which
columns an otherwise permitted update changes.

| Relation | Fields / purpose | Access boundary |
| --- | --- | --- |
| `account_profiles` | `user_id` FK to `auth.users`, display name, locale, timestamps | Authenticated owner only; email stays in Auth; no public contact data. |
| `private.account_roles` | User, customer/provider/moderator role assignments | Server-managed; never writable from user metadata or profile updates; a person may hold both customer and provider roles. |
| `private.provider_applications` | Provider, draft content, approval state, submission/reviewer dates | Applicant reads/edits permitted draft fields; moderators decide approval through a restricted server operation. |
| `professional_profiles` | Provider FK, published name/bio, city, experience summary, publication and verification status | Only moderated, approved, non-suspended profiles readable publicly; draft/private fields never copied here. Authorised server operation controls publication and verification. |
| `service_categories` | Stable code, English/Urdu labels, active flag | Public read of active categories; moderator-managed writes. |
| `professional_services` | Provider/category FKs, offered-service description | Published offerings readable only for approved public profiles; provider edits are moderated before publication. |
| `booking_requests` | UUID, customer/provider FKs, category, minimal request text, requested time, status, timestamps | Participants only; no anonymous reads. Customer creates only for self and an approved provider; reject self-bookings. Server validates status transitions and participant identity. |
| `private.verification_checks` | Provider, check type/result/scope, reviewer/date/expiry | Authorised reviewers only; expose only an approved public summary. No raw identity documents initially. |
| `private.moderation_actions` | Actor, subject, action/reason, timestamp | Moderator/server append; users cannot approve themselves or erase decisions. |
| `private.audit_events` | Actor, entity ID, action, time, minimal redacted context | Server append-only; restricted operational access, retention and deletion policy. Do not log email tokens, credentials or sensitive request text. |

Apply UUID keys, FKs, unique provider/category pairs, bounded text lengths, valid
enums and indexes on ownership/status/FK predicates. Deny direct client updates
to roles, approval, verification and audit fields. Booking transitions and
moderation need transactional server operations that validate the acting user,
enforce allowed transitions and append an audit event. Any privileged function
must have narrow grants, a fixed safe `search_path` and explicit authorisation;
unexposed schemas still need restricted grants and checked server access.

## Demonstration separation and security

- Keep fictional fixtures in a separate frontend demo module. Never seed or merge
  them into production profile, rating, work-history or booking tables. Future real
  views must have a distinct data source and no fallback that disguises fixtures
  as real profiles; unavailable backend data gets a clear empty/error state.
- Keep the demo badge on fixture views. Real profiles must not inherit illustrative
  ratings, job counts, availability or scores. Initially omit unearned statistics.
- Only a publishable client key may enter Vite assets. Secret/service-role keys
  remain server-side; never put them in `VITE_*`, source, logs or Pages artifacts.
  Privileged endpoints authenticate and authorise each operation before using them.
- Validate text and relationships in the database/server, render user text safely,
  rate-limit abuse, avoid public customer addresses, and collect precise locations
  only if justified. Define consent, account deletion/export and audit retention.
- Restrict moderator access, require strong operator authentication and review
  permissions. No browser-only feature flag or email domain grants admin rights.
- Phone OTP stays disabled in Auth and UI initially. Later enable it only after
  provider/legal review, consent, SMS cost/abuse limits and tests. Phone possession
  verification must remain distinct from identity and professional verification.

## Migrations, validation and rollback gates

- Version SQL migrations, grants, RLS policies and synthetic test seeds in the app
  repository only when backend implementation is authorised. Verify a clean local
  database reset and staging migration without relying on dashboard-only edits.
- Test anonymous, customer A/B, provider A/B and moderator sessions: cross-user
  reads/writes, self-approval, forged roles, hidden drafts, suspended providers,
  unauthorised status changes, expired sessions, invitation-only access and
  duplicate requests. Test both direct REST and restricted server operations.
- Add email callback/session, sign-out, bilingual/RTL, 320px, accessibility, network
  failure, retry and request-state tests. Review secrets/dependencies and logs.
- Before production, test backup restoration appropriate to the selected plan,
  document an incident owner and obtain explicit launch approval. Deploy additive
  schema changes first; keep the previous frontend compatible. To roll back,
  disable real-data features/invitations server-side and restore the prior frontend;
  preserve legitimate records. Prefer forward corrective migrations; restore a
  backup only after assessing newer user data. Never erase production for a demo.

References: [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security),
[email authentication](https://supabase.com/docs/guides/auth/auth-email-passwordless),
[phone authentication](https://supabase.com/docs/guides/auth/phone-login).
