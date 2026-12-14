# Remaining database migration plan

## Current approved development and testing project — 14 December 2026

The user has replaced the former testing target `sevctykxyfeojtmcqska` with the approved development/testing reference `xohrzvjhtqdxfqvdzomx` (`https://xohrzvjhtqdxfqvdzomx.supabase.co`). The previous target must remain untouched; its hosted records, including the Phase 07 audit evidence, have not been transferred. The original project `upzkgzhhumieymhxsaeo` and CSF Security project `ogddcrzqlkolkkmxxzea` remain excluded.

The CLI could not authenticate either its documented isolated profile or the default profile in this execution. Therefore the approved project's organization, health, region, connectivity, database contents, migration ledger and checksums have not been verified. The existing project link and `.env.local` were left unchanged; `.env.local` still points to the original project. Do not link or connect implicitly. Verify the approved reference and inventory first. If existing application/business data is found, stop and request approval before any migration.

Before any migration, inspect available managed backups. Supabase recommends regular CLI logical exports for Free projects, and database backups do not include Storage object bytes ([backup documentation](https://supabase.com/docs/guides/platform/backups)). Record bucket/object inventory and separately preserve required Storage objects. Keep exports outside Git, verify checksums, and test restoration into a disposable database or separate project. Never restore over either protected prior project. The Phase 09 target plan includes exactly the three foundation migrations and two catalog migrations listed below; later geography and provider-directory candidates are out of scope.


This manifest records dependency order only. Review drafts under `docs/*-draft.sql` are not deployable migrations. Hosted history/schema and a target-specific CLI dry run remain unknown because the target database is not reachable through the current IPv6-only CLI endpoint. Do not link the repository to another project or apply any of these changes until the isolated target passes preflight and the user approves the consolidated batch.

## Existing baseline

The prior deployment records say the isolated project contains the identity foundation, provider/business, and verification versions:

1. `20261211000100_phase_01_foundation.sql`
2. `20261212050100_provider_business.sql`
3. `20261212050200_verification.sql`

Local-only Phase 09 catalog candidates are reviewed and validated on disposable PostgreSQL:

4. `20261212080100_catalog_foundation.sql`
5. `20261212080200_provider_catalog.sql`

The current hosted ledger has not been read in this session. Confirm versions 1–3 and preserve all existing testing fixtures/history before proposing versions 4–5. Local source SHA-256 values are recorded in [Phase 08](PHASE_08_CATALOG_FOUNDATION.md); a remote schema/source comparison remains pending.

## Remaining dependency order

| Order | Domain | Existing review material | Depends on | Readiness |
| --- | --- | --- | --- | --- |
| 6 | Geography | [20261214090100_geography_foundation.sql](migration-candidates/20261214090100_geography_foundation.sql) | Foundation and Phase 09 catalog baseline | Local candidate adds staff/AAL2 hierarchy read and transactional save/archive RPCs; disposable tests cover role boundaries, validation, hierarchy, archival and audit. Hosted deployment and schema comparison pending |
| 6b | Provider admin directory | [20261214090200_provider_admin_directory.sql](migration-candidates/20261214090200_provider_admin_directory.sql) | Provider/business foundation | Narrow AAL2 definer projection for ADM-03; PGlite permission, data-boundary, search and cursor checks passed. Keep outside CLI migration discovery pending consolidated approval |
| 6c | Business admin directory | [20261214090300_business_admin_directory.sql](migration-candidates/20261214090300_business_admin_directory.sql) | Provider/business foundation | AAL2 business projection with aggregate branch/staff counts and guarded operating-state mutation; PGlite permission, aggregation, audit and state-validation checks passed. Keep outside CLI migration discovery pending consolidated approval |
| 6d | Admin overview aggregates | [20261214090400_admin_overview_metrics.sql](migration-candidates/20261214090400_admin_overview_metrics.sql) | Identity, provider/business, verification | AAL2 Super Admin only aggregate of customers, providers and verification states for ADM-01; excludes unavailable booking and financial metrics. PGlite authorization and count checks passed |
| 7 | Services and booking configuration | [20261214090500_service_booking_configuration.sql](migration-candidates/20261214090500_service_booking_configuration.sql) | Catalog and geography foundations | AAL2 service directory/save RPCs, active category/skill/live-area guards, booking validation, append-only versions, public active-only visibility and versioned global rules. PGlite checks pass; UI and hosted integration pending |
| 8 | Provider service and coverage | `provider-services-draft.sql`, `location-links-draft.sql` | Provider/business; services; geography | Review SQL only; composite scope constraints and owner isolation need validation |
| 9 | Booking operations and history | [20261214090600_booking_operations.sql](migration-candidates/20261214090600_booking_operations.sql) | Service configuration; geography; providers; customers | ADM-11/12 candidate provides participant-scoped reads, AAL2 admin cursor/history RPCs, optimistic state transitions, slot uniqueness, append-only event history and audit triggers. PGlite security checks pass. New booking intake, provider assignment, hosted migration and UI RPC integration remain pending |
| 10 | Payments, refunds and chargebacks | No deployable draft | Bookings; idempotent payment event ledger | Schema, gateway boundary, RLS and local security tests required; no real transaction execution |
| 11 | Commissions, subscriptions and payouts | No deployable draft | Bookings; captured payment ledger; provider/business | Schema, append-only accounting and settlement idempotency tests required |
| 12 | Promotions and entitlements | No deployable draft | Catalog/services; subscription plans | Schema and publication authorization required |
| 13 | Reviews and moderation | No deployable draft | Completed booking | One-review constraints, moderation audit and visibility policies required |
| 14 | Support conversations and notifications | No deployable draft | Customer/provider identities; optional booking | Participant isolation, delivery attempts and provider integration boundaries required |
| 15 | Disputes and risk | No deployable draft | Bookings; payments; support | Restricted access, evidence retention and audited transitions required |
| 16 | CMS and platform settings | No deployable draft | Admin roles/permissions | Versioned publication, secret references and public/private settings separation required |
| 17 | Analytics, reports and exports | No deployable draft | Read models from approved operational tables | Least-privilege aggregates, export audit and bounded pagination required |
| 18 | Roles, audit and compliance extensions | Foundation exists; no remaining-domain migration | All domains | Add explicit permissions, append-only audit coverage and retention rules after permission review |

## Validation gates for the consolidated batch

1. Confirm the exact testing project ref, organization, region, health, IPv4 database path and hosted migration ledger. Never use the linked development ref or the CLI-visible CSF Security project.
2. Reconcile every local version with the hosted ledger and compare the hosted catalog/schema to the reviewed migration source. Preserve test identities, audit history, bucket/object state and all synthetic verification records.
3. Promote each review draft into one immutable timestamped migration only after its dependencies and RLS/security tests pass on disposable PostgreSQL. Never edit deployed migration files.
4. Run the local migration/security suite and a target-scoped CLI dry run from an isolated temporary workspace containing exactly the five approved migration files. All later migration candidates must be absent from that workspace. Stop if the ledger, baseline, or diff differs from the manifest.
5. Present one consolidated approval request for the complete validated testing-project migration batch. Obtain separate approval before any original-project deployment.

A separate geography candidate, `docs/migration-candidates/20261214090100_geography_foundation.sql`, follows the five deployable migrations but is stored outside `supabase/migrations` and CLI migration discovery. It is Phase 10 review material and is excluded from this five-migration setup. No later-domain migrations are approved, and no hosted migration was applied.

The provider directory candidate is additive to the provider/business foundation and remains outside `supabase/migrations` until consolidated migration approval.

## Historical CLI preflight for previous target — 14 December 2026

- The project-local executable `node_modules/.bin/supabase.cmd` exists and reports `3.6.0`. The initial version command failed while trying to write telemetry under the protected default home. `SUPABASE_TELEMETRY_DISABLED=1` and `SUPABASE_NO_UPDATE_NOTIFIER=1` allowed the local version command to run without changing project files.
- A dry run using `--profile lokal-market` failed with `failed to read profile: unsupported config file type ""`; the installed v3 CLI profile format is incompatible with that profile selector. Using the repository's endpoint profile path (`--profile docs/lokal-market.json`) resolved the explicit target and printed `Target: project sevctykxyfeojtmcqska (not the linked project)`.
- The target-scoped dry-run command was `supabase db push --dry-run --skip-vault --remote=sevctykxyfeojtmcqska --profile docs/lokal-market.json --output-format text`. It stopped with `IPv6 is not supported on your current network` and advised using the project's connection pooler URL over IPv4. This was a dry run; no hosted write occurred.
- Neither `SUPABASE_ACCESS_TOKEN` nor `SUPABASE_DB_PASSWORD` is present in the current process environment. The approved organization's membership and hosted migration ledger are not yet confirmed. Do not enumerate all organizations or projects because that can expose unrelated projects. Continue only with the approved project's pooler endpoint and credentials provided through a protected local environment, never chat.

## Target replacement preflight status — 14 December 2026

- The user-approved replacement project is `xohrzvjhtqdxfqvdzomx`, URL `https://xohrzvjhtqdxfqvdzomx.supabase.co`. This replaces `sevctykxyfeojtmcqska` as the future active Lokal Market development/testing target; previous-project records are historical and have not been transferred.
- The documented isolated profile and default CLI profile return `AccessTokenRequired`. A read-only database query explicitly targeting the new ref returned `DbQueryLoginRequiredError`. A read-only `migration list` explicitly targeting the new ref resolved it as not linked, then failed because direct IPv6 is unavailable and suggested an IPv4 session-pooler URL. No ledger was returned. No project metadata, org, health or database inventory was verified.
- Do not use the existing `.supabase/.temp/pooler-url`: the local link and `.env.local` still identify the original project. Obtain the new target's session-pooler URL through an authenticated Dashboard session, keep credentials in a protected local environment, verify the host/ref, then retry read-only inventory and dry run. No original, previous testing or CSF project was queried or modified.
- The project's database and Storage inventories are unknown, not assumed empty. If application/business records are found, stop and request approval before migrations.
- Local verification completed: 11 browser suites passed; Auth smoke passed; Phase 01 scratch SQL passed; Phase 08 PostgreSQL 17.12 five-migration security/concurrency suite passed using redirected process output; additional geography PGlite test passed. `npm run typecheck` and production build passed. ESLint exited 0 with one warning (`saving` unused in `src/components/skills-management.tsx`). One first TypeScript invocation reported stale incremental-cache diagnostics; direct `tsc --noEmit --incremental false` and the subsequent project typecheck passed.
- No hosted migration was applied, and no commit, push or deployment occurred.

### Explicit-target dry-run result

`supabase db push --dry-run --skip-vault --remote=xohrzvjhtqdxfqvdzomx --profile docs/lokal-market.json --output-format text` resolved only the new approved reference and identified it as not linked. It stopped with `IPv6 is not supported on your current network` and requested that a project session-pooler URL be supplied. It did not list migrations; no migration was applied.

### Latest connection check — 14 December 2026

The approved Auth settings endpoint returned HTTP 200 using the provided publishable key. The isolated CLI still returns `AccessTokenRequired`. PostgreSQL connection, project organization/health/region, schema/data inventory, hosted migration ledger and hosted dry run remain blocked. The project’s ignored `.env.testing.local` is configured with the URL and publishable key; its pooler URL and privileged test key remain empty. `.env.local` and the linked original project were preserved.
