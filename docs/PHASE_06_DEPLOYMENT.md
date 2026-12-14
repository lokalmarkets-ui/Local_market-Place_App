# Provider and verification deployment | 12 December 2026

The isolated CLI profile verified Lokal-Market-Testing, sevctykxyfeojtmcqska, organization cwxttbzcxviumucuyrjy, Singapore (ap-southeast-1), ACTIVE_HEALTHY before and after deployment. The CLI labels this project's main environment production. The exact approved project reference was supplied on every remote command. The development reference upzkgzhhumieymhxsaeo was rejected by both target guards. The local development link and .env.local digest were checked before and after deployment.

## Executed plan

A temporary directory contained only the previously recorded foundation and the two approved files. Their SHA-256 values matched the [foundation record](PHASE_02_HOSTED_TESTING.md) and [Phase 05 review](PHASE_05_PROVIDER_BUSINESS_VERIFICATION.md). The baseline matched all 104 normalized reference entries. The dry run and actual push reported these two files in order, no seed or role files, and Vault updates disabled.

1. [20261212050100_provider_business.sql](../supabase/migrations/20261212050100_provider_business.sql)
2. [20261212050200_verification.sql](../supabase/migrations/20261212050200_verification.sql)

Read-only verification confirmed precisely those entries following 20261211000100_phase_01_foundation. No drafts were deployed. Never reapply these versions.

## Schema comparison

| Catalog check | Before | After |
| --- | ---: | ---: |
| Application tables with RLS | 7 | 18 |
| Columns | 24 | 74 |
| Constraints | 20 | 68 |
| Indexes | 12 | 39 |
| Policies including two Storage restrictions | 7 | 12 |
| Functions | 11 | 21 |
| Noninternal triggers including signup | 8 | 24 |
| Roles | 5 | 5 |
| Permissions | 3 | 12 |
| Role mappings | 5 | 20 |
| Table grants across anon, authenticated and service_role | 2 | 7 |

All 300 normalized hosted entries matched a fresh PGlite database built from the three files. The comparison used column nullability rather than counting local-only NOT NULL catalog rows. It included constraint and index definitions, policy predicates and roles, function definition hashes, definer settings, configuration and execute rights, trigger definitions and enabled state. Authenticated users can update display_name but have no direct status update or private schema usage.

- Public RLS tables are profiles, customers, providers, individual_profiles, businesses, business_memberships and business_branches. Five new scoped reads supplement the five foundation application policies.
- Private RLS tables are admin_roles, admin_permissions, admin_role_permissions, admin_role_assignments, audit_events, verification_requests, verification_documents, document_versions, clean_versions, document_reviews and verification_history. No client policies grant direct private access.
- The two restrictive provider-kyc policies remain. Its only bucket is private, one MiB, image/png, with zero objects. The settings remain test-specific.
- Audit events increased from 35 to 59. Permission inserts totaled 12 and role mapping inserts totaled 20 including foundation seeds. There were no users, sessions, profiles, customers, assignments, providers, businesses, verification requests or document versions after deployment.

## Local regression results

17 checks passed by final outcome. Three disposable PostgreSQL runs passed using tests/phase01-scratch.mjs, including foundation rollback, provider and business isolation, document ownership, verification lifecycle, dependency ordering and the earlier draft suites. TypeScript, ESLint, production build and anonymous authentication smoke all passed. The temporary smoke process used loopback settings. The demo authentication flag remained off.

Chrome ran all ten suites serially against a temporary production preview using lower-memory settings and extended default timeouts. Nine passed initially. ADM-05 exceeded its six-second wait for Verification Queue (18) after reload, then passed alone in 30.8 seconds with unchanged assertions. No failures remained. The cause of that intermittent timeout is unconfirmed. No hosted security scenarios were run.

## Boundary

No hosted synthetic tests, account creation, Storage writes or live feature changes took place. The [Phase 05 contract](PHASE_05_PROVIDER_BUSINESS_VERIFICATION.md) remains the integration plan. Current results establish deployed structure only. Phase 07 requires separate approval and a three-version preflight, fixture retention plan and test-specific cleanup. Never relax the older foundation-only hosted runner to bypass its ledger check.
