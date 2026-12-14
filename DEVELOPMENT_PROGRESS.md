# Development progress

## Backend Phase 08 (12 December 2026)

Prepared two local catalog migrations with eight RLS tables. Verified the five-file chain and two-session races in disposable PostgreSQL 17.12. The earlier security suites, all ten demo regressions, auth smoke, TypeScript, lint and build passed. See the [Phase 08 report](docs/PHASE_08_CATALOG_FOUNDATION.md) for checksums, dependency boundaries and the test harness retry. No hosted changes. Phase 09 needs separate approval.

## Backend Phase 07 (12 December 2026)

Both hosted security suites and all ten serial browser suites passed. [Results and cleanup](docs/PHASE_07_HOSTED_SECURITY.md) cover concurrency, test scan attestations, authorization and four disabled synthetic identities retained by history. No migration was applied. Inbox delivery is unverified. Phase 08 has not started.

## Backend Phase 06 (12 December 2026)

Applied only 20261212050100 and 20261212050200 to the isolated testing project. All 18 application tables have RLS. All 300 compared catalog entries matched. See the [deployment record](docs/PHASE_06_DEPLOYMENT.md). The original development project and demo are unchanged. Phase 07 hosted tests have not started.

## Backend Phase 05 (12 December 2026)

Prepared provider, business and verification migrations on top of the unchanged foundation. Tested ownership, version history, reviewer authorization, approval gates and draft dependency ordering in disposable PostgreSQL. See [Phase 05 results and deployment boundaries](docs/PHASE_05_PROVIDER_BUSINESS_VERIFICATION.md). No hosted changes or live feature enablement.

## Phase 01 · Step 01

ADM-01 Overview Dashboard is implemented. The local development server is available at http://127.0.0.1:3001. Port 3000 was already occupied.

- Built the responsive Super Admin shell, Ahmedabad zone selector, notifications and profile controls.
- Implemented four summary cards, INR revenue formatting, provider verification statuses and a sample activity table.
- Added queue filtering, demo document review and approvals. Changes reset on refresh.
- Reviewed pages 45–74 of the supplied PDF. The [screen inventory](docs/SCREEN_INVENTORY.md) tracks all 30 admin screens.

## Phase 01 · Step 02

ADM-02 Customer Management is ready for design review. **2 of 30 admin screens are implemented.** Open the [local customer preview](http://127.0.0.1:3001/admin/customers).

- Added the Customers route and linked it to the shared admin sidebar.
- Implemented search, counted filters, zone scoping, six-record pages, and an empty results state using 14 fictional customer records.
- Added a keyboard-accessible, read-only inspection drawer with masked contact details, account status, booking totals, and INR lifetime spend.
- Verified desktop and mobile navigation between Dashboard and Customers.

[Desktop screenshot](docs/screenshots/adm-02-1440.png) · [Mobile screenshot](docs/screenshots/adm-02-390.png)

## Verification

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm run build` | Passed. The overview and customer routes were prerendered. |
| `npm test` | ADM-01 regression and ADM-02 browser tests passed. Both screens were checked at 1920, 1440, 1280, 1024, 768 and 390px without horizontal page overflow. |
| Customer preview HTTP response | 200 |

[Desktop screenshot](docs/screenshots/adm-01-1440.png) · [Mobile screenshot](docs/screenshots/adm-01-390.png)

Node.js 26.15.0, npm 11.21.3, Git 2.56.1 and Supabase CLI 3.6.0 were verified.

## Supabase foundation

The checkout is linked to development project `upzkgzhhumieymhxsaeo` in Singapore. The read-only PostgreSQL 17.12 baseline found zero application tables, Auth users, buckets and policies and no application migration ledger.

Migration [20261211000100](supabase/migrations/20261211000100_phase_01_foundation.sql) implements identity, customer profiles, admin roles and permissions, account status, audit events and a private KYC bucket. The [security test](tests/foundation-security.sql) passed on scratch PostgreSQL with Auth and Storage stand-ins. Full Supabase integration is blocked by the unavailable Docker or Podman runtime, so the hosted migration is pending. See the [backend plan](docs/SUPABASE_BACKEND.md) for the local integration test and rollout checks.

The Phase 01 verification run passed TypeScript, ESLint, the production build, Supabase config validation, and both existing Chromium suites. ADM-01 and ADM-02 passed at all six tested widths.

### Container readiness recheck

- Windows 11 Pro 23H2 x64 (build 22631.6199) is out of servicing. The session is not elevated. Hardware virtualization and SLAT are enabled. The machine has 8 GiB installed, 5.9 GiB visible to Windows, about 1.1 GiB free at inspection, and 93.5 GiB free on C:.
- The WSL launcher is present, but `wsl --status` failed and WSL 2 availability could not be verified. WinGet's alias was present but could not execute. Docker, Podman and a Docker engine endpoint were unavailable. No installation was started.
- Rechecked local Supabase startup. It failed because neither Docker nor Podman was available, so Docker Compose, container execution, and real Auth and Storage integration remain unverified.
- Reran TypeScript, ESLint, the production build, and both Chromium suites with passing results. The migration and SQL security suite passed on two fresh scratch databases with Auth and Storage stand-ins.
- The linked reference is still `upzkgzhhumieymhxsaeo`. The read-only ledger check lists `20261211000100` locally with no hosted entry. Hosted deployment readiness remains pending the full-stack integration run.

## Cloud testing and ADM-03

- Application development runs with Node.js and npm. The integration target is a separate Supabase Cloud project. The authenticated inventory lists only the original development project, `upzkgzhhumieymhxsaeo`. Creating or linking a separate Free project is awaiting approval and quota confirmation.
- The Cloud test runner rejects the original project reference and uses dedicated shell-only test credentials. It is ready for an approved test target. Real Auth, MFA and Storage results and approval to apply Phase 01 to the original project are pending.
- Added the ADM-03 provider availability directory at `/admin/providers` from page 47 of the UI reference. It uses the shared shell and labeled demo records, with type, zone, and availability filters, summary cards, and reversible session-only visibility controls.
- Prepared opt-in Super Admin authentication with password sign-in, TOTP verification, cookie refresh, logout and server-side page protection. The pending migration includes `can_access_super_admin()`, which the scratch SQL suite validated for anonymous, customer, AAL1 and AAL2 admin cases. Demo mode remains the default. Enrollment, real account onboarding, and successful hosted authentication require separate verification and approval.
- TypeScript, ESLint, production build, and the ADM-01, ADM-02, and ADM-03 browser suites passed. ADM-03 was exercised at six viewport widths and verified for navigation, filters, visibility controls, and reset on refresh.
- With Auth enabled, anonymous requests to the dashboard, customers, providers, and MFA pages redirected to login with no-store headers. The login form was available only when Auth was enabled.

## Pending

Phase 01 rollout, Super Admin onboarding, remaining admin screens, analytics and payment integration are pending.

## ADM-04 and isolated Cloud testing

- Implemented `/admin/businesses` from reference page 48 using the existing admin shell. The directory has six labeled demo organizations, searchable names and GSTINs, zone and status filters, staff and branch summaries, two-row pagination, and an inspection drawer. GST status changes and branch approvals are session-only.
- TypeScript, ESLint, and the production build passed. ADM-01 through ADM-04 passed the Chromium regression suites at 390, 768, 1024, 1280, 1440 and 1920 pixels. Auth-enabled smoke checks verified a login form and no-store redirects for anonymous access to all four admin screens and MFA. Successful hosted login and MFA remain unverified.
- [Desktop screenshot](docs/screenshots/adm-04-1440.png) · [Mobile screenshot](docs/screenshots/adm-04-390.png)
- The user approved creating and linking `Lokal-Market-Testing` in Singapore if Free capacity is available. The CLI still lists only `upzkgzhhumieymhxsaeo` and does not expose the organization's plan or quota. A Dashboard Free-plan check and the new project reference are needed before the migration and Cloud integration run. There were no hosted testing writes in this work.
- Extended the Cloud runner to check AAL1 denial, AAL2 Super Admin access, role grant and revocation, suspension and audit events, with fixture-scoped cleanup. Verified the runner's original-reference rejection and authenticated read-only project inventory path. The positive Cloud checks await the separate target.

## Phase 05 - Verification Queue

Implemented ADM-05 at `/admin/verification` after inspecting page 49 of the approved PDF. Five of 30 screens now have demos. The queue includes 18 pending requests and six other examples. Search, status counts, date, provider type, SLA, Ahmedabad zones, sorting and pagination operate on fictional data. Review Docs shows masked metadata and remarks. Confirmed changes reset on refresh. Rejection requires a reason. ADM-06 remains pending.

[Desktop screenshot](docs/screenshots/adm-05-1440.png) | [Mobile screenshot](docs/screenshots/adm-05-390.png)

TypeScript, ESLint, production build and all five Chromium suites passed. ADM-05 passed page and table width checks at 390, 768, 1024, 1280, 1440 and 1920 pixels. The auth-enabled smoke test passed for the login form and anonymous no-store redirects on all five screens and MFA. Run it with node --test tests/auth-smoke.test.mjs against an auth-enabled server on port 3015. Successful hosted login and MFA remain unverified.

Read-only CLI inventory returned only the development project and no Free quota information. The integration runner rejected the original reference as expected. The [isolated configuration template](docs/cloud-test.env.example) contains no credentials. Confirm capacity and obtain fresh explicit approval before creating or linking the test project and before remote migrations. No remote writes occurred.

## Phase 06 - Private Document Review

Inspected page 50 of the approved PDF and implemented `/admin/verification/[requestId]/documents`. Six of 30 screens have demos. Use KYC-4489 for the Kiran Joshi example. ADM-05 links to the matching request and shares in-memory state with ADM-06. Preview, zoom, rotation, resubmission, replacement, rejection reasons, remarks and review history use synthetic content. Final approval on either screen requires two approved documents. Refresh or leaving the verification layout resets changes.

[Desktop screenshot](docs/screenshots/adm-06-1440.png) | [Mobile screenshot](docs/screenshots/adm-06-390.png)

TypeScript, ESLint, production build, ADM-01 through ADM-06 browser tests and anonymous auth smoke checks passed. Verified preview, rotation, zoom, dialog and page width at 390, 768, 1024, 1280, 1440 and 1920 pixels. The document test covers queue navigation, rejection validation, resubmission, approval guards, final approval, unknown requests and absence of storage requests.

The server-only document access contract remains disabled. The [backend plan](docs/SUPABASE_BACKEND.md) describes future permissions, private signing, audit and version relationships. The isolated runner now checks invalid signed tokens. Hosted execution, authenticated MFA success and live document security remain unverified. No remote migration, project changes or container installation. ADM-07 awaits approval.

## Phase 07 - Service Categories Management

Inspected page 51 of the approved PDF. Seven of 30 admin screens now have demos. /admin/categories includes a global two-level catalog with search, counts, icons, card backgrounds, service and provider totals, pagination, sibling order, edit, status changes and archive. Click a name to edit its order or archive it. Click the subcategory summary to manage children. Changes reset on refresh. No delete operation exists.

[Desktop screenshot](docs/screenshots/adm-07-1440.png) | [Mobile screenshot](docs/screenshots/adm-07-390.png)

TypeScript, ESLint, production build, all seven browser suites and anonymous authentication smoke checks passed. ADM-07 tested the table, filters and dialog at 390, 768, 1024, 1280, 1440 and 1920 pixels. Creation, editing, duplicate validation, parent restrictions, reorder, activation, deactivation, archive and reload passed.

The [catalog draft](docs/catalog-draft.sql) and [rollback checks](tests/catalog-security.sql) passed in disposable PGlite after Phase 01 with Auth and Storage stand-ins. No remote migrations or writes. The current CLI inventory showed only an unrelated project. The local development link remains unchanged. Isolated testing and Free capacity remain unconfirmed. ADM-08 awaits approval.

## Phase 08 - Skills and Service Attributes

Inspected approved PDF page 52. Eight of 30 screens have demos. /admin/skills shares the ADM-07 category session, offers five field types, validates assignments and duplicate names, and supports ordering, status changes and archive. No destructive delete or hosted persistence.

[Desktop screenshot](docs/screenshots/adm-08-1440.png) | [Mobile screenshot](docs/screenshots/adm-08-390.png)

TypeScript, ESLint, production build and all eight browser suites passed. Both editors and page width passed at 390, 768, 1024, 1280, 1440 and 1920 pixels. Login form and anonymous redirect checks passed. Catalog, definition and link SQL checks passed on disposable PGlite with Auth, Storage, providers and services stand-ins.

The local reference and application URL match the intended project. Default CLI inventory lacks it. The separate profile requires browser authentication before project, organization and region can be verified. See [account instructions](docs/SUPABASE_BACKEND.md). No default credentials, project links, local environment files, remote databases or KYC policies were changed. ADM-09 awaits approval.

## Phase 09 - Cities, Localities and Pincodes

Inspected approved PDF page 53. Nine of 30 admin screens now have demos. /admin/locations includes a multi-city selector, city, zone, locality and pincode management, search, availability filters, confirmation, archive and pagination. The sample has three cities, four zones, nine localities and nine locality-pincode mappings. Ahmedabad uses the existing dashboard labels. Pincodes and statuses are illustrative. No live coverage is asserted.

[Desktop screenshot](docs/screenshots/adm-09-1440.png) | [Mobile screenshot](docs/screenshots/adm-09-390.png)

TypeScript, ESLint, production build, anonymous auth smoke tests and ADM-09 browser tests passed. The layout and mapping dialog were checked at 390, 768, 1024, 1280, 1440 and 1920 pixels. The workflow exercised dependent selectors, city creation, editing, activation, archive, locality edits, shared pincodes, invalid formats, duplicate mappings, disabled availability and mobile navigation.

[Geography](docs/locations-draft.sql) and [coverage links](docs/location-links-draft.sql) passed [rollback checks](tests/locations-security.sql) in disposable PGlite using synthetic Auth, Storage and provider/service stand-ins. AAL1 and suspended admins were denied. An active AAL2 Super Admin could read locations. Hosted integration remains pending. PowerShell blocked the verification script and the equivalent isolated CLI inventory check required browser sign-in. Project visibility, organization, region and Free testing capacity remain unverified. No hosted changes, credential replacement or container installation. ADM-10 awaits approval.
Combined browser regression run passed all nine suites with zero failures.

## Phase 10 - Service and Booking Configuration

Inspected approved PDF page 54. Ten of 30 admin screens have demos. /admin/booking-configuration includes the reference global fee and cancellation settings plus service pricing, duration, booking modes, notice, expiry, slot starts, availability, skills and rescheduling. Publishing updates the current admin session only. ADM-07 through ADM-10 now share the same location and catalog state.

[Desktop screenshot](docs/screenshots/adm-10-1440.png) | [Mobile screenshot](docs/screenshots/adm-10-390.png)

TypeScript, ESLint, production build and the combined Chromium run passed all ten screen suites. ADM-10 tested page and dialog widths at 390, 768, 1024, 1280, 1440 and 1920 pixels, plus pricing, timing, discard, publishing, activation and upstream skill, zone and category changes. Auth-enabled login form and anonymous redirect checks passed.

The service and booking SQL review drafts passed the disposable PostgreSQL checks for validation, versioning, audit and permissions with synthetic auth claims and provider stand-ins. No remote migrations or writes occurred. The read-only Node verifier avoids PowerShell script policy changes. The isolated profile requires browser authentication before hosted project verification. ADM-11 awaits approval.

## Supabase backend integration - Phase 01 readiness

The isolated account, project, organization, region, link and application settings passed read-only verification. No hosted application tables, migration ledger, signup trigger, Auth users or buckets were present. The Free test project is absent and capacity is unverified. No remote changes were made.

See the [readiness report](docs/PHASE_01_READINESS.md) for the inventory, findings, approval gates, test protocol and ten-screen integration plan. The local scratch suite passed on two disposable PGlite databases. The hosted test runner rejects the original project and now checks target metadata and fixture readiness, tests generated email confirmation and session handling, and retains audit evidence. No hosted security tests have run.

## Backend Phase 02 (12 December 2026)

Created the isolated Singapore Free project and confirmed both hosted schemas were empty before revising the local foundation. Two disposable database runs and three target rejection checks passed. Remote migration, private bucket provisioning and hosted testing remain pending. See the [testing record](docs/PHASE_02_HOSTED_TESTING.md).
## Backend Phase 03 (12 December 2026)

The isolated testing project received only the approved foundation migration. All 103 normalized inventory entries matched the local reference. See the [deployment report](docs/PHASE_03_FOUNDATION.md). Hosted synthetic tests and private bucket provisioning remain pending.

## Backend Phase 04 (12 December 2026)

The [hosted security suite](docs/PHASE_04_SECURITY_TESTING.md) passed after correcting the suspended-profile test filter. Confirmed zero remaining accounts, roles assigned, sessions or objects. The test project retains the private provider-kyc bucket, one migration and 35 audit events. Email delivery and provider ownership remain unverified. Demo mode continues.
