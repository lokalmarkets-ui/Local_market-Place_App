# Provider, business and verification foundation

Historical preparation record. The [Phase 06 deployment](PHASE_06_DEPLOYMENT.md) supersedes the local-only status below.

## Results on 12 December 2026

17 local checks passed counting each of the ten browser suites, the authentication smoke suite, TypeScript, ESLint, production build and three disposable PostgreSQL runs once. No unresolved local failures. The browser run experienced memory pressure. ADM-04, ADM-06 and ADM-10 failed initially. Six suites including those three were rerun serially with memory-saving Chrome settings and passed. The temporary login smoke server tested anonymous redirects without enabling app authentication.

Run node tests/phase01-scratch.mjs offline. The first database checks the foundation and [Phase 05 tests](../tests/phase05-security.mjs), including rejected out-of-order installation, identity and business isolation, manager access revocation, required documents, replacement, terminal decisions, AAL1, AAL2, suspension, revoked roles and immutable audit records. It also compiles all draft links against real provider and service keys. The other two databases run the existing foundation and draft regression suites. These are single-session checks with simulated Auth and Storage. Concurrency and hosted behavior remain unproven.

One external check remains blocked (inbox delivery). One hosted ownership suite was skipped by scope. The read-only CLI comparison indicated enabled remote confirmation settings but did not report SMTP details. No email was sent.

Local SHA-256 values for deployment review

| Version | Digest |
| --- | --- |
| 20261212050100 | 8E729D90B3108D5A6A45BAE23C85F24E2E903FF3CA34A454F77BCAFE728C8FDF |
| 20261212050200 | 387CAA934B69B2403FEA539EAC41883EC5813E9E6E86972E514A2B59D58B219A |

## Deployment boundary

Local preparation only. The only hosted operation was a read-only configuration comparison on the isolated project. Neither project received writes. The original link, environment, private bucket and disabled application gates remain unchanged. Do not run an implicit linked push. With separate approval, check the isolated profile, exact healthy target sevctykxyfeojtmcqska in cwxttbzcxviumucuyrjy, Singapore, ledger and dry run before applying exactly these two versions.

1. Preserve deployed 20261211000100, including its Auth provisioning, AAL2 permission checks, private Storage restrictions and append-only audit events.
2. [20261212050100_provider_business.sql](../supabase/migrations/20261212050100_provider_business.sql) adds five RLS tables, permission mappings, scoped reads, visibility control and an audit trigger with allowlisted fields.
3. [20261212050200_verification.sql](../supabase/migrations/20261212050200_verification.sql) adds six private RLS tables and controlled functions. It depends on step 2, with no catalog or geography dependency.

## Identity, ownership and services

Profiles remain the only user identity. Each provider references one owner. A partial unique index permits one personal provider per profile and multiple separately owned businesses. The kind is worker, professional or business. A composite key restricts individual experience profiles to the matching personal kind and businesses to the business kind. Business membership is separate from ownership. The membership role cannot grant ownership. Managers can submit and staff can see their business and branches. Members see only their own membership unless authorized as owner or administrator. Revocation is checked from current rows.

Trusted onboarding must insert the provider and matching subtype atomically. Profile deletion is restricted while ownership, membership or retained review records reference it. Reassignment, retention and closure require a separately approved process. There are no client grants to transfer ownership, create memberships or approve branches.

Account status, onboarding percentage, availability, visibility, business operating status and verification are distinct. Derive verification from the latest request ordered by created_at and id. No request means unverified. Marketplace publication must additionally check active identities, approved verification, visibility, availability and applicable business, service and coverage rules. Visibility alone cannot publish.

Keep the following outside the migration set. Load catalog before services, then the [provider-services bridge](provider-services-draft.sql) and existing catalog links for provider skills and attributes. Business services use the same provider key. Geography precedes location links, provider areas and coverage. Booking comes last. The bridge is a review draft, with no client grants. Branch geography and branch-specific service restrictions remain deferred.

## Permissions and transitions

All privileged checks use the foundation's current active profile, role mapping and AAL2. Operations gets providers.manage, businesses.manage and visibility.manage. Verification administrators get verification.queue, documents.read and documents.review. Super Admin gets these plus verification.approve, verification.reject and audit.read. No new finance or support permissions. Audit reporting remains closed pending a redacted projection. No role receives raw private table access. Definer functions fix an empty search path, qualify relations and revoke default execution.

An operator creates a pending case and snapshots the required document types for that provider kind in verification_documents. No real document types or legal requirements are assumed. Assign an independent reviewer through trusted operations only. A partial unique index limits each provider to one open request. Reassignment to an authorized finalizer is necessary when the assigned reviewer lacks final decision rights. Owners and business members cannot review their own cases.

- reserve_document locks the case. Only active owners and active business managers can reserve while pending or awaiting resubmission. Replacement requires a rejected version or a resubmission decision.
- review_case locks the same row. Start moves pending or resubmission to reviewing. Missing requirements can be requested with instructions. Review only a current clean version. A rejection or resubmission requires a reason and returns the case for replacement. Remarks remain internal.
- Final approval requires at least one required document and approvals for every latest required version. Final rejection requires a reason. Terminal cases cannot be restarted. Submit a new case for a later application. Document versions, scan attestations, reviews and history are append-only. Status changes and structured audit events are recorded in the same transaction.

## Private Storage protocol

Keep provider-kyc private. One MiB PNG-only is an isolated test setting. Direct client reads, writes and signing remain denied. The application gateway remains disabled. Before connecting it, implement a server-only uploader, scanner and masked rendition adapter.

1. Verify the user's session. Reserve using a document UUID, then call may_upload under that session immediately before upload. Resolve the storage key solely from the server-issued version UUID, for example versions/{uuid}/source. Never accept path, bucket, overwrite flag or reviewer identity from the browser. Use create-only upload. Verify size, content and type server-side. Allow retry of the same reservation only if no object exists.
2. A trusted scanner verifies the immutable object and creates versions/{uuid}/masked before appending clean_versions. No client can mark an object clean. Quarantine failed scans. Define operator recovery for failed uploads and scans before enabling submissions.
3. Immediately before signing call authorize_preview with the current authenticated session and the case/version pair. Require a true response in that same server request. Deny on any RPC or audit failure. Never accept a cached authorization. Only a currently assigned independent AAL2 reviewer with documents.read and queue access may read the latest clean version during review. Sign the masked object for 30 seconds, fetch server-side without redirects, record delivered or failed with record_kyc_access and serve only no-store bytes. Previously signed links may work until expiry after suspension or revocation.
4. The gate records allowed and denied attempts. The server must also record failures before RPC dispatch using sanitized security telemetry. Never log storage paths, document data, free text, credentials or links.

## Admin integration contracts (future)

Use verified server sessions, narrow projections and parameterized filters. Private tables are inaccessible through direct client queries. Names below describe planned read endpoints. Keep fixture adapters selected until hosted verification and rollout approval.

| Screen | Query and permission | Mutation and response |
| --- | --- | --- |
| ADM-01 | Aggregate authorized provider, business and queue counts separately under their respective management or queue permissions | Open the selected request, reuse ADM-05 actions and invalidate counts |
| ADM-03 | Provider directory by kind, status, latest request and future coverage with providers.manage | set_provider_visibility also requires visibility.manage. Account suspension stays separate |
| ADM-04 | Business owners, branch counts and operating state with businesses.manage | Visibility uses the same RPC. Branch approval, staff changes and ownership transfers remain unavailable |
| ADM-05 | Queue by state, kind, submission time and search with verification.queue | review_case for assigned review, remarks, request_missing and authorized final decisions |
| ADM-06 | Assigned case requirements, current versions and historical decisions with documents.review | authorize_preview for protected bytes, review_case for version decisions. Refresh the queue after every change |

Use descending (created_at,id) keyset cursors for directories and cases, bounded page sizes, and revision order within each document. Reset cursors on filter changes. Skeletons precede first load, preserve filters on retry and show empty results separately. Clear sensitive data on 401/403, refresh stale cases on conflicts, show missing approvals and required reasons inline, and disable duplicate submits. Do not cache previews.

## Hosted follow-up and email

[Future ownership probes](../tests/phase05-hosted-contract.mjs) have no auto-run or credentials. After separate authorization use synthetic personal and business cases with distinct owner, outsider, staff, assigned and unassigned reviewer sessions. Exercise mismatched IDs, invalid paths, direct Storage denial, scan failure, simultaneous review and replacement, membership revocation, suspension, role removal and 30-second expiry. Use separate synthetic cases for final decisions. Plan fixture retention and teardown before testing because historical records restrict deletion. The Phase 04 runner requires a foundation-only ledger and must not be reused unchanged.

The last hosted check rejected example.com with HTTP 400 email_address_invalid. Confirmation via generated OTP hashes established no inbox delivery. The existing confirmation flow can be tested conditionally. [Supabase default SMTP](https://supabase.com/docs/guides/auth/auth-smtp) restricts recipients to project team addresses without custom SMTP. The isolated project's current sender setup and mailbox availability remain unconfirmed. After approval, verify the sender and callback allowlist read-only, use an existing controlled team inbox with no test Auth account, check rate limits and submit one public signup. Verify pre-confirmation denial, actual receipt and timestamp, follow the single-use link privately, verify confirmed login and remove the synthetic account via Auth. Record only sanitized outcomes. Stop on delivery failure or rate limiting. Do not add team members or change SMTP settings as a workaround.
