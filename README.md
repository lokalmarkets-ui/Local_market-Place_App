# Lokal Market Super Admin

The local development preview includes the ADM-01 Overview Dashboard at `/` and ADM-02 Customer Management at `/admin/customers`. It uses Next.js App Router, React, TypeScript, Tailwind CSS and Lucide icons.

## Run locally

Use Node.js 22 or newer and npm.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. If that port is occupied, use `npm run dev -- --port 3001`. The current preview uses port 3001. No environment variables are required.

## Verify

```sh
npm run typecheck
npm run lint
npm run build
```

With the preview running, execute `npm test` to run the ADM-01 regression checks and ADM-02 interaction and viewport checks in installed Google Chrome. The tests default to port 3000. Set `DASHBOARD_TEST_URL` for another port or `PLAYWRIGHT_CHROMIUM_EXECUTABLE` for a specific Chromium executable. To capture review screenshots, set `DASHBOARD_SCREENSHOT_DIR` to an output directory.

The verification queue filters the sample activity table. Demo document review and approval update client state and reset on refresh.

Customer Management supports name, city, locality, and masked-mobile search, counted filters, pagination, and a read-only inspection drawer. The customer fixtures contain fictional names and masked mobile suffixes.

See [development progress](DEVELOPMENT_PROGRESS.md), the [screen inventory](docs/SCREEN_INVENTORY.md), and [architecture](docs/ARCHITECTURE.md).
