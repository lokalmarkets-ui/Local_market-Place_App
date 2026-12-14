# Development progress

### Authenticated preview-data guard follow-up (14 December 2026)

- Changed ADM-05/06, ADM-10 and ADM-11/12/15–32 so authenticated routes show an explicit unavailable state instead of loading demo rows, synthetic KYC documents, or session-only mutations. Anonymous/local preview behavior remains available when authentication is disabled.
- The secure document route no longer checks an incoming request ID against the synthetic fixture list. Private-file signing and production KYC decisions remain disabled pending the private Storage signer, persistent workflow, and audit integration.
- Verification performed after these changes: `npm run typecheck` passed; targeted ESLint on the changed components and route passed; `npm run build` passed. Targeted production-browser regressions for ADM-05, ADM-06, ADM-10 and ADM-11–ADM-32 passed: 4 tests, 0 failures. These exercise preview mode; no authenticated hosted browser session was available, so they do not validate the secure UI against Supabase.
- Current hosted target and credentials are not available for a safe preflight in this session. Prior records mention `sevctykxyfeojtmcqska` and a later replacement `xohrzvjhtqdxfqvdzomx`; no target substitution is made. No pooler connection, hosted history/schema read, dry run or migration was attempted. No hosted write, push, or deployment occurred.
- Remaining production work includes persistent CRUD/RPC integrations for ADM-05/06/10 and ADM-11–ADM-32, domain migrations/security suites, authenticated Supabase verification, consolidated migration approval, and GitHub/Vercel delivery. No client-ready URL is verified.

### ADM-11/12 booking operations candidate (14 December 2026)

- Prepared `docs/migration-candidates/20261214090600_booking_operations.sql`, outside Supabase migration discovery. It adds participant-scoped booking reads, an AAL2 Super Admin cursor directory and history RPC, expected-state guarded confirm/cancel/reschedule actions, slot uniqueness, append-only booking events, audit triggers and immutable financial/service snapshots. It does not execute payments or expose direct writes.
- Extended the disposable PGlite service/booking suite. `node tests/service-booking-pglite.mjs` passed the service and catalog checks plus booking owner isolation, admin role/AAL2 denial, history immutability, guarded transition rules, stale-state rejection, and audit capture.
- This is a backend review candidate only. It has no customer booking-intake or provider assignment RPC, and the authenticated ADM-11/12 UI remains fail-closed until the migration is approved/deployed and server actions are connected. It depends on catalog/geography/service candidates and remains excluded from the active migration directory.

## Super Admin continuation (14 December 2026)

- Located the approved 74-page UI reference in Downloads and copied it to [docs/reference](docs/reference/Lokal_Market_UI_Screens_Patkar_Infotech.pdf). Read-only Supabase CLI inventory still exposes only `ogddcrzqlkolkkmxxzea`; the approved isolated project `sevctykxyfeojtmcqska` is not accessible under the current CLI profile. No remote operation was attempted.
- Added routes for ADM-11, ADM-12, and ADM-15 through ADM-32 under `/admin/workspace/[slug]`, gated with the existing Super Admin route guard. Shared preview workflows support search, tabs, sorting, paging, CSV export, selection, validation, and session-only actions. These are explicitly marked illustrative; no database reads or real financial actions are wired.
- TypeScript, ESLint, and production build passed. The targeted browser regression checked all 20 route headings, search/filter interaction, required form fields, a session-only action, and mobile overflow; passed. The earlier ADM-01–ADM-10 regression and PostgreSQL/security suites remain covered by the previous recheck record.
- The remaining database migrations, production database integration, PDF-by-PDF visual parity review, hosted Phase 09 deployment, GitHub push, and Vercel deployment are incomplete. Do not describe these routes as production-connected or all screens as complete.

### Hosted Phase 09 infrastructure audit (14 December 2026)

### Phase 09 resume verification (14 December 2026)

- No separate isolated CLI profile was found in the workspace or `~/.supabase`. `--profile isolated` returned `ProfileLoadError` (`unsupported config file type ""`). The default profile inventory reconfirmed only organization `fokcudnejdoktrpepaxy` and project `ogddcrzqlkolkkmxxzea` (`CSF_Security`). The signed-in account email was not surfaced. The approved organization and project were not listed. No remote database command was run under the default profile in this resume check.
- The project-local link remains `upzkgzhhumieymhxsaeo`; it was not changed. Hosted connectivity, target health, hosted schema/history and remote dry run remain unverified. No database connection or write was made to the original project or CSF Security.
- Prepared Phase 09 remains the two already-reviewed catalog migrations in dependency order. Re-ran `node tests/phase08-postgres.mjs` against disposable local PostgreSQL 17.12: migration order, catalog/provider security, audit checks and concurrency checks passed. This is local validation, not a hosted CLI dry run.
- Fixed the ADM-01 notification selector by scoping both notification clicks to `getByRole("banner")`; kept the sidebar label `Notifications`. Complete `npm test` passed all 11 suites. `npm.cmd run build`, `npm.cmd run typecheck` and `npm.cmd run lint` passed.
- No migrations were applied. No source changes were discarded. No commit, push or deployment was performed. Hosted migration approval remains pending target access and read-only preflight verification.

### Earlier Phase 09 infrastructure findings

- Active CLI profile: default `supabase`. `supabase orgs list` returns only `csfsecurity250-lab's Org` (`fokcudnejdoktrpepaxy`). `supabase projects list` returns only healthy project `CSF_Security` (`ogddcrzqlkolkkmxxzea`, `ap-northeast-2`) in that organization. The CLI does not expose the signed-in email in these read-only outputs. This differs from the recorded approved test organization `cwxttbzcxviumucuyrjy` and target `sevctykxyfeojtmcqska`; do not substitute the visible project.
- An explicit, read-only `supabase migration list --remote=sevctykxyfeojtmcqska` stopped with `DbConfigIpv6Error` (“IPv6 is not supported on your current network”) before database history was returned. It suggested an IPv4 pooler connection URL. The supplied reference was accepted as a target argument, but project health, authenticated database access, and the hosted migration ledger are not verified.
- Local SHA-256 checksums for all five migration files match the existing phase records: foundation `BB6CDAD59E2D1DB285B85CC87F594ABC9B2C795AF83F0E87092E60345AABEBAE`, provider/business `8E729D90B3108D5A6A45BAE23C85F24E2E903FF3CA34A454F77BCAFE728C8FDF`, verification `387CAA934B69B2403FEA539EAC41883EC5813E9E6E86972E514A2B59D58B219A`, catalog foundation `73DF5C7AD925595E0A7EFB7E8EC17EDAE058926BF4B8D0EFC1C424C629702600`, provider catalog `25A09978519D2CEDA437B36B83F5D12BAB17D52FCED2A40A46EFA677E07FB6F3`. The Phase 09 candidate set remains exactly `20261212080100_catalog_foundation.sql` then `20261212080200_provider_catalog.sql`. Prior deployment reports record only the first three versions in the hosted baseline. The current hosted ledger could not be read, and Supabase's version ledger does not itself store source-file SHA-256 hashes; a hosted content/schema comparison remains pending.
- Phase 09 preflight plan: use a CLI login for an account that can see organization `cwxttbzcxviumucuyrjy` and project `sevctykxyfeojtmcqska`; verify project name, region and health; use the Dashboard's IPv4 pooler URI locally if the direct IPv6 endpoint remains unreachable; read the remote ledger and protected synthetic baseline; compare local candidate checksums to this report; dry-run exactly the two catalog migrations in order in a separate workspace; preserve existing synthetic history; request approval before applying. No remote write or migration deployment occurred.
- The previous audit reconciled 135 changed paths: 130 staged paths, 5 untracked path groups, and 5 staged paths with additional unstaged edits. This resume added the scoped ADM-01 notification-test change; the current Git status now contains 136 changed paths. They group into documentation, frontend/app/auth, five local migration files, tests, and the approved PDF plus extracted text. `git diff --check` and `git diff --cached --check` report no whitespace errors. A high-confidence secret-pattern scan over changed text files found no matches. `.env.local` is not tracked or in the change set. No file was discarded, committed, pushed, or deployed.
- Complete `npm test` run against a temporary production server on port 3017: 11/11 suites passed (ADM-01–ADM-10 plus the ADM-11–ADM-32 workspace regression). An earlier run caught an accessible-label collision between the sidebar notification link and header control; the link was renamed to “Notification Templates”, and the final complete run passed. Production build, TypeScript, and ESLint passed after that fix.
- User action needed before remote preflight: sign in to the Supabase account that has access to `cwxttbzcxviumucuyrjy` / `sevctykxyfeojtmcqska` (`npx supabase logout`, then `npx supabase login`, then verify with `npx supabase orgs list` and `npx supabase projects list`). The active account email is not printed by the CLI inventory; check the Dashboard profile when signing in. Do not place a database password or access token in chat. After the correct organization is visible, retry the read-only migration history check over the IPv4 pooler connection. Do not apply migrations until target and ledger verification succeeds and the user approves.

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

## Hosted Phase 09 infrastructure audit — 14 December 2026

- The default Supabase CLI has no active access token in this session: `supabase projects list --output-format json` returned `AccessTokenRequired`. The repository's isolated Lokal Market profile also requires browser sign-in. No authenticated account or organization could be identified. No Supabase database or project was modified.
- The approved reference in the request and historical records is `sevctykxyfeojtmcqska`; historical records identify organization `cwxttbzcxviumucuyrjy` and Singapore `ap-southeast-1`. These are documented values, not newly verified hosted metadata. Current project visibility, organization membership, project health, hosted migration history and hosted checksums remain blocked on CLI sign-in/access. The user-reported CLI-visible project `ogddcrzqlkolkkmxxzea` is not an approved target and was not queried or modified.
- Local migration checksums: foundation `BB6CDAD59E2D1DB285B85CC87F594ABC9B2C795AF83F0E87092E60345AABEBAE`; provider/business `8E729D90B3108D5A6A45BAE23C85F24E2E903FF3CA34A454F77BCAFE728C8FDF`; verification `387CAA934B69B2403FEA539EAC41883EC5813E9E6E86972E514A2B59D58B219A`; catalog foundation `73DF5C7AD925595E0A7EFB7E8EC17EDAE058926BF4B8D0EFC1C424C629702600`; provider catalog `25A09978519D2CEDA437B36B83F5D12BAB17D52FCED2A40A46EFA677E07FB6F3`. The first three match historical deployment records; the last two match the Phase 08 local-only record. Hosted checksum comparison is pending.
- Hosted migration plan after access is restored: verify the exact reference, organization, Singapore region, healthy status and ledger; require the existing three versions and retain Phase 07 synthetic evidence; compare local and hosted checksums; use an isolated temporary migration workspace and explicit target `sevctykxyfeojtmcqska`; dry-run only `20261212080100_catalog_foundation.sql` then `20261212080200_provider_catalog.sql`, with no seed, roles or Vault changes. Stop if the target or ledger differs. Apply only after separate user approval. No dry run or hosted command was attempted in this audit.
- Change review inventory: 135 `git status --short` entries at audit start, with staged and unstaged overlap; 130 staged paths, five unstaged paths and eight untracked paths. `git diff --check` and `git diff --cached --check` passed. A targeted credential-pattern scan found no matching credential patterns in changed files. `.env.local` exists, is ignored by Git, was not read or printed; `.env.example` is tracked. No staged changes were discarded or rewritten.
- Existing frontend work remains preview/demo functionality: ADM-01 through ADM-10 are local demos; ADM-11 through ADM-32 are protected illustrative preview routes. Hosted integration, PDF parity review, remaining schema work, Vercel deployment and GitHub push remain unfinished.
- Verification: `npm test` passed 10 of 11 suites. ADM-01 failed because `getByLabel('Notifications', { exact: true })` matched both the new Notifications sidebar link and the header control. The initial attempt without a server failed to connect; the rerun used the local server and isolated the one assertion ambiguity. `node --test tests/auth-smoke.test.mjs`, `node tests/phase01-scratch.mjs`, `node tests/phase08-postgres.mjs`, `npm run typecheck`, `npm run lint` and `npm run build` all passed. Hosted tests were not run because they require authenticated access and hosted fixtures.
- Infrastructure blocker remains: sign in to the separate CLI profile with an account that can access the approved testing project and organization, then repeat read-only identity and ledger verification. The development progress should not mark hosted Phase 09 complete until the hosted preflight succeeds and the approved migration gate is separately granted.

### Hosted Phase 09 continuation — 14 December 2026

- The user reported completing Supabase login. This execution environment still has no token in the documented isolated profile (`C:\Users\WIN\.supabase-lokal-market`) and no `SUPABASE_ACCESS_TOKEN` variable. `projects list` and `orgs list` with `--profile docs/lokal-market.json` returned `AccessTokenRequired`. Only profile metadata was inspected; no credential contents were read or printed. Do not use the default profile as a fallback.
- Hosted steps 1–6 are blocked pending successful login in that exact isolated profile: approved project membership, health, DB connectivity, ledger, three hosted baseline checksum comparisons, schema comparison and the two-migration dry run have not been verified or attempted. No remote project was queried or changed. The original development and CSF Security projects were not accessed. No migration was applied.
- Fixed the two ADM-01 notification selectors in `tests/dashboard.test.mjs` to target the header `summary[aria-label="Notifications"]`, avoiding collision with the sidebar route.
- Verification after the fix: `npm test` passed all 11 browser suites (0 failures); `npm run typecheck`, `npm run lint` and `npm run build` passed. No commit, push or deployment was made.
- Next step: complete CLI login using `SUPABASE_HOME` set to `.supabase-lokal-market` and `--profile docs/lokal-market.json` in the same PowerShell environment, then rerun the read-only project, health, ledger and schema checks and the explicit-target dry run. Stop for separate approval before applying either migration.

### Hosted Phase 09 resume — 14 December 2026

- Preserved the existing staged, unstaged and untracked work. The remaining migration dependency plan is present at [docs/REMAINING_MIGRATION_PLAN.md](docs/REMAINING_MIGRATION_PLAN.md); it identifies existing drafts as review material rather than deployable migrations and records the dependency order and validation gates.
- The isolated Supabase CLI profile directory exists, but the `supabase` executable is not available in this PowerShell session (`supabase: The term 'supabase' is not recognized`). The isolated profile's file contents were not read. The approved organization and project, database connectivity, hosted ledger/schema and target-scoped dry run therefore remain unverified. No CLI fallback, other-project inventory, hosted query or write was attempted.
- The two catalog migration files remain unchanged. No hosted migration was deployed. The requested approval for Phase 09 deployment is conditional on successful target validation, which could not be completed in this session.
- The documented local validations from the preceding run remain the latest results: all 11 browser suites, TypeScript, ESLint, production build and disposable PostgreSQL Phase 08 security suite passed. They were not repeated because source and test inputs were unchanged. Hosted security validation has not run.
- No Git commit, push or Vercel deployment was made. ADM-11 through ADM-32 remain preview routes, and all 30 Admin routes are not yet database-connected. Super Admin auth/MFA behavior is implemented behind its configuration gate but hosted sign-in, MFA enrollment and persistence remain unverified. Do not describe the panel as production complete or share a client-ready verified URL.
- Required infrastructure action: make the Supabase CLI available in this execution environment and authenticate its isolated Lokal Market profile for the approved organization/project. Do not provide access tokens, database passwords or other credentials in chat. After that, repeat only target-scoped read-only preflight, run the explicit two-file dry run, and proceed with the already-authorized pair only if every target and ledger check matches the approved baseline.

### Hosted Phase 09 CLI and ADM-07 continuation — 14 December 2026

- Verified the project-local executable at `node_modules/.bin/supabase.cmd`; version is `3.6.0`. The first version invocation failed with `PermissionDenied: FileSystem.writeFile` while telemetry attempted to write under `C:\Users\WIN\.supabase`. Disabling CLI telemetry and the update notifier for this PowerShell session allowed `--version` to complete; no global command was used and no repository files were changed for the CLI setup.
- The target-scoped dry run using `--profile lokal-market` failed with `failed to read profile: unsupported config file type ""`. Using `--profile docs/lokal-market.json` resolved `sevctykxyfeojtmcqska` as the target and confirmed it is not the linked project. Database access then failed with `IPv6 is not supported on your current network` and the CLI requested the project's IPv4 pooler URL. Thus project targeting works, but organization membership, database connectivity, hosted migration history and schema are still unverified. No hosted write or migration occurred.
- The process has neither `SUPABASE_ACCESS_TOKEN` nor `SUPABASE_DB_PASSWORD` set. Profile contents and `.env.local` were not printed or exposed. Do not use unscoped project or organization inventory commands; continue only through the approved target and protected local credentials.
- ADM-07 now has an auth-gated integration path: authenticated page rendering reads live category/subcategory rows; each mutation calls the Phase 08 `save_catalog_category` RPC, which enforces database permissions, AAL2, state transitions and transactional ordering. Catalog load errors fail closed without displaying preview data. When auth is disabled, the existing demo remains unchanged. Provider/service association totals remain explicitly pending their later schema.
- Validation for this change: project-local Next.js TypeScript generation and `tsc --noEmit` passed; targeted ESLint passed; production build passed; the ADM-07 browser suite passed at 1440, 390, 768, 1024, 1280 and 1920 px (1 suite, 0 failures). These are local results only; no hosted catalog read or mutation was exercised.
- Remaining migrations are not yet all prepared as SQL. [The dependency plan](REMAINING_MIGRATION_PLAN.md) orders future geography, services, coverage, booking, finance, trust, support and governance work; drafts remain review-only. ADM-08 and ADM-09 through ADM-32 are not database-connected. Super Admin MFA and hosted persistence remain unverified. No commit, push or Vercel deployment was made.
- Follow-up local work: prepared the Phase 10 geography candidate at `docs/migration-candidates/20261214090100_geography_foundation.sql`, outside Supabase CLI migration discovery so the Phase 09 push can include only the approved catalog pair. `node tests/geography-pglite.mjs` passed migration order and staff/AAL2 isolation, hierarchy, duplicate and pincode validation, archived-parent rejection, and audit checks on disposable PGlite. The native `tests/phase08-postgres.mjs` regression could not run in this sandbox: `pg_ctl: could not create restricted token: error code 87`; after one diagnostic rerun, the test process was stopped and its temporary database directory was removed. No hosted work was attempted.

## Approved project replacement — 14 December 2026

- The user approved `xohrzvjhtqdxfqvdzomx` (`https://xohrzvjhtqdxfqvdzomx.supabase.co`) as the new Lokal Market development/testing target, replacing `sevctykxyfeojtmcqska`. The previous testing project and original project `upzkgzhhumieymhxsaeo` remain untouched. No hosted records are claimed to have transferred. The CSF Security project is also excluded.
- The documented isolated Supabase CLI profile and default profile both returned `AccessTokenRequired`. No account, organization, target project metadata, database connectivity, health or region was verified. The explicit `db push --dry-run --skip-vault --remote=xohrzvjhtqdxfqvdzomx` resolved the new reference as not linked, then stopped on the IPv6 network limitation before listing migrations.
- `.env.local` and `supabase/.temp/project-ref` still point to the original project; they were not changed. The environment contains a local URL/key configuration, but no credential values were displayed. Do not relink or configure the new URL/key until CLI identity and target health are verified.
- The five requested migration checksums match historical records. The separate Phase 10 geography candidate at `docs/migration-candidates/20261214090100_geography_foundation.sql` is outside Supabase CLI migration discovery and excluded from the five-file setup. Its current SHA-256 is `73DB381B04DD8061D92EAF542B0555E1132AD76554CD5907C47E3599C12263C0`; its PGlite security test passed after its move.
- Updated the future hosted-test guard reference and cloud-test template to the new approved reference so the retired testing project is rejected by those guards. Historical deployment records remain unchanged.
- Local verification: all 11 browser suites passed; `node --test tests/auth-smoke.test.mjs`, `node tests/phase01-scratch.mjs`, `node tests/phase08-postgres.mjs` (on retry with redirected process output), and `node tests/geography-pglite.mjs` passed. TypeScript and production build passed. ESLint exited 0 with one unused-variable warning in `src/components/skills-management.tsx`. An initial incremental TypeScript attempt reported cached prop errors; a clean no-incremental run and the subsequent project script passed.
- Migration application remains gated on verified target inventory, backup/recovery plan and separate user approval. No commit, push or deployment was performed.

### New target connection probes

- `projects list` and `orgs list` under the isolated profile returned `AccessTokenRequired`; default `projects list` did likewise.
- Read-only `db query --remote=xohrzvjhtqdxfqvdzomx` returned `DbQueryLoginRequiredError`. Read-only `migration list` confirmed the explicit target (not the local link), then stopped at IPv6. The explicit migration dry run likewise resolved the new target but stopped at IPv6 before showing a plan. A verified target pooler URI and database password are unavailable here; no hosted ledger or data inventory was returned.
- The linked project remains `upzkgzhhumieymhxsaeo`; `.env.local` URL host remains that project's host. Both were left unchanged. The inventory and health of `xohrzvjhtqdxfqvdzomx` are unknown.

### Lokal Market continued development — 14 December 2026

- The repository's latest historical note names `xohrzvjhtqdxfqvdzomx` as a replacement test target, while an earlier explicit user instruction names `sevctykxyfeojtmcqska`. The current request did not restate a ref. No new remote command was run while the target is ambiguous. The local operator must run `supabase login` through the project-local CLI with the isolated profile; the API-key access probe to the earlier ref returned `AccessTokenRequiredError` and no key response was displayed.
- Phase 09 remains unexecuted. Session-pooler port 5432, organization membership, project identity, hosted ledger/schema, dry run, and hosted catalog security tests are unverified. No hosted writes occurred.
- ADM-07 live category reads and `save_catalog_category` RPC actions are gated behind verified Super Admin auth. ADM-08 now reads live skill mappings and attribute definitions and uses the existing skill/attribute RPCs. Attribute type/options/scope replacement is blocked in the UI because the existing deployed RPC only supports label, description, order and state; a follow-up migration is needed for full definition replacement.
- ADM-03 now has a server-side `admin_provider_directory` projection candidate and a live route path for provider records and `set_provider_visibility`. The projection migration is at `docs/migration-candidates/20261214090200_provider_admin_directory.sql`; it is not in `supabase/migrations`. If the RPC is unavailable, the route shows a database error and does not show demo rows.
- Local validation after these changes: `npm run typecheck`, targeted ESLint and production build passed. ADM-03, ADM-07 and ADM-08 browser suites each passed (one suite each; zero failures). `node tests/geography-pglite.mjs` and `node tests/provider-directory-pglite.mjs` passed their disposable migration/security checks. The native PostgreSQL 17.12 Phase 08 suite passed with the previously authorized process execution method, including migration order, catalog/provider authorization, audit protection and independent-session locking.
- The geography and provider-directory migrations remain candidates in `docs/migration-candidates`, outside CLI discovery. Further schema and Admin work remains for ADM-01/02/04/05/06/09/10 and ADM-11 through ADM-32. No commit, push or Vercel deployment was made.

### Supabase CLI and Admin batch continuation — 14 December 2026

- The project-local CLI is `node_modules/.bin/supabase.cmd`, version `3.6.0`; telemetry was disabled in the invocation environment. A target-scoped `projects api-keys --remote=sevctykxyfeojtmcqska --profile docs/lokal-market.json` check failed before returning data with `AccessTokenRequiredError: Access token not provided`. No API key response was displayed. The CLI message instructs the local account holder to run `supabase login` with the same profile. No token or database password was present in process environment.
- Current target selection is unresolved: the latest historical record in this file names `xohrzvjhtqdxfqvdzomx`, while an earlier explicit approval named `sevctykxyfeojtmcqska`; the current user request refers to the approved project without restating its ref. I requested clarification and will not connect to either project until it is answered. CSF Security and the original database were not accessed.
- Prepared [the provider directory projection](docs/migration-candidates/20261214090200_provider_admin_directory.sql) for ADM-03 and kept it outside CLI migration discovery. The auth-gated ADM-03 route queries this narrow projection and uses the existing `set_provider_visibility` RPC. ADM-07 and ADM-08 have live-auth read and mutation paths using their Phase 08 catalog RPCs. Existing attribute type/options/scope replacement remains gated pending a follow-up migration.
- Disposable PGlite tests passed for the geography and provider-directory candidates. Native PostgreSQL 17.12 Phase 08 security/concurrency regression passed with authorized process execution. After ADM-03/07/08 changes, `npm run typecheck`, targeted ESLint and `npm run build` passed; the ADM-03, ADM-07 and ADM-08 browser suites each passed with zero failures. No full 11-suite browser rerun was needed for these scoped changes.
- Still pending: correct target/profile authentication, pooler credentials supplied through a protected local environment, target identity/org/history/schema, Phase 09 dry run and deployment, hosted security tests, remaining Batch 1 modules and all Batch 2/3 schemas/routes. No commit, push or Vercel deployment was made.

### ADM-04 business integration preparation — 14 December 2026

- Added `docs/migration-candidates/20261214090300_business_admin_directory.sql`, outside Supabase CLI migration discovery. It adds an AAL2/`businesses.manage`-guarded business directory projection with persisted staff/branch aggregates and a constrained operating-status RPC. Existing audit triggers capture the mutation. No GST data, branch approval record, or owner private identifier is inferred or exposed.
- Added the secured server page/action path for ADM-04. It fails closed when the candidate RPC is unavailable and only renders demo content when auth is explicitly disabled. The approved design's unsupported GST and branch-approval actions are not represented as real capabilities.
- Added `tests/business-directory-pglite.mjs`; it passed AAL2 and role denial checks, projection aggregates, invalid-state rejection, authorized mutation and audit capture. `npm run typecheck`, targeted ESLint and `npm run build` passed. `tests/businesses.test.mjs` passed (1 test, 0 failures) against the local production server. Secured hosted browser validation remains blocked on authenticated project access.
- Updated `docs/SCREEN_INVENTORY.md` and `docs/REMAINING_MIGRATION_PLAN.md` to distinguish prepared local paths from deployed functionality. Candidate migrations for ADM-03 and ADM-04 remain outside the CLI migration directory.
- Hosted target/profile authentication and the approved target ref are still unresolved in current session history (`sevctykxyfeojtmcqska` versus later documented replacement `xohrzvjhtqdxfqvdzomx`). No hosted query, migration, push, or Vercel deployment was made. A local commit `3fe947e` was created, but captured the existing 133-file staged set in addition to ADM-04; it has not been pushed. Remaining Admin modules are unfinished.

### ADM-02 customer integration preparation — 14 December 2026

- Added an authenticated customer directory using the Phase 01 `customers`/`profiles` RLS policies and the existing `set_account_status` RPC. Status edits remain protected by `accounts.manage`, AAL2, administrator self-protection, terminal closed-account rules, and the profile audit trigger. Live rows fail closed on query errors.
- The secured view reports identity and account creation/status only. The current schema has no customer mobile, locality, booking, or spend records; those are not fabricated. The server fetch is bounded to the latest 100 accounts.
- Added `tests/customers-security-pglite.mjs`; disposable checks passed customer owner isolation, AAL2 admin read, status transitions, closed-account reactivation denial, self-protection, and audit capture. TypeScript, repository ESLint, production build, and `tests/customers.test.mjs` (1 test, 0 failures) passed.
- ADM-02 hosted/authenticated browser integration remains unverified because the testing-project target and pooler credentials are not confirmed. No hosted database access, migration, push, or deployment occurred.

### ADM-01 overview integration preparation — 14 December 2026

- Prepared `docs/migration-candidates/20261214090400_admin_overview_metrics.sql`, kept outside Supabase migration discovery. Its `SECURITY DEFINER` aggregate RPC checks `roles.manage` (which itself requires AAL2 and active Super Admin assignment) and returns only customer/provider/verification counts plus generation time.
- Added a secured live dashboard path that fails closed on RPC errors and omits synthetic approvals, revenue, bookings and subscriptions, which have no operational tables yet. The existing local preview remains available only with auth disabled.
- Added `tests/overview-pglite.mjs`; disposable tests passed AAL2 Super Admin authorization, role denial and aggregate counts across customer, provider and verification rows. TypeScript, targeted ESLint and production build passed after this change. `tests/dashboard.test.mjs` passed (1 test, 0 failures) against the local production server.

### ADM-09 geography integration preparation — 14 December 2026

- Extended the local geography migration candidate with an AAL2/`locations.manage` tree projection and atomic save/archive RPC covering cities, service zones, localities and pincode mappings. Existing parent locks, immutable hierarchy, duplicate/FK constraints, inactive/archive rules, `locations.publish`, RLS and audit triggers remain enforced.
- Connected the secured ADM-09 route to the tree RPC and editor save action. Database errors fail closed. Provider/customer counts display as unavailable because no links exist. Demo mode remains unchanged when auth is disabled.
- Added `tests/geography-admin-pglite.mjs`; it passed role/AAL2 denials, all four hierarchy levels, pincode validation, update, city archive parent guard and audit. The initial candidate test identified missing enum casts and a projection domain/text mismatch; both were corrected before the passing run.
- After the final ADM-09 UI change, both geography PGlite tests passed; TypeScript, targeted ESLint and production build passed; `tests/locations.test.mjs` passed (1 test, 0 failures) at 390, 768, 1024, 1280, 1440 and 1920 px. Authenticated hosted rendering remains unverified.

### ADM-10 service and booking database candidate — 14 December 2026

- Added `docs/migration-candidates/20261214090500_service_booking_configuration.sql` outside active Supabase migration discovery. It defines normalized services, skill and live-area links, booking slots, public active-only service reads, bounded AAL2 admin directory, transactional service save/archive, idempotent per-service locking, append-only configuration snapshots, audit capture, and versioned global booking rules.
- Service creation/edit always verifies active catalog parents and skills. Location assignments lock the mapping and its hierarchy rows and reject inactive/archived coverage. Active services require live coverage and valid booking slots; no external payment transaction or real payout is implemented.
- Added `tests/service-booking-pglite.mjs`; it passed permission/AAL2 denial, active-only public visibility, inactive skill/category/location rejection, duplicate prevention, booking schedule constraints, archived-service irreversibility, immutable history, rule validation, and audit checks. UI wiring, TypeScript/build for this candidate, and hosted migration remain pending.

## Supabase connection and full verification continuation — 14 December 2026

- The user supplied the approved reference, URL and publishable key. Created Git-ignored `.env.testing.local` with those public connection values and exact project guard values. Its `SUPABASE_DATABASE_URL` and privileged `LOKAL_TEST_SUPABASE_SECRET_KEY` remain blank. `.env.local` and `supabase/.temp/project-ref` were not changed and still point to the original project.
- A read-only `GET /auth/v1/settings` to the approved URL using the supplied publishable key returned HTTP 200. This verifies API endpoint reachability and the URL/key pairing only; no PostgreSQL access is implied.
- CLI `projects list` and `orgs list` under the isolated profile still return `AccessTokenRequired`. The exact authenticated account/organization and target project health/region therefore remain unverified. Manual action: run the isolated CLI login command and save the approved project's Session Pooler URI locally in `.env.testing.local`; no credentials should be sent in chat.
- No session pooler URI is available, so PostgreSQL connectivity, database/user/table/function/trigger/policy/storage/business inventory, hosted migration ledger/checksums and a complete migration dry run remain blocked. No hosted project was modified. If inventory finds application/business data, stop and ask before migrations.
- Phase 08 and hosted-test guards use the new approved reference. Local checks: 11/11 browser suites passed; Auth smoke passed against the new URL environment; Phase 01 scratch SQL, Phase 08 PostgreSQL 17.12 (24 policies, 39 functions, 32 triggers, 18 permissions), customers PGlite, geography PGlite, provider-directory PGlite and business-directory PGlite all passed. TypeScript and production build passed. ESLint passed without warnings. The port 3000 listener was left untouched; browser tests used the project's temporary server on port 3016.
- The five local migration checksums match historical records. The five-migration chain, dependencies, RLS and permissions passed disposable database tests. Backup/recovery guidance is documented, but no backup was taken because hosted data inventory is unavailable. No migration was applied; no commit, push or deployment was made.
