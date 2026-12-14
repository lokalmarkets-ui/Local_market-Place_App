# Admin screen inventory

The [Phase 08 contracts](PHASE_08_CATALOG_FOUNDATION.md) cover ADM-07 on page 51 and ADM-08 on page 52. Both screens remain demos. No live reads or mutations were enabled. All ten browser suites passed sequentially.

[Phase 07](PHASE_07_HOSTED_SECURITY.md) exercised the deployed authorization rules underlying ADM-03 through ADM-06 independently of the UI. All ten demo browser suites passed. No screen uses hosted provider or KYC data.

[Phase 06](PHASE_06_DEPLOYMENT.md) deployed the provider and verification schema only on the isolated testing project. ADM-01 through ADM-10 remain demos.

Backend Phase 05 prepares [integration contracts](PHASE_05_PROVIDER_BUSINESS_VERIFICATION.md) for ADM-01 aggregates, ADM-03 provider records, ADM-04 businesses, ADM-05 verification cases and ADM-06 private versions. All screens retain their demo adapters. No live KYC route is enabled.

Source: `Lokal_Market_UI_Screens_Patkar_Infotech.pdf`, pages 45–74. The supplied PDF jumps from ADM-12 to ADM-15. The inventory uses the printed IDs.

| Screen | Title | PDF page | Status |
| --- | --- | --- | --- |
| ADM-01 | Overview Dashboard | 45 | Implemented · local preview |
| ADM-02 | Customer Management | 46 | Implemented · local preview |
| ADM-03 | Provider / Worker Management | 47 | Demo implemented |
| ADM-04 | Business Management | 48 | Demo implemented |
| ADM-05 | Verification Queue | 49 | Demo implemented · [Desktop](screenshots/adm-05-1440.png) · [Mobile](screenshots/adm-05-390.png) |
| ADM-06 | Private Document Review | 50 | Synthetic demo · [Desktop](screenshots/adm-06-1440.png) · [Mobile](screenshots/adm-06-390.png) |
| ADM-07 | Service Categories Management | 51 | Demo · [Desktop](screenshots/adm-07-1440.png) · [Mobile](screenshots/adm-07-390.png) |
| ADM-08 | Skills / Service Attributes | 52 | Demo · [Desktop](screenshots/adm-08-1440.png) · [Mobile](screenshots/adm-08-390.png) |
| ADM-09 | Cities / Localities / Pincodes | 53 | Demo · [Desktop](screenshots/adm-09-1440.png) · [Mobile](screenshots/adm-09-390.png) |
| ADM-10 | Service / Booking Configuration | 54 | Demo · [Desktop](screenshots/adm-10-1440.png) · [Mobile](screenshots/adm-10-390.png) |
| ADM-11 | Booking Operations List | 55 | Pending |
| ADM-12 | Booking Detail / Intervention | 56 | Pending |
| ADM-15 | Payment Transactions | 57 | Pending |
| ADM-16 | Refunds / Chargebacks | 58 | Pending |
| ADM-17 | Commissions / Platform Fees | 59 | Pending |
| ADM-18 | Subscriptions & Entitlements | 60 | Pending |
| ADM-19 | Payouts / Settlements | 61 | Pending |
| ADM-20 | Promotions / Featured Placements | 62 | Pending |
| ADM-21 | Reviews / Listing Moderation | 63 | Pending |
| ADM-22 | Support Queue | 64 | Pending |
| ADM-23 | Disputes | 65 | Pending |
| ADM-24 | CMS | 66 | Pending |
| ADM-25 | Notification Templates / Delivery | 67 | Pending |
| ADM-26 | Analytics | 68 | Pending |
| ADM-27 | Reports / Export Logs | 69 | Pending |
| ADM-28 | Roles / Permissions | 70 | Pending |
| ADM-29 | Audit Log | 71 | Pending |
| ADM-30 | Risk / Operational Alerts | 72 | Pending |
| ADM-31 | Platform Settings / Integrations | 73 | Pending |
| ADM-32 | Compliance Register | 74 | Pending |
