# Admin screen inventory

The [Phase 08 contracts](PHASE_08_CATALOG_FOUNDATION.md) cover ADM-07 on page 51 and ADM-08 on page 52. ADM-03, ADM-04, ADM-07 and ADM-08 now have auth-gated live database paths. ADM-03 and ADM-04 require local candidate RPC migrations that are not deployed; ADM-07/08 use the Phase 08 RPCs and fail closed if catalog loading fails. Demo mode remains available only when Super Admin auth is disabled.

[Phase 07](PHASE_07_HOSTED_SECURITY.md) exercised the deployed authorization rules underlying ADM-03 through ADM-06 independently of the UI. ADM-03/04 live integration candidates remain unhosted. No screen uses hosted KYC data.

[Phase 06](PHASE_06_DEPLOYMENT.md) deployed the provider and verification schema only on the isolated testing project. ADM-01/02/05/06/09/10 still use local demo data.

Backend Phase 05 prepares [integration contracts](PHASE_05_PROVIDER_BUSINESS_VERIFICATION.md) for ADM-01 aggregates, ADM-03 provider records, ADM-04 businesses, ADM-05 verification cases and ADM-06 private versions. ADM-05/06 retain demo adapters; no live KYC route is enabled.

Source: [approved UI reference](reference/Lokal_Market_UI_Screens_Patkar_Infotech.pdf), pages 45–74. The PDF jumps from ADM-12 to ADM-15. The inventory uses the printed IDs.

| Screen | Title | PDF page | Status |
| --- | --- | --- | --- |
| ADM-01 | Overview Dashboard | 45 | Auth-gated live aggregate candidate; booking and financial metrics unavailable until those domains are implemented |
| ADM-02 | Customer Management | 46 | Auth-gated live identity/status read and audited status mutation; booking/contact/location data unavailable in current schema |
| ADM-03 | Provider / Worker Management | 47 | Auth-gated live directory and visibility mutation prepared; candidate migration pending |
| ADM-04 | Business Management | 48 | Auth-gated live business directory and operating-state mutation prepared; candidate migration pending |
| ADM-05 | Verification Queue | 49 | Preview when auth is disabled; secure route fails closed until persisted KYC review and audit integration are ready · [Desktop](screenshots/adm-05-1440.png) · [Mobile](screenshots/adm-05-390.png) |
| ADM-06 | Private Document Review | 50 | Synthetic preview when auth is disabled; secure route exposes no synthetic identifiers or documents and fails closed pending signed Storage access · [Desktop](screenshots/adm-06-1440.png) · [Mobile](screenshots/adm-06-390.png) |
| ADM-07 | Service Categories Management | 51 | Auth-gated catalog read and category RPC mutation; hosted integration not verified |
| ADM-08 | Skills / Service Attributes | 52 | Auth-gated skill and attribute paths; hosted integration not verified |
| ADM-09 | Cities / Localities / Pincodes | 53 | Auth-gated geography reads and transactional CRUD prepared; hosting pending |
| ADM-10 | Service / Booking Configuration | 54 | Service/booking schema candidate validated locally; secured UI persistence integration pending |
| ADM-11 | Booking Operations List | 55 | Authenticated route fails closed; booking directory/history migration candidate validated locally; server RPC integration and migration approval pending |
| ADM-12 | Booking Detail / Intervention | 56 | Authenticated route fails closed; AAL2 expected-state intervention candidate validated locally; server action integration and migration approval pending |
| ADM-15 | Payment Transactions | 57 | Preview route · read-only simulation · payment gateway pending |
| ADM-16 | Refunds / Chargebacks | 58 | Preview route · read-only simulation · processor integration pending |
| ADM-17 | Commissions / Platform Fees | 59 | Preview route · session simulation · finance integration pending |
| ADM-18 | Subscriptions & Entitlements | 60 | Preview route · session simulation · billing integration pending |
| ADM-19 | Payouts / Settlements | 61 | Preview route · read-only simulation · payout integration pending |
| ADM-20 | Promotions / Featured Placements | 62 | Preview route · session simulation · live integration pending |
| ADM-21 | Reviews / Listing Moderation | 63 | Preview route · session simulation · live integration pending |
| ADM-22 | Support Queue | 64 | Preview route · session simulation · support integration pending |
| ADM-23 | Disputes | 65 | Preview route · session simulation · dispute integration pending |
| ADM-24 | CMS | 66 | Preview route · session simulation · publication workflow pending |
| ADM-25 | Notification Templates / Delivery | 67 | Preview route · session simulation · provider integration pending |
| ADM-26 | Analytics | 68 | Preview route · illustrative metrics · reporting source pending |
| ADM-27 | Reports / Export Logs | 69 | Preview route · session CSV · durable report jobs pending |
| ADM-28 | Roles / Permissions | 70 | Preview route · illustrative roles · live admin directory pending |
| ADM-29 | Audit Log | 71 | Preview route · illustrative events · live audit query pending |
| ADM-30 | Risk / Operational Alerts | 72 | Preview route · illustrative alerts · live signal integration pending |
| ADM-31 | Platform Settings / Integrations | 73 | Preview route · illustrative state · configuration integration pending |
| ADM-32 | Compliance Register | 74 | Preview route · session simulation · durable evidence workflow pending |

ADM-11 through ADM-32 share the `/admin/workspace/[slug]` preview when Super Admin authentication is disabled. Authenticated routes show a live-data-unavailable state and do not load illustrative rows. Search, status tabs, column sorting, pagination, CSV download, selection, required-field validation, and session-only preview actions remain preview-only. Financial actions, notifications, production settings, and database persistence are not connected. Compare each route with its PDF page and refine any differences before calling the screens production complete.
