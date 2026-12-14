> Historical baseline only. The [Phase 02 record](PHASE_02_HOSTED_TESTING.md) supersedes the provisioning, security and approval guidance below.

# Lokal Market Phase 01 readiness

12 December 2026 · Read-only development inventory and local test report

## Verified baseline

The isolated CLI profile matched project `upzkgzhhumieymhxsaeo`, organization `cwxttbzcxviumucuyrjy` and Singapore `ap-southeast-1`. The project was active and healthy. The checkout link and application URL matched. The publishable key returned HTTP 200 from Auth settings. Admin authentication remains off. No credentials are recorded here.

The explicitly targeted PostgreSQL 17.12 queries returned transaction_read_only = on. No hosted mutation, migration, sign-up or fixture run was performed.

| Area | Result |
| --- | --- |
| Application | No public tables, views, functions or triggers. No lokal_private schema. No Supabase migration ledger. |
| Managed tables | auth 27, storage 10, realtime 3, vault 1 |
| Managed functions | auth 4, extensions 55, graphql_public 1, realtime 19, storage 24, vault 5 |
| Non-internal triggers | storage 11, realtime 1, none on auth.users |
| Auth | Zero users, sessions and MFA factors. Only email enabled in public provider settings. Signup enabled, email confirmation required, eight-digit email OTP, one-minute send interval. Site URL points at localhost. |
| RLS | No policies reported. RLS enabled on auth.users, storage.buckets and storage.objects. No application policy exists yet. |
| Storage | Zero buckets and objects. No provider-kyc bucket deployed. |

The read-only config comparison reported no differences for TOTP enrollment/verification, JWT lifetime or refresh rotation. Local settings are enabled TOTP, 3600 seconds and rotation on. This comparison is not proof of successful hosted sign-in or MFA. Confirm callback allowlists, SMTP, password controls, factor enrollment and recovery before production use. Do not push development config to synchronize differences.

## Isolated target and approval boundary

The matching organization inventory showed one project and no Lokal-Market-Testing. The CLI organization result contained ID, slug and name only. One visible project does not establish entitlement. [Supabase billing](https://supabase.com/docs/guides/platform/billing-on-supabase) counts active Free projects across organizations where the account is an owner or administrator.

Proposed target is **Lokal-Market-Testing**, in the same organization, Singapore, Free only. Verify the plan, available quota and zero-cost estimate in the [project dashboard](https://supabase.com/dashboard/new) before creation. Stop if any cost or upgrade is shown. Obtain explicit approval for creation and separate approval for a remote migration. Keep the development checkout link and .env.local unchanged. No original-project write is authorized.

## Foundation review

The only candidate migration is [20261211000100](../supabase/migrations/20261211000100_phase_01_foundation.sql). Never combine it with docs/supabase-foundation.sql. That is a historical alternative with conflicting tables, grants and deletion behavior. The following findings separate verified SQL behavior from unresolved release work.

| Priority | Evidence and required action |
| --- | --- |
| Before deployment | The signup trigger inserts profiles and customers for every new Auth identity, ignores user-supplied role metadata and grants no staff role. It does not backfill users. Recheck the user count immediately before deployment and stop on drift. Staff also receive customer rows, so define reporting exclusions. |
| Before deployment | The migration inserts a bucket directly into storage.buckets. [Supabase Storage guidance](https://supabase.com/docs/guides/storage/schema/design) recommends the Storage API for metadata changes. Reconcile provisioning through an approved private Storage API step before rollout, keep restrictive bucket and object policies, and verify ownership and grants on the isolated target. The current migration was reviewed unchanged. Keep the SQL test that directly inserts storage and auth fixtures local only. |
| Before enabling Auth | The seven tables have RLS. Active profiles, current assignments, role permissions and AAL2 gate staff access. Security-definer functions pin search_path and revoke default execution. Check real hosted ACLs, grants and function ownership. Confirm no privileged key enters a browser. |
| Staff lifecycle | Super Admin bootstrap and removal require a trusted operator. The role RPC denies self-changes and Super Admin grants. Account status changes reject assigned admins and closure is terminal through this RPC. Remove roles before suspension and define a separate break-glass process. Staff enrollment and recovery are missing from the UI. |
| Session scope | A suspended owner can still read their own profile and customer row. Editing display_name and admin authorization are blocked. SQL status changes do not revoke Auth sessions or disable login. Decide which self-reads to retain and add server-side session revocation before requiring complete lockout. Recheck active status on every later protected operation. |
| Data protection | Auth deletion cascades to profiles, customers and assignments. Define retention and soft closure before onboarding. Audit triggers record role/permission and account status mutations, not all sign-ins, document reads or display-name edits. Privileged database operators can change audit rows. Define retention, independent export and access event recording. |
| Concurrency | Target rows are locked for role and status changes. Test concurrent revocation, last-admin protection and assignment/status races before broader staff access. Treat zone restrictions as future work. Phase 01 permissions are global. |
| Future drafts | Review-only SQL is outside the migration directory. Provider and provider_services definitions, membership, verification, bookings, financial aggregates and write RPCs are incomplete. The private document gateway always denies live access. Catalog option references stored in JSON require lifecycle checks to avoid orphaned values. Revalidate schedules and capacity in booking transactions. |

## Reproducible local evidence

Run `node tests/phase01-scratch.mjs` with the workspace's local PGlite installation. This creates two independent in-memory databases. Each runs the real foundation and rollback security suite before later drafts. Auth functions, roles, Storage metadata, providers and provider_services use local stand-ins. The first database uses a minimal service stub for old fixtures. The second uses the actual services draft. Passing tests establish behavior in this harness only.

1. Foundation verifies signup provisioning, owner access, blocked metadata escalation, denied anonymous and cross-user access, AAL1 denial, AAL2 permission checks, suspension, assignment/revocation, audit rows and private Storage restrictions under overlapping permissive policies.
2. Catalog, skills, catalog links and geography checks cover duplicates, hierarchy, typed values, protected associations, coverage, grants, RLS and audit.
3. The combined booking draft stack validates pricing, times, versions, eligibility and direct write denial. No draft is approved for hosted application.

## Isolated integration protocol

1. After creation approval, verify the separate project by exact reference, name, organization, Singapore region and health. Check an empty baseline. Obtain separate migration approval. Resolve the Storage provisioning decision and allow only the foundation migration for this stage.
2. Recheck the ledger, seven application tables, RLS flags, grants, functions, triggers, seed roles, permission mappings, zero users and objects and a private provider-kyc bucket. Require email confirmations and TOTP. Do not enable the app auth flag.
3. Populate the four variables in [the shell-only template](cloud-test.env.example) in an isolated secret-injected shell. The approved reference must match the target. Never put privileged keys in app configuration or command history. With explicit permission for synthetic fixtures only, run `node --test tests/foundation-integration.test.mjs`. The runner uses the isolated CLI home and profile. Never run this against the original project.
4. Hosted registration uses [admin-generated signup links](https://supabase.com/docs/reference/javascript/auth-admin-generatelink) and OTP verification with generated example.com identities. It checks unconfirmed login denial, profile creation, session refresh, logout, failed refresh after logout, owner isolation, TOTP, AAL1 denial, controlled test Super Admin assignment, AAL2 access, role changes, suspension, immediate revocation and audit. It tests public and direct KYC denial, server-only signing, invalid token denial and synthetic file retrieval. It deletes only test identities and the synthetic object. Audit rows remain. Check any cleanup error before retrying.
5. Separately test normal client signup, actual confirmation delivery and callback navigation using a controlled test mail sink. Test signed URL expiry, concurrent changes, factor recovery and application cookies before any live enablement. No real customer or production mailbox is in scope.

## Frontend integration sequence

Keep the demo as the default. Add server-side data adapters per screen after each migration is approved. Require verified claims, AAL2 and the appropriate current database permission for each privileged operation. Choose demo or hosted mode explicitly. Do not silently fall back to demo on a hosted authorization or data error. Start with read-only results and compare counts before allowing audited changes.

| Screen | Data and dependencies | Proposed server operations |
| --- | --- | --- |
| ADM-01 Dashboard | Foundation plus providers, verification_requests, bookings and payments as each becomes available | Zone-scoped summary RPC, pending queue and earnings aggregates. Mark unavailable metrics explicitly. |
| ADM-02 Customers | profiles, customers, customer_addresses and location mappings | Paged customers.read query with masked contact projection. Use set_account_status with accounts.manage for eligible records. |
| ADM-03 Providers | providers, freelance subtype, provider_services, service areas, skills, schedules | Filtered directory and availability query. Add authorized visibility RPC and audit. |
| ADM-04 Businesses | Business subtype, business_memberships, branches, verification records | Branch directory, membership checks and transactional approval RPCs. |
| ADM-05 Verification | verification_requests, assignments, provider_documents, document_reviews, remarks | Assigned queue and locked decision RPC checking all current required versions. |
| ADM-06 Documents | ADM-05, private Storage, MFA, scan status, document access audit | Server-only permission check, audit before read, masked response, review and resubmission operations. Keep disabled pending hosted verification. |
| ADM-07 Categories | service_categories, service_subcategories, services and provider aggregates | Read active tree or authorized full catalog. Add transactional order and archive operations with catalog.manage. |
| ADM-08 Skills | skills, service_attribute_definitions, attribute_options, service and provider links, typed values | Scoped list, validated definition publishing and version-safe option edits. |
| ADM-09 Locations | states, cities, service_zones, localities, pincodes, locality_pincodes and coverage links | Hierarchy query and locations.manage RPCs for coverage, archive and mapping changes. |
| ADM-10 Booking rules | services, platform_booking_rules, booking_configurations, booking_slots, service_configuration_versions and live mappings | Versioned booking.manage publication RPC, dependency checks and eligibility projection. No live booking execution. |

Delivery order is foundation and staff onboarding, then customer reads, catalog and geography, service definitions, provider entities and memberships, link tables, verification and private review, booking rules, then complete dashboard aggregates. Load catalog-draft before services-draft. Define providers and provider_services before either link draft. Load locations-draft before location-links-draft and both link drafts before booking-draft. Do not create duplicate placeholder tables in hosted projects.
