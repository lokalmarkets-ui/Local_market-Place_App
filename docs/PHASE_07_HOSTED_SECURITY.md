# Hosted security testing | 12 December 2026

## Scope and baseline

The isolated CLI profile verified Lokal-Market-Testing, sevctykxyfeojtmcqska, organization cwxttbzcxviumucuyrjy, Singapore, ACTIVE_HEALTHY. The two hosted runners rejected upzkgzhhumieymhxsaeo before connection. The original development link and .env.local were preserved. No hosted configuration changes, new migrations, paid resources, frontend authentication or production document delivery were enabled.

All three local SHA-256 values matched the [foundation record](PHASE_02_HOSTED_TESTING.md) and [Phase 05 record](PHASE_05_PROVIDER_BUSINESS_VERIFICATION.md). The ledger contained only 20261211000100, 20261212050100 and 20261212050200. A separate normalized statement comparison matched each ledger entry to its approved file (61, 46 and 57 statements respectively, ignoring line comments, separators and whitespace). All 300 schema checks matched the local reference, including 18 RLS tables, 12 policies, 21 functions, 24 triggers, 5 roles, 12 permissions and 20 mappings.

Before testing there were no users, sessions, assignments, providers, cases or objects. The only bucket was private provider-kyc, PNG only, 1 MiB. The first 59 audit event IDs matched the baseline fingerprint after testing.

## Execution

The [foundation regression](../tests/foundation-integration.test.mjs) used the explicit Phase 07 three-version gate and existing private bucket. Two synthetic identities were removed afterwards. Generated signup links and OTP verification tested confirmation, unverified denial, automatic profile/customer creation, invalid password, cross-user isolation, MFA, bootstrap, role and session revocation, restoration, private Storage restrictions and protected audit records. No email was sent.

The [provider suite](../tests/phase07-hosted.mjs) used five additional generated-link fixtures. The test operator inserted the worker, professional, two businesses, branches, memberships, cases, requirements and reviewer assignments under trusted privileges. These are database fixtures, not live onboarding endpoints. User-facing checks ran with the corresponding Auth sessions.

- Owners saw only their own providers. A worker could edit their profile display name. Onboarding and experience were set by the operator. Direct provider modifications, ownership changes, self-promotion, self-approval and client verification status writes were denied. Visibility required an authorized admin. Suspending the owner removed access.
- Managers could submit for their business. Staff could view authorized branch data but could not submit, elevate membership or see the other business. Suspension and removal took effect on existing sessions.
- A verified TOTP Super Admin assigned a restricted verification administrator. Password-only, unassigned, suspended and revoked reviewers failed privileged gates. The assigned AAL2 reviewer reviewed versions but could not finalize cases. Final decisions used an assigned Super Admin.
- Rejection without a reason, stale reviews, unscanned versions, unapproved replacement versions and restarting a terminal case were denied. Both original decisions remained. The replacements had separate scan attestations and reviews. All approved cases had approved, clean latest versions for every required slot.
- The [ownership checks](../tests/phase05-hosted-contract.mjs) denied anonymous and direct authenticated reads and direct signing, including admins. Wrong case/version pairs failed. The test broker derived object keys from UUIDs, rejected traversal inputs, used watermarked demo PNGs and signed only after successful authorization. Unauthorized uploads/deletes failed. The valid preview matched the fixture, an invalid token failed and a cache-busted read after the 30-second lifetime failed. Previously issued URLs may remain usable until expiry.
- Clean records were **trusted test fixtures**. No malware detection occurred. Client scan inserts and reviewer scan deletion were denied. Production still requires verified scanning, immutable object binding, safe rendering and a server-only signing adapter.

## Concurrent requests

| Parallel attempts | Observed outcome |
| --- | --- |
| Duplicate request creation with conflict handling | One open case |
| Two reservations for one slot | One accepted |
| Membership deletion and upload authorization | No access after removal committed, including after re-entry as staff |
| Replacement and restricted reviewer approval | Replacement accepted, approval denied |
| Replacement and authorized finalization during review | Both denied before clean approval |
| Concurrent approvals of the same version | One recorded decision |
| Final approval and replacement after document approval | Approval succeeded and replacement failed |
| Opposing final approval and rejection | Approval won, one terminal transition. A separate case verified rejection |

These are observed concurrent requests, not exhaustive transaction scheduling tests. Membership revocation does not retract a decision that completed before commit. Recheck authorization at delivery. No inconsistent terminal states, invalid approvals or missing uniqueness protections were observed. No corrective migration was prepared.

## Audit and cleanup

179 audit events remained, an increase of 120. Event types included provider management, membership inserts and removals, role grants and revocations, suspension and restoration, case and version creation, decisions, transitions and access outcomes. Cumulative access counts were 7 authorized, 4 delivered and 22 denied. Payload marker scanning found no credential, URL or document indicators. Client audit mutation attempts failed. The final privilege check found no application table write grants to anon or authenticated and no unexpected column writes. Five immutability triggers remained enabled.

| Final inventory | Count |
| --- | ---: |
| Auth identities, profiles and customers | 4 each |
| Suspended profiles with banned synthetic identities and retained foreign keys | 4 |
| Sessions, live refresh tokens, MFA factors and role assignments | 0 each |
| Storage objects, memberships and branches | 0 each |
| Provider identities, individual profiles and businesses | 2, 1, 1 |
| Cases | 3 (2 approved, 1 rejected) |
| Required slots, versions, simulated clean attestations and reviews | 2, 4, 4, 4 |
| History entries | 16 |
| Private buckets, applied migrations, RLS tables | 1, 3, 18 |

All temporary objects and roles were removed. Three of seven synthetic Auth users were deleted. The Auth deletion API did not remove four identities. All four were confirmed suspended, banned and linked to retained evidence. No trigger, grant or foreign key was disabled. The test project is no longer empty. Do not rerun empty-project suites as-is. Plan an approved retention-aware fixture namespace before another hosted run. Never reset evidence to make tests pass.

## Results and limits

22 passed by final outcome, counting two original-reference rejection checks, two hosted suites, three disposable PostgreSQL runs, TypeScript, ESLint, production build, local authentication smoke, ten serial Chrome suites and one final inventory validation. No unresolved test failures. All ten Chrome tests passed on the first run with the existing memory-saving settings. The read-only role denied an initial inventory query that called the private current_version helper (42501). A read-only join against the version and attestation tables completed the check without changing permissions.

One check was blocked, actual email receipt. No controlled team inbox and send approval were supplied. Generated links do not prove delivery. One check was skipped, operational malware detection. The local app remains a demo. Live business onboarding, production KYC and additional deployments require separate work and approval.
