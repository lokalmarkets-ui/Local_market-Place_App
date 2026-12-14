# Hosted security verification | 12 December 2026

## Scope

Only Lokal-Market-Testing, `sevctykxyfeojtmcqska`, organization `cwxttbzcxviumucuyrjy`, Singapore. The isolated CLI verified ACTIVE_HEALTHY and the original-reference rejection guard. The read-only inventory matched the 103 normalized foundation entries, seven RLS tables, seven policies, eleven functions and the single 20261211000100 migration. There were no users, buckets or objects before the run.

The first run measured 11,622,067 database bytes. The [Free plan](https://supabase.com/pricing) includes a 500 MB database, 1 GB file storage, 50,000 monthly active users and 5 GB egress. These are allowances. Remaining monthly organization usage was not independently metered. No plan or project changes were requested beyond the approved Storage and fixture operations.

## Hosted checks

The [integration runner](../tests/foundation-integration.test.mjs) used separate test keys injected in memory. The test-only bucket was created private through the Storage API. Its one MiB PNG limit is a conservative fixture setting. The runner generates its own UUID path, signs only that synthetic version and uses a visibly watermarked document. Direct access remains denied. No provider, ownership, reviewer assignment or case tables exist. Do not expose this test signer in the app.

- Public signup with a reserved example.com address returned HTTP 400 email_address_invalid. No delivery or inbox confirmation was demonstrated. Admin-generated signup links and verification of their OTP hashes exercised confirmation separately. Unconfirmed login returned email_not_confirmed. Invalid passwords failed. Each synthetic signup provisioned an active profile and customer. Cross-user reads and writes were denied.
- Signup metadata did not confer administrative access. Invalid TOTP failed, valid TOTP reached AAL2 and the operator bootstrapped a temporary verified Super Admin. AAL1 could not administer roles. AAL2 enabled the directory and synthetic preview. The normal account status RPC excludes assigned administrators. The test operator temporarily suspended and restored only the identified fixture profile to check active-session denial.
- Anonymous and authenticated direct reads, signing, uploads and deletion were denied. AAL1 and AAL2 admins could not directly download. Public URLs and invalid signatures failed. The server-mediated preview succeeded, and the 30-second URL was denied on a cache-busted check after 33 seconds. Treat issued URLs as usable until expiry. MIME and oversized uploads returned 415 and 413.
- Password login, refresh, local logout and subsequent refresh rejection were exercised. Observed access-token lifetime was 3,600 seconds. Revoking refresh sessions does not guarantee immediate JWT invalidation. Check current account and role state on protected requests. Reinstatement can restore permissions on an unexpired token, so invalidate sessions and account for outstanding JWTs before restoring access.

The first hosted run stopped because the database required a WHERE clause on the suspended-profile update test. Both accounts and the file were cleaned up. The retry uses an explicit fixture ID. No database protection was changed.

## Final hosted result and cleanup

The corrected hosted test passed. Two accounts were used per attempt, with cleanup between attempts. The existing customer JWT lost protected reads and updates after suspension. Global logout plus an Auth ban denied refresh and login. Removing the ban and restoring active status enabled fresh login. Revoking the Super Admin assignment removed directory and preview privileges on the existing AAL2 session. Client audit updates and deletes failed. No corrective migration was indicated.

The independent final inventory found zero users, sessions, MFA factors, profiles, customers, role assignments and Storage objects. Only the private PNG bucket and original migration remain alongside the foundation definitions and audit trail.

The 35 retained audit events include 13 foundation seeds, four assignment inserts, four removals, four suspensions, three restorations, two preview authorizations, two deliveries and three denials across both attempts. The interrupted attempt cleaned up its suspended customer without restoring it. The audit payload scan found no credential markers, document watermark or URLs. Authenticated users had neither UPDATE nor DELETE privileges.

Require a controlled synthetic mailbox and supported mail configuration before signing off public registration. Defer provider cross-owner testing until the corresponding relationships are deployed. Keep live Auth and production KYC off. Any further deployment needs separate approval.

## Verification totals

Counting each suite or standalone check once by final outcome, 19 passed, zero remained failed, one was blocked (public signup through inbox confirmation) and one was skipped (provider cross-owner enforcement). The passes comprise one hosted suite, two disposable PostgreSQL runs, three rejection checks (original, invalid and empty references), TypeScript, ESLint, production build and ten admin browser suites. Six browser suites passed initially. ADM-05, 08, 09 and 10 timed out at initial navigation under memory pressure and passed serially with lower-memory Chrome settings and a 90-second default timeout. Assertions were unchanged.
