# Super Admin architecture

| Location | Responsibility |
| --- | --- |
| `src/app` | App Router entry point, metadata, loading state and global styles |
| `src/components/admin-layout.tsx` | Responsive AdminLayout, AdminSidebar, AdminHeader, CitySelector and ProfileDropdown |
| `src/components/dashboard.tsx` | ADM-01 composition, zone selection and client-side verification workflow |
| `src/app/admin/customers` | ADM-02 route, metadata and customer-specific styles |
| `src/components/customer-management.tsx` | Customer search, filtering, pagination and native dialog inspection |
| `src/data/customers.ts` | Fictional customer records, masked mobile values and INR spending format |
| `src/components/dashboard-ui.tsx` | StatCard, DataTable, StatusBadge, EmptyState and LoadingState |
| `src/data/dashboard.ts` | Typed demo fixtures, zone aggregates and INR formatting |
| `tests/dashboard.test.mjs`, `tests/customers.test.mjs` | Screen interaction and responsive checks in Chromium |

The root route renders ADM-01. `/admin/customers` renders ADM-02 using the same admin shell, table, status badges and empty state. The desktop sidebar collapses to an icon rail. At 820px and below the sidebar uses a modal drawer. The activity table scrolls within its own region when the available width is below the table's minimum width.

The zone selection narrows the summary and demo activity records. The verification queue totals represent the aggregate demo backlog, and the table is a sample of that backlog. Reviewing a document changes its row to pending approval. Approving a row updates the corresponding zone and overall aggregates for the current session.

Customer filter counts are derived from the fictional records matching the current zone and search. Repeat Bookers includes accounts with at least two bookings. Flagged / Restricted includes Review Hold and Restricted accounts. The table displays six records per page and returns to page one when the criteria change. The detail drawer is read-only and uses a native modal dialog for keyboard focus and Escape handling.

Supabase PostgreSQL is planned for backend integration. Recharts is planned for the analytics screens. Production authentication, private document storage, payment processing and the remaining admin routes are pending.
