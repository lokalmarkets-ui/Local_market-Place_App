# Phase 08 catalog foundation | 12 December 2026

Prepared and tested locally only. The Phase 07 hosted baseline remains the deployment reference. No connection to either project was made for this phase.

## Order and checksums

Apply only after 20261211000100, 20261212050100 and 20261212050200. Their local SHA-256 values matched the [Phase 02](PHASE_02_HOSTED_TESTING.md) and [Phase 05](PHASE_05_PROVIDER_BUSINESS_VERIFICATION.md) records. The new files are candidates for a separately authorized isolated deployment.

| Migration | SHA-256 |
| --- | --- |
| [20261212080100_catalog_foundation.sql](../supabase/migrations/20261212080100_catalog_foundation.sql) | 73DF5C7AD925595E0A7EFB7E8EC17EDAE058926BF4B8D0EFC1C424C629702600 |
| [20261212080200_provider_catalog.sql](../supabase/migrations/20261212080200_provider_catalog.sql) | 25A09978519D2CEDA437B36B83F5D12BAB17D52FCED2A40A46EFA677E07FB6F3 |

| Inventory | Before | Local result |
| --- | ---: | ---: |
| Application tables with RLS | 18 | 26 |
| Policies including two Storage restrictions | 12 | 24 |
| Functions | 21 | 39 |
| Noninternal triggers | 24 | 32 |
| Permissions | 12 | 18 |

## Data relationships and lifecycle

- service_categories owns service_subcategories through a restrictive FK. Root names and slugs are unique. Sibling names, slugs and positions are unique under their parent. UUIDs identify rows. Names use NFKC, case folding and whitespace normalization. Slugs are lowercase hyphen-separated ASCII tokens, independent of names. The existing ten icon keys and five background labels are allowlisted. Both levels store descriptions, state and timestamps.
- Active and Inactive can switch or transition to Archived. An archived row cannot be edited through its save operation or restored. No delete endpoint exists. A move adjusts sibling positions in one transaction. Parent IDs cannot be changed. Inactive parents hide children without overwriting child state. Child activation requires an active parent. Archive preserves all historical joins.
- skills are canonical tags with globally unique normalized names. Reuse a matching tag through skill_categories instead of creating another tag in each category. A mapping optionally specifies a subcategory. The composite FK enforces scope, and NULLS NOT DISTINCT prevents duplicate category-wide mappings. The same tag can appear in several scopes. Global edits affect all its scopes. Confirm that impact before archiving.
- service_attribute_definitions scopes a field to a category and optionally one child. attribute_options stores stable option UUIDs with unique labels and positions. Text accepts 1–500 normalized characters. Number supports inclusive limits. Yes or No requires a JSON boolean. Dropdown accepts one owned option UUID. Multiple selection requires a nonempty, duplicate-free JSON array of owned option UUIDs. Choice fields require 2–30 labels. The creation RPC validates defaults against the same rules as answers.
- provider_categories binds a provider to one valid scope and a JSON object of answers keyed by definition UUID. An omitted answer resolves to its validated default. Missing required, foreign, explicit null and malformed answers fail. provider_skills joins the assignment to a skill mapping. Only active owners and authorized business managers may create or inspect their scoped assignments. Business listings reuse providers.id. No duplicate organization identity or speculative service table is involved.

### Versioning and eligibility

Edit display metadata in place. Type, requirement, constraints, defaults, scope and options are immutable through the edit RPC. Archive the old definition and issue a new UUID for semantic changes. Preserve the previous definition, option IDs and resolved answers. Before service publication, introduce a controlled revalidation and answer revision workflow for existing assignments. A new required field can make an existing assignment ineligible. Future bookings must persist the definition version, type, displayed labels, option UUIDs, resolved answers and applicable configuration version in an immutable snapshot. Never reconstruct past bookings from current labels.

provider_skill_catalog_eligible checks ownership, active parent and child, active mapped skill and currently required answers. This is only the catalog part of eligibility. Marketplace matching also needs verification, availability, visibility, business status, published service rules and coverage.

The historical catalog-draft and catalog-links-draft remain fixtures for old regressions. Never apply them alongside these migrations. The service and booking drafts still assume category_id and subcategory_id on skills. Adapt future service_skills to reference skill_categories and check the service's actual scope before promotion. Provider-service mappings, service attribute values, geographic coverage, discovery and booking remain deferred.

## Permissions and access

The new permission mappings are Super Admin only. catalog.manage enables staff reads and statistics. categories.manage, subcategories.manage, skills.manage and attributes.manage gate their own mutations. catalog.publish is additionally required to publish or change state. catalog_audit requires both catalog.manage and existing audit.read. Administrative operations reuse the active-account and AAL2 helper. Revoked or suspended staff lose protected access.

No client receives direct write grants. Definer RPCs fix the search path and restrict execution. Catalog writers use one transaction advisory lock across low-volume edits. Provider assignment operations take its shared counterpart. Eight audit triggers append history while excluding free-form answers, descriptions and defaults. catalog_audit returns only event metadata with a bounded cursor.

Use the anonymous marketplace role for public queries. RLS limits service_categories, service_subcategories, skills and skill_categories to eligible active rows. Parent deactivation immediately hides descendants. Public clients cannot query attribute configuration, provider answers or audit data. Staff with administrative read permission have broader visibility, so never use a privileged client for public listings.

## Demo integration contracts

The approved PDF extracts for pages 51 and 52 were inspected. Keep the existing demo session and red-and-white UI unchanged.

| Screen | Read contract | Mutation contract |
| --- | --- | --- |
| ADM-07 /admin/categories | Query service_categories or service_subcategories by parent. Search name and description with bound parameters, filter by state, order by display_order then id. Use catalog_statistics for child and distinct provider totals. Derive state counts from the unpaginated scope. Service totals await real services. | save_catalog_category accepts a nullable ID and parent, name, slug, description, icon, background, position and state. Generate a proposed slug and confirm collisions in the future adapter. Confirm archive and all impacted descendants. |
| ADM-08 /admin/skills | Join tags through skill_categories. Filter by category, child, state and search. Query definitions and ordered options separately. Use display_order and id as stable keys. Never expose provider answer rows to derive admin counts. A future scoped aggregate is needed for per-tag provider totals. | save_catalog_skill and map_catalog_skill create or reuse tags. Keep unbound tags hidden. create_catalog_attribute accepts ordered option objects with UUIDs and labels. edit_catalog_attribute changes descriptive fields, state and order. Confirm archive and definition replacement. |

Use six-item pages for category siblings. Reset cursors when scope or filters change. Keep separate skill and attribute cursors. Render skeletons while loading and distinct empty or no-match states. On 23505 show duplicate name, slug, position or mapping feedback. On 23514 show validation or state feedback. On P0002 reload the stale scope. On 42501 clear protected content and recheck role and MFA. Disable double submit, refresh counts after commit and retain form values on recoverable failures.

## Local verification

20 checks passed by final outcome. No unresolved failures, blocked local checks or skipped in-scope checks.

- [PostgreSQL 17.12 suite](../tests/phase08-postgres.mjs) passed against all five migration files using only local Auth and Storage stand-ins. No placeholder application tables were used in the new deployment graph. Wrong-order installs failed. The suite covered category and tag edits, duplicate names and slugs, child isolation, active-parent rules, archived retention, shared tags, defaults, five field types, choice validation, provider isolation, eligibility, public reads, AAL1, AAL2, limited roles, suspension, revocation and audit protection. Two independent sessions verified lock waits with pg_blocking_pids. Duplicate insertion lost with 23505. Activation behind an archive lost with 23514.
- Three existing disposable PGlite runs passed, including foundation, provider, business, verification and historical catalog, location and booking regressions. Two original-reference rejection checks passed before any connection.
- TypeScript, ESLint, production build and isolated authentication smoke passed. All ten Chrome suites passed on their first sequential run with memory-saving settings. The first PostgreSQL harness startup held a Windows output pipe. The initial cluster was stopped and removed. Retrying with separate process output resolved it.
- Reproduce on Windows with npm.cmd install --prefix .local/pg08 --ignore-scripts --no-audit --no-fund @embedded-postgres/windows-x64@17.12.0-beta.19 pg@8.23.1 then node tests/phase08-postgres.mjs. Run node tests/phase01-scratch.mjs with the existing local PGlite setup. The native runner creates a password-protected temporary loopback cluster and removes it on shutdown.

## Next approval boundary

Before a separately approved Phase 09 deployment, verify isolated target sevctykxyfeojtmcqska, organization cwxttbzcxviumucuyrjy, Singapore, all three ledger entries and the protected baseline. Preserve four suspended and banned identities, their historical references, 179 audit events and the private provider-kyc bucket. Compare baseline evidence separately from new permission audit events. Never require an empty testing project or reset it. Exclude upzkgzhhumieymhxsaeo, legacy drafts, seeds and unrelated changes. Run a dry run scoped to the two reviewed files. No hosted execution took place in Phase 08.

## Workspace recheck — 14 December 2026

Phase 08 was already implemented in this checkout. The three earlier foundation migrations and both Phase 08 migrations are present; none were edited. The report, contracts and migration design above predate this recheck.

| Check | Actual result |
| --- | --- |
| GitHub synchronization | Local `HEAD` and cached `origin/main` both resolve to `ad271daf08cb573665f42210496ea3c36f5773ae`. A live `git ls-remote` could not connect to GitHub, so current remote synchronization is unverified. The working tree already contains staged project changes. |
| Previous Vercel deployment | Unverified. Vercel CLI is unavailable and no deployment record is present in this workspace. |
| Migration inventory | Five local migrations found, including the three foundation migrations and two Phase 08 migrations. No hosted ledger was queried. |
| Disposable PostgreSQL Phase 08 suite | Passed on a temporary PostgreSQL 17.12 loopback cluster after allowing the child process to create its restricted token. All five migrations, catalog/provider security cases, audit protection and two-session locking checks passed. |
| TypeScript | Passed (`npm.cmd run typecheck`). |
| ESLint | Passed (`npm.cmd run lint`). |
| Production build | Passed after removing only the generated `.next` directory and rebuilding sequentially. The NUL-filled diagnostic state was stale/corrupt generated output; Next.js 16.5.1 compiled and generated all current routes successfully. |
| ADM-01 through ADM-10 browser regression | Passed all 10 suites sequentially against the production server on port 3015. ADM-10 had initially timed out because port 3000 was occupied by an unresponsive process; targeting the explicit healthy local server resolved it. |
| Authenticated Supabase project inventory | Returned only `ogddcrzqlkolkkmxxzea`, not the approved target `sevctykxyfeojtmcqska`. The approved target could not be verified; remote deployment was correctly skipped. |
| Earlier local security regressions | `node tests/phase01-scratch.mjs` passed foundation, provider/business/verification, catalog, skills, links, location and booking draft security suites. |
| Hosted writes or migration deployment | None performed. |

Live frontend integration remains disabled. The Vercel deployment and live GitHub synchronization remain unverified.
