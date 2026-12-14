# Lokal Market development backend

## Approved replacement project — pending connection verification

Active approved Lokal Market development/testing reference: `xohrzvjhtqdxfqvdzomx` (`https://xohrzvjhtqdxfqvdzomx.supabase.co`). This replaces `sevctykxyfeojtmcqska` for future work. It does not imply transfer of the previous project's migration history, Auth identities, Storage objects, audit events or other records. Do not modify either previous project or the CSF Security project.

The current execution could not authenticate the isolated or default CLI profile, so this reference, organization, project health, region and database inventory remain unverified. The existing local link and `.env.local` still point to `upzkgzhhumieymhxsaeo`; preserve them until read-only verification of the new target succeeds. Then update only through an explicit target-scoped link and environment edit; never run implicit remote commands. Inspect database backups and Storage separately before proposing migrations. The new target's existing data is unknown and must not be assumed empty.


## Latest testing baseline

[Phase 07 hosted validation](PHASE_07_HOSTED_SECURITY.md) used the existing three migrations exclusively on sevctykxyfeojtmcqska. Preserve 179 audit events and the four suspended, banned synthetic identities linked to immutable history. Empty-project preconditions no longer hold. Storage contains no objects and remains private. Generated links tested confirmation only. Production scanning and email delivery remain pending.

The linked development project is `upzkgzhhumieymhxsaeo` in Singapore on PostgreSQL 17.12. ADM-01 through ADM-10 continue to use fixtures. The [versioned Phase 01 migration](../supabase/migrations/20261211000100_phase_01_foundation.sql) supersedes the [historical review draft](supabase-foundation.sql).

## Existing development account

The local link and application URL match the original reference. The isolated CLI profile successfully verified the project, organization and region. Preserve the default credentials and local link. Use the separate, non-secret [CLI profile](lokal-market.json) from a new PowerShell window in the repository root.

```powershell
$env:SUPABASE_HOME = Join-Path $HOME '.supabase-lokal-market'
.\node_modules\.bin\supabase.cmd login --profile docs/lokal-market.json
node docs/verify-lokal-market.mjs
```

Select the Lokal Market account in the Supabase browser flow. Enter any confirmation code only in your own terminal. The read-only verification script checks reference upzkgzhhumieymhxsaeo, organization cwxttbzcxviumucuyrjy and region ap-southeast-1. If membership is missing, confirm the account with the organization owner. Do not log out of another profile, recreate a project, change .env.local or relink. For subsequent CLI commands use the same profile and CLI home.

The [Node verifier](verify-lokal-market.mjs) performs the same read-only project inventory and exact identity checks as the PowerShell script. It runs the installed CLI under a separate home and explicit profile, rejects an ambient access token, and prints no credentials. It does not change Windows execution policy, project links or databases. The Phase 01 read-only audit confirmed browser authentication is complete.

## Relationships and migration order

| Migration | Relations and invariants |
| --- | --- |
| 01 Identity and security | Migration `20261211000100`. An Auth insert creates one `profiles` row and one `customers` row, with no admin assignment. Admin assignments join profiles to roles and roles to permissions. Phase 01 grants are global. Geography can add zone scope later. Reserves provider-kyc through restrictive policies. Provision it separately via Storage API. |
| 02 Geography and catalog | `cities` → `localities`; `pincodes` and localities join through `locality_pincodes` to support shared postal boundaries. `service_zones` join approved locality/pincode pairs. `service_categories` → `service_subcategories` → `services`. Services join `skills` and typed `service_attribute_definitions`. |
| 03 Providers and KYC | `providers` has one freelance or business subtype. A freelancer links to one profile, and a business links to multiple profiles through `business_memberships`. These are provider relationships, separate from staff entitlements. Providers have many verification cases, case documents and review events. A provider joins many services via `provider_services` and many zones through `provider_service_areas` and locality mappings. Service attribute values reference the applicable definition. Availability combines recurring rules with dated exceptions. Implement the KYC workflow on the Phase 01 bucket. |
| 04 Bookings and history | Each `booking` references a customer and provider service, with immutable price, currency, service and address snapshots. A booking owns many `booking_status_events`. Claim capacity and append transitions transactionally. Use an exclusion constraint for exclusive resources and explicit capacity for multi-worker businesses. |
| 05 Finance and subscriptions | A booking has many payment attempts, each with zero or more refunds. Commission entries retain the applied rule version. Settlement items join eligible entries to a provider settlement and claim each entry once. Plans have immutable price versions. Each subscription references its plan price and one approved billing party, with a separate event timeline. |
| 06 Reviews and communication | A completed booking permits one customer review. Derive rating aggregates from eligible reviews. Conversations link to bookings or support tickets, with explicit participant rows and messages authored by participants. Notifications belong to one recipient, with delivery attempts tracked separately. |
| 07 Support and settings | Support tickets identify a requester and optional booking. Disputes reference a booking and optionally a ticket or payment. Track assignment and status history. Platform settings use validated, versioned values and separate public settings from restricted ones. Store credentials in a secret manager. |

Use UUID primary keys, indexed foreign keys, UTC timestamps and explicit business time zones. Keep money in integer minor units with a currency. Add unique gateway event IDs and idempotency keys. Lock payment rows when issuing refunds and enforce cumulative refunds against captured amounts. Index booking feeds by party and timestamp, queues by zone/status/time, messages by conversation/time and unread notifications by recipient. Retain financial and audit history under the approved retention policy.

## Geography and service coverage (Phase 09 review drafts)

[Geography SQL](locations-draft.sql) implements the planned state, city, service zone, locality, pincode and locality_pincodes relationships. Apply only in a disposable database after the identity foundation for review. Use normalized state and city names, per-city zone and locality names, and text pincodes with six digits and a nonzero first digit. A composite FK enforces the zone's city. The unique locality and pincode pair permits shared postal codes. The locality determines the zone without another assignment table. A city archive disables the hierarchy while retaining the original rows.

Customer addresses and business branches should reference a locality_pincodes ID with restricted deletion and separate private address details. When an assignment already has downstream references, retire it and issue a new ID for a changed mapping. Preserve an address snapshot for confirmed bookings. Worker and business provider coverage reuses providers and provider_services in the [coverage link draft](location-links-draft.sql). The provider_service_areas and service_availability tables independently enable a provider and a service for a specific mapping. Their reverse indexes support discovery.

The private live_mappings view excludes inactive, archived, disabled and pilot paths. coverage_candidates additionally requires both mappings and an existing provider-service relationship. Future booking configuration must independently check provider approval, publishable catalog status, schedule, capacity and pricing, then revalidate inside the booking transaction. These views do not authorize a booking.

The existing AAL2 permission helper checks locations.manage. Only Super Admin receives this proposed permission by default. RLS policies allow scoped staff reads and deny direct client writes. Changes use the foundation audit trigger. Future controlled writes must lock the hierarchy, reject changes to archived records and guard referenced mappings. Do not expose internal views directly to customers.

[Location security checks](../tests/locations-security.sql) ran in disposable PGlite with Auth, Storage, providers, services and provider_services stand-ins. They cover duplicates, invalid postal codes, mismatched city and zone, shared codes, disabled services, pilot exclusion, archive retention, audit records and unprivileged access. Hosted authorization and real provider discovery are pending.

## Catalog foundation (Phase 08, local only)

The [two versioned migrations](PHASE_08_CATALOG_FOUNDATION.md) supersede the historical catalog drafts below. They add eight RLS tables, twelve policies, eighteen functions, eight audit triggers and six permissions. Provider and business catalog assignments now use provider_categories and provider_skills. Skills use skill_categories for multiple scopes. No service or location table is required. Do not deploy historical drafts together with this migration pair.

## Historical category draft (regression fixtures only)

[Catalog SQL](catalog-draft.sql) covers the two existing phase 02 catalog concepts. It is outside the migration directory. It assumes the phase 01 roles, permission helper and audit trigger. The [rollback test](../tests/catalog-security.sql) is for an isolated disposable database with this draft installed.

- Reuse service_categories and service_subcategories. The child FK accepts only a root and restricts deletion. Keep parent immutable in future write operations. Store validated icon keys and card colors on each row. Use normalized unique name indexes at root and per parent, deferred unique display positions, positive order checks and status/order indexes.
- Add services.subcategory_id as a required FK with ON DELETE RESTRICT and an index. Derive the category through the subcategory. Reuse provider_services with a unique provider_id/service_id pair and reverse service_id/provider_id index. Count distinct provider and service IDs through these joins. Avoid redundant mapping tables. Keep skills and typed service attributes keyed to services so renaming or reordering a category changes no skill assignments.
- RLS exposes active rows only under active parents. The proposed catalog.manage permission grants staff read access through the existing active account and AAL2 helper. The draft assigns it to Super Admin. Clients have no direct write grants. Future controlled functions must recheck permission, lock the sibling set, validate normalized names, reject archived parents, shift order transactionally and use archive instead of deletion. Use the existing audit_events trigger for each mutation.
- The local scratch run used Auth and Storage stand-ins. Before deployment, repeat on an explicitly approved isolated project with synthetic fixtures. Verify authenticated customer and AAL1 denial of management operations, AAL2 permission and revocation, concurrent ordering, linked service retention and audit attribution. No remote catalog changes are authorized by this plan.

## Historical skills and attributes draft (regression fixtures only)

The [catalog draft](catalog-draft.sql) extends the phase 02 design with skills, service_attribute_definitions and attribute_options. Category IDs on definitions are the category mappings. Composite foreign keys enforce child membership. Triggers reject archived parents. Normalized names are unique per category. Order is unique per definition table and per option group, with deferred checks for transactional moves. Choice fields require 2 to 30 nonblank unique options. Only authenticated AAL2 staff with catalog.manage may read these draft tables. No direct client writes are granted. Changes reuse audit_events.

The separate [link draft](catalog-links-draft.sql) depends on the future services and providers tables. It defines provider_skills, service_skills, provider_attribute_values and service_attribute_values, with composite keys, reverse indexes and restrictive foreign keys. JSON values must match an active definition. Choice values reference option UUIDs. Link audit records exclude raw values. RLS denies client access pending owner and staff operations.

Future write operations must verify category eligibility, require authorized membership or catalog.manage with MFA, lock the definition during edits, preserve referenced options and validate all mandatory values before publication. Existing values must be migrated or versioned before changing field types. These operations are pending. No hosted SQL has been applied.

[Definition checks](../tests/skills-security.sql) and [link checks](../tests/catalog-links-security.sql) run only on disposable PostgreSQL. For the latter the scratch harness supplies minimal providers and services tables with UUID primary keys. The local run used Auth and Storage stand-ins. Repeat authorization checks against real roles and AAL2 on an approved test target before rollout.

## Service and booking configuration (Phase 10 review drafts)

The [service draft](services-draft.sql) supplies the services table already anticipated by both link drafts. Services reference one subcategory. Derive the parent through that relationship and reuse service_skills, service_attribute_definitions and service_availability. Never create parallel zone mappings. Resolve selected zones to live locality_pincodes IDs in the controlled publisher.

- Store INR amounts in integer paise and percentages in basis points. Append global rule versions for commission, convenience fee, GST, cancellation cutoff, late fee and extra charge approval. The demo numbers do not establish production pricing.
- booking_configurations holds pricing, estimated minutes, booking modes, provider requirement, expiry, advance notice and rescheduling permission. booking_slots holds local start minutes. Instant-only writes omit slots and send null for advance and notice. The [deferred checks](booking-draft.sql) validate each service after the entire edit, reject overlap and invalid dependencies, then record a changed snapshot with its actor. Historical snapshots and global versions are append-only.
- The existing AAL2 permission helper gates staff reads through booking.manage. Client roles have no direct writes. The existing audit trigger records mutations. A future controlled publisher must lock the service and related assignments, validate the actor and dependency versions, authorize all changes and commit atomically. No write RPC or hosted deployment is provided.
- Future booking operations should reference the exact (service_id, version) and global policy version, capture amounts and the agreed schedule, and recheck bookable_service_areas, provider skills, eligibility, service availability and capacity in the booking transaction. The view filters incompatible category, skill and live mapping changes. It does not reserve capacity or enforce provider calendars.

Disposable test order: Phase 01 foundation, catalog-draft, services-draft, catalog-links-draft, locations-draft, location-links-draft, booking-draft and [booking-security.sql](../tests/booking-security.sql). The in-memory PGlite test uses Auth, Storage, providers and provider_services stand-ins. Earlier link tests that insert bare service IDs still use their separate minimal scratch schema. Hosted MFA and real provider integrations remain pending.

## Provider and document verification (deployed to isolated testing only)

The [Phase 06 deployment record](PHASE_06_DEPLOYMENT.md) supersedes local-only status. The isolated testing ledger now contains three versions. Keep the original development project excluded from testing.

The [Phase 05 migration and integration plan](PHASE_05_PROVIDER_BUSINESS_VERIFICATION.md) supersedes the earlier conceptual provider and KYC relationships. The new migration pair requires only the deployed foundation. Keep the provider-services draft out of deployment until the services schema is approved.

Use a shared provider ID for individual profiles and businesses. Ownership comes from providers.owner_id. Staff membership never grants ownership. Derive verification from the latest provider request. Required slots in verification_documents have ordered document_versions, separate clean_versions attestations and immutable document_reviews. Internal remarks and transitions share verification_history.

RLS denies direct access to private records. The server must call authorize_preview under the actor's session, require documents.read, assignment, active status, AAL2 and a current scanned version, then consume the 30-second signed URL internally. Keep the gateway disabled until isolated hosted testing. The existing audit RPC stores access outcomes without changing the operation constraint.

## Access and audit rules

| Data | Proposed access |
| --- | --- |
| Profiles and customers | Active owners see their own records. Limit self-service edits to safe profile fields. Staff reads require an explicit permission and applicable zone scope. Provide masked projections where duties call for partial contact details. |
| Catalog and providers | Anonymous access is limited to active catalog and safe published provider fields. Provider members manage their own listings within their membership permissions. Publishing, ownership changes and verification decisions use controlled operations. |
| KYC | Use a private bucket and server-controlled object names. The upload operation validates case ownership and file size/type. Gate reviewer access on assignment and permission, scan uploads before review, and audit document access. If using signed URLs, issue short-lived links after authorization. Keep object keys and sensitive metadata out of logs. |
| Bookings, reviews and conversations | Access depends on participation or authorized staff scope. Enforce transitions, review eligibility and message authorship in the database. Apply conversation membership to any Realtime subscriptions. |
| Finance and subscriptions | Owners see permitted records. Verified webhooks and restricted finance workflows handle mutations, including reconciliation and settlement. |
| Support, notifications and settings | Scope support to requesters and assigned staff. Recipients update only notification read state. Settings changes require an explicit permission and revision history. |
| Audit | Restricted read access. Append events in the same transaction as privileged writes, recording actor, action, entity and time. Use allowlisted metadata and restrict direct writes. |

Enable RLS with deny-by-default grants on every application table. Add policies per operation with both row and column boundaries. Keep permission tables in a private schema. Harden any security-definer function with a fixed search path, fully qualified references and explicit execute grants. Validate admin identity server-side with verified claims and enforce current database permissions at each privileged operation. Require MFA for privileged actions. Keep session refresh and cache-control handling on authenticated routes when Auth integration is approved.

## Approval and validation

The [Phase 03 deployment record](PHASE_03_FOUNDATION.md) confirms the foundation on the isolated testing project only. [Phase 04 hosted results](PHASE_04_SECURITY_TESTING.md) supersede earlier pending test notes. The isolated project retains a private PNG-only 1 MiB bucket. Direct document access stays denied. Production requires provider ownership, reviewer authorization, safe rendition handling and verified email delivery. No development deployment or live admin authentication is enabled.

References

- [Supabase CLI setup](https://supabase.com/docs/guides/local-development/cli/getting-started)
- [Supabase SSR clients](https://supabase.com/docs/guides/auth/server-side/creating-a-client)

## New testing environment and access status — 14 December 2026

The Git-ignored `.env.testing.local` now contains the approved URL, project reference, and user-supplied publishable key. The `SUPABASE_DATABASE_URL` field is intentionally blank because the Session Pooler URI requires authenticated Dashboard access. `LOKAL_TEST_SUPABASE_SECRET_KEY` is also blank; no privileged key or database password was supplied or stored. `.env.local` and the existing Supabase link remain unchanged.

A read-only `GET /auth/v1/settings` to the approved URL with the publishable key returned HTTP 200. This verifies the URL/key pair can reach the Auth API; it does not verify CLI organization membership or PostgreSQL access. The CLI still reports `AccessTokenRequired` in the isolated profile. In PowerShell at the repository root, use `$env:SUPABASE_HOME = Join-Path $HOME '.supabase-lokal-market'` and `supabase login --profile docs/lokal-market.json`. Obtain the new project's URI in Dashboard → Connect → Session pooler, verify that it names `xohrzvjhtqdxfqvdzomx`, and store it locally in `.env.testing.local` as `SUPABASE_DATABASE_URL`; do not send the URI/password through chat.
