# Phase 09 hosted deployment and verification

Deployment target: the explicitly approved Lokal Market testing project `sevctykxyfeojtmcqska`. The main project and other projects were not targeted. No credential values are recorded here.

## Configuration diagnosis

- The workspace and Git root resolved to this repository. `.env.testing.local` is UTF-8 without a BOM, ignored by Git, and untracked.
- The valid testing Session Pooler URI was saved under `DATABASE_URL`; `SUPABASE_DATABASE_URL` existed as an empty assignment. That empty assignment was the connection failure. The correct URI was reused in `SUPABASE_DATABASE_URL`, with required TLS verification settings. No credential value is included here.
- Testing guard references and the testing publishable key match the approved project. The API URL points at that project. No empty process variable overrode the file during the authorized connection session.
- `.env.local` was not modified. A stale ignored `.local/lokal-testing.env` existed but did not provide a database URI and was not used.

## Preflight and deployment

- Supabase Auth settings and REST API responded successfully. A read against the public catalog endpoint succeeded; a protected attribute-configuration read was denied as expected.
- PostgreSQL connectivity succeeded through the IPv4 Session Pooler with strict TLS certificate validation using the Supabase root CA.
- The hosted ledger contained the three expected foundation versions before deployment. The CLI dry run listed only `20261212080100` and `20261212080200` as pending.
- The approved Phase 09 deployment completed successfully. The hosted ledger now contains those five migrations in order. No other migration was run.

## Hosted verification

The post-deployment checks were read-only apart from the approved migration. The existing fixture baseline was preserved: four users/profiles/customers, two providers, one business, three verification requests, two documents, four document versions, four reviews, no branches or memberships, no storage objects, and the private `provider-kyc` bucket. MFA factors and admin role assignments remain unprovisioned. Audit history increased from 179 to 191 because catalog permission mappings wrote 12 expected audit events.

The deployed schema contains 26 RLS application tables, 22 application policies (24 including Storage), 39 functions, 31 application triggers (32 including Storage), and 18 permission mappings. All eight Phase 09 catalog tables have RLS enabled. Direct client writes are denied; attribute configuration is not readable by anonymous clients; catalog mutations fail with SQLSTATE `42501` for anonymous, authenticated AAL1 and authenticated AAL2 sessions without provisioned admin permissions. These checks ran inside read-only transactions and did not create fixtures.

## Local application integration

- Existing ADM-01 through ADM-10 integrations remain in place.
- ADM-11/12 use the hosted booking directory/history and guarded intervention RPCs; ADM-10 uses deployed booking configuration RPCs.
- ADM-26 now shows live catalog counts only. ADM-29 now shows the bounded catalog audit stream only. Both screens label their actual data scope.
- ADM-15 through ADM-25 except ADM-26, ADM-28, and ADM-30 through ADM-32 still lack deployed database contracts for their advertised domains. They remain unavailable when authenticated, with no preview rows used as production data. Additional hosted migrations require separate approval.
- No live Super Admin identity with AAL2 and provisioned role assignments exists in the retained testing baseline, so positive authenticated administrator access cannot be exercised yet. Protected paths fail closed.

## Verification

- `node tests/phase08-postgres.mjs` passed on disposable local PostgreSQL before deployment.
- Hosted read-only security checks passed after deployment.
- `npm.cmd run typecheck`, `npm.cmd run lint`, and `npm.cmd run build` passed after application changes.
- `npm.cmd test` passed all 11 browser suites against a local production server. The first invocation ran without a server and reported connection refused; rerunning against the started loopback server passed all suites.

## Remaining approval boundary

The Phase 09 migrations were deployed only to the approved testing project. No other hosted migration, main project write, Git push, or Vercel deployment is recorded as completed by this report. Candidate migration files remain under `docs/migration-candidates/` pending review and separate consolidated approval.
