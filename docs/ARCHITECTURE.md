# Super Admin architecture

## Catalog data contracts

The [Phase 08 local schema](PHASE_08_CATALOG_FOUNDATION.md) models reusable tags through skill_categories and keeps typed definition versions separate from provider answers. Approved catalog writes use permission-checked RPCs. Provider assignments use existing provider identities, including businesses. Service publication, coverage and booking snapshots remain future dependencies. The demo adapters below still run entirely in memory.

## Provider and verification backend

The [Phase 06 deployment](PHASE_06_DEPLOYMENT.md) installed the two Phase 05 migrations in the isolated testing project. [Phase 07 hosted tests](PHASE_07_HOSTED_SECURITY.md) verified ownership, membership, role checks and concurrent decisions with synthetic fixtures. Trusted scan records and test-only signing do not implement the production document pipeline. Keep live adapters disabled.

The [provider and verification contracts](PHASE_05_PROVIDER_BUSINESS_VERIFICATION.md) share one profile identity and provider key across individual and business listings. A separate request lifecycle controls verification. Provider visibility and availability remain independent. The server must evaluate current permissions and assignment for each document version. The disabled gateway uses documents.read to match the foundation's two-part permission format. No frontend data adapter has switched to hosted data.

| Location | Responsibility |
| --- | --- |
| `src/app/admin/verification`, `src/components/verification-queue.tsx`, `src/data/verification.ts` | ADM-05 protected route, review dialog and fictional verification requests |
| `src/app` | App Router entry point, metadata, loading state and global styles |
| `src/components/admin-layout.tsx` | Responsive AdminLayout, AdminSidebar, AdminHeader, CitySelector and ProfileDropdown |
| `src/components/dashboard.tsx` | ADM-01 composition, zone selection and client-side verification workflow |
| `src/app/admin/customers` | ADM-02 route, metadata and customer-specific styles |
| `src/components/customer-management.tsx` | Customer search, filtering, pagination and native dialog inspection |
| `src/app/admin/providers`, `src/components/provider-management.tsx` | ADM-03 provider availability, zone and type filters, and demo visibility controls |
| `src/app/admin/businesses`, `src/components/business-management.tsx`, `src/data/businesses.ts` | ADM-04 organization directory, GSTIN search, status and branch filtering, inspection, and demo branch approval |
| `src/app/admin/login`, `src/app/admin/mfa`, `src/proxy.ts` | Optional Super Admin sign-in, TOTP verification, and request-scoped session refresh |
| `src/data/customers.ts` | Fictional customer records, masked mobile values and INR spending format |
| `src/components/dashboard-ui.tsx` | StatCard, DataTable, StatusBadge, EmptyState and LoadingState |
| `src/data/dashboard.ts` | Typed demo fixtures, zone aggregates and INR formatting |
| `tests/dashboard.test.mjs`, `tests/customers.test.mjs` | Screen interaction and responsive checks in Chromium |

The root route renders ADM-01. `/admin/customers` renders ADM-02 using the same admin shell, table, status badges and empty state. The desktop sidebar collapses to an icon rail. At 820px and below the sidebar uses a modal drawer. The activity table scrolls within its own region when the available width is below the table's minimum width.

The zone selection narrows the summary and demo activity records. The verification queue totals represent the aggregate demo backlog, and the table is a sample of that backlog. Reviewing a document changes its row to pending approval. Approving a row updates the corresponding zone and overall aggregates for the current session.

Customer filter counts are derived from the fictional records matching the current zone and search. Repeat Bookers includes accounts with at least two bookings. Flagged / Restricted includes Review Hold and Restricted accounts. The table displays six records per page and returns to page one when the criteria change. The detail drawer is read-only and uses a native modal dialog for keyboard focus and Escape handling.

## Verification queue

`/admin/verification` uses the shared AdminLayout, Ahmedabad zone selector, DataTable and EmptyState. The route calls requireSuperAdmin under the existing auth flag. The queue is independent of the dashboard fixtures. Status totals follow the zone, while type and SLA counts also follow status, search and submission date. The six-row pages stack into cards on narrow screens.

The demo snapshot treats open requests waiting at least 24 hours as overdue. Review Docs opens the request summary with a link to ADM-06. The verified count in each row links directly to the same request. A native modal confirms each action. A document request returns an entry to Pending and prevents approval while documents are outstanding.

## Private document review

The verification layout mounts `src/components/verification-session.tsx` for both screens. Its in-memory rows retain queue filters, decisions and remarks during navigation between them. Changing a request status selects its new tab and clears the group filter. Refresh or leaving the verification layout resets the demo. The dashboard demonstration remains independent.

`/admin/verification/[requestId]/documents` calls requireSuperAdmin before resolving the synthetic request ID. Unknown requests show an unavailable state. The demo has no storage client. `src/components/document-review.tsx` renders masked cards and watermarked previews from text and icons. The simulated audit records preview openings, remarks and decisions in memory. Rejected files require a resubmission request and a simulated replacement before approval. Both screens use the same ready check. Two approvals are required and final decisions lock the review.

`src/lib/supabase/document-access.ts` defines the future server-only gateway. Its live entry point always denies access, irrespective of the admin auth flag. There is no connected signer, download route, unmask action or durable audit writer. See the backend plan for release gates.

## Service categories

`/admin/categories` checks requireSuperAdmin under the existing auth flag. The shared sidebar and AdminLayout wrap `src/components/category-management.tsx`. The catalog is global. The header zone affects notification counts only. The reference table switches to stacked rows at 950px. Each level has its own counts, filters, search and six-item pagination.

`src/data/categories.ts` contains synthetic records and sibling ordering. Position in the sibling array determines display order. Normalized names are unique per parent even for archived rows. Root and child IDs stay fixed. Only root rows can open the subcategory editor. Archived roots lock their children. Inactive roots hide children from publication without changing their individual status. Archive preserves all records and associations. Service and provider counts are illustrative totals from child fixtures. Local changes reset when the admin layout remounts.

## Skills and service attributes

`src/app/admin/layout.tsx` mounts the client catalog session shared by ADM-07 and ADM-08. Both pages check requireSuperAdmin separately. Category and definition changes survive client navigation under /admin and reset on refresh or leaving the admin layout. The provider holds synthetic records only.

`/admin/skills` renders the two panels from PDF page 52. Both share search, category and status filters. Counts describe skills. Each panel paginates independently and uses its own global display order. The shared category IDs in `src/data/skills.ts` resolve to current names in ADM-07. Changing the category clears a stale child selection. Archived branches stay inspectable and cannot accept new assignments. Skills and attributes reserve normalized names per category, including after archive. Choice fields require 2–30 distinct labels. Other field types carry no options.

## Cities, localities and pincodes

`/admin/locations` calls requireSuperAdmin and uses the shared layout with a multi-city version of the city and zone selector. Existing screens keep their original selector. `src/data/locations.ts` imports the Ahmedabad name and zone labels from the dashboard. The in-memory hierarchy is city, service zone, locality and pincode mapping. State is a city field in the demo. A pincode row represents one locality assignment, so several rows can share a postal code. Search includes related names and pincodes. Customer and provider counts are synthetic locality totals. Active zone counts exclude localities without an enabled or pilot mapping.

`src/components/locations.tsx` filters parent choices, clears dependent selections and requires confirmation. Existing localities can change zones within their city. A cross-city move is blocked. Archive retains all descendants and prevents further editing. The availability calculation applies archived, inactive, disabled and pilot restrictions along the path. The eligible helper requires an exact locality and pincode with an entirely live path. It is a geographic check only. No bookings, customer addresses, worker records or business branches are modified. Locations now reset on admin layout remount.

## Service and booking configuration

`/admin/booking-configuration` calls requireSuperAdmin and renders the two global settings cards from reference page 54. Commission, convenience fee, GST, cancellation and extra-charge approval values are synthetic examples from the reference. Publish Rules confirms changes to session state. Unpublished edits can be discarded. No payment, notification, tax calculation or booking is executed.

`src/components/catalog-session.tsx` now holds locations, services and published rules alongside ADM-07 categories and ADM-08 definitions. Saved changes survive client navigation within /admin. Refresh or leaving the layout resets them. The UI resolves category, child, skill, service attributes and zone labels from the current shared records. Incompatible upstream changes mark active services Blocked until corrected. A zone is selectable only with a live pincode path. Only enabled paths in that zone are in scope.

`src/data/booking.ts` validates INR amounts, active hierarchy, required skills, booking modes, acceptance and expiry, minimum notice and daily slot starts. Scheduled slots use local 24-hour times, must fit the duration without overlap and finish by midnight. The demo treats expiry as the pending acceptance deadline. Instant-only configurations do not allow rescheduling. No cancellation or rescheduling charges beyond the reference settings are introduced.

## Phase 01 database foundation

Migration [20261211000100](../supabase/migrations/20261211000100_phase_01_foundation.sql) defines `public.profiles` and `public.customers` with shared UUID identities rooted in `auth.users`. An Auth trigger provisions both rows. `lokal_private` holds `admin_roles`, `admin_permissions`, `admin_role_permissions`, `admin_role_assignments` and `audit_events`. The migration enables RLS on all seven tables and grants client access only through the profile and customer policies and two authorized RPCs.

- Owners can read their own rows. Active owners can update only their display name. Authorized admins can read customer rows and profiles with `customers.read`.
- `has_admin_permission` requires an active profile, current database assignment and an AAL2 session. `set_admin_role` serializes changes on the target profile, blocks self-changes and reserves Super Admin assignments for a separate bootstrap. `set_account_status` controls suspension and closure. It protects assigned admins and treats closure as terminal through the RPC.
- Super Admin has the initial permission set. Operations and Support begin with customer read access. Verification and Finance roles are reserved for their later workflows. Freelance Worker and Professional Business will be modeled using provider relationships.
- `create_customer_profile`, `touch_profile` and `audit_foundation_change` are trigger functions. Audits capture role changes and account status transitions in the transaction. Only the profile ID and status are audited for account changes. Privileged functions have a fixed empty search path and explicit execute grants.
- Restrictive policies protect both bucket and object rows for the private `provider-kyc` bucket. The case-linked upload and review workflows belong to the provider phase.

The migration has passed scratch database security checks and awaits Auth and Storage tests on a separate Supabase Cloud project. The linked development project has an empty application migration ledger. See the [backend plan](SUPABASE_BACKEND.md) for validation and rollout.

ADM-01 through ADM-10 use local fixtures. ADM-04 filters the local organization list by zone, GST status, and approved branch count. Its inspection drawer updates the in-memory record used by the directory, and refresh restores the fixture. Enable `LOKAL_ADMIN_AUTH_ENABLED` after approval to require a verified AAL2 session and the current database-backed Super Admin role at the page boundary. Proxy refreshes session cookies and redirects early. The server-rendered pages independently enforce the role using `can_access_super_admin()`. Live data, enrollment and privileged account onboarding are pending.
