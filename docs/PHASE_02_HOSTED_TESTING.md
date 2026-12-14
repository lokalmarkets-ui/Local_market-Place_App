# Isolated hosted testing | 12 December 2026

The Dashboard showed Free billing with no overages and Singapore availability. The isolated account had one organization and one active project before creation. The second project adds $0 under the [Free allowance](https://supabase.com/docs/guides/platform/billing-on-supabase). Both projects reported ACTIVE_HEALTHY. Treat both slots as occupied.

| Purpose | Reference | Local link |
| --- | --- | --- |
| Development | upzkgzhhumieymhxsaeo | Preserved, exclude from testing |
| Lokal-Market-Testing | sevctykxyfeojtmcqska | Unlinked, explicit target only |

Organization `cwxttbzcxviumucuyrjy`, Singapore `ap-southeast-1`. Before editing the foundation, read-only queries on both projects showed no migration ledger, application tables, Auth users or buckets. No hosted migration or fixtures have run.

## Deployment gates

1. Await migration approval for the isolated reference only. Recheck identity, health, empty schema and version history. Stage only [20261211000100](../supabase/migrations/20261211000100_phase_01_foundation.sql), SHA-256 `BB6CDAD59E2D1DB285B85CC87F594ABC9B2C795AF83F0E87092E60345AABEBAE`. Use a separate workspace and migration tracking. Never use the repository's default linked target.
2. Keep all drafts and scratch fixtures local. Catalog precedes service definitions. Real provider identities, business memberships, branches and provider_services must precede dependent skill and coverage links. Geography precedes area assignments. Booking requires service definitions and coverage. Verification cases, document versions, reviewer assignments and permissions must precede live KYC.
3. Obtain separate Storage and synthetic test authorization. Verify email confirmation and TOTP support. Use a fresh process with the [test template](cloud-test.env.example), isolated CLI profile and matching test keys only. Keep secrets out of logs and Git. Set the approval reference only for the authorized run. The [runner](../tests/foundation-integration.test.mjs) requires the recorded migration, empty users and objects and restrictive policies. Enable its provisioning flag only for approved private bucket creation via Storage API.
4. Run `node --test tests/foundation-integration.test.mjs` with that environment. Check generated signup confirmation, automatic customer provisioning, login, refresh, logout, cross-user isolation, MFA and role revocation. The one-time privileged operator must independently verify the intended UUID and verified email and TOTP before bootstrap. Signup grants no staff role. Require current AAL2 and active assignment on every privileged request.
5. Check direct object denial, synthetic server-side preview, invalid signatures, expiry and structured audit outcomes. Verify fixture cleanup and retain audit evidence. Stop on any failure. Keep live authentication and private document delivery disabled.

## Security boundaries

Suspension blocks protected database access even with an earlier JWT. A trusted operator must also ban by user ID through Auth and revoke sessions where supported. The test uses global sign-out with its own fixture session. Never collect customer tokens. Check old access, refresh and login separately. SQL suspension alone does not revoke Auth sessions. Before reinstating, confirm revocation and allow outstanding JWTs to expire.

Signed capabilities may remain usable for their lifetime even after revocation. Keep the 30-second URL on the server, fail closed on authorization or audit failure and avoid caching responses. The synthetic harness substitutes a test binding for future case permissions. Never record document contents, keys, signatures or credentials.

Audit mutation and truncation are blocked by triggers. A database owner can override these protections. Plan independently retained backups or immutable exports for permanent evidence. The two disposable PGlite runs use Auth and Storage stand-ins. They cannot establish hosted Auth, JWT or Storage behavior.
