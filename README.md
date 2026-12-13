# ReconcileOS — Automatic Data Reconciliation Frontend

Web frontend for an internal, single-tenant **Automatic Financial Data Reconciliation System** designed to help finance teams verify whether financial movements recorded in internal ERP/financial reports match actual bank statement transactions.

> **Backend Repository:** [automatic-data-reconciliation-back](https://github.com/kelvinleandro/automatic-data-reconciliation-back)

![Preview](preview.png)

---

## Core Capabilities

- **Authentication & RBAC (`ADMIN`, `ANALYST`, `VIEWER`):**
  - Next.js BFF Route Handlers (`/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`) store and rotate the `refreshToken` in an `HttpOnly`, `SameSite=Lax` cookie while keeping the short-lived JWT `accessToken` strictly in memory.
  - Transparent **single-flight `401` refresh** prevents concurrent token-rotation race conditions.
  - Role-aware navigation sidebar, action controls, and `RoleGuard` (`403` fallback) for `ADMIN`-only routes.
- **Column Mapping Templates (`/mappings`):**
  - Reusable CRUD templates mapping raw CSV/XLSX headers to canonical transaction fields (`transactionDate`, `amount`, `currencyCode`, and optional metadata) with configurable `dateFormat` (`YYYY-MM-DD`, `DD/MM/YYYY`, `AUTO`) and `numberFormat` (`EN_US`, `PT_BR`, `AUTO`).
- **Guided File Import & Live Polling (`/imports`, `/imports/[id]`):**
  - Client-side `.csv` / `.xlsx` and 50 MB validation, pre-upload **Mapped vs. Raw** preview (`POST /imports/preview`), explicit SHA-256 duplicate conflict dialog (`409` → `allowDuplicate="true"`), automatic 3-second polling until terminal normalization state, and one-click reprocessing from MinIO.
- **Normalized Transactions Explorer (`/transactions`):**
  - Search and filter by `sourceType`, `unmatched`, `currencyCode`, date range, and `importJobId`, with a slide-over detail drawer and reusable `useTransactionsByIds` batch hydration (deduplicating and chunking up to 100 UUIDs per request).
- **Reconciliation Configs & Runs (`/settings/reconciliation-configs`, `/reconciliation`, `/reconciliation/[id]`):**
  - `ADMIN` management of confidence thresholds (`suggestionThreshold <= autoMatchThreshold`), variance tolerances, 1:N/N:1 aggregate settings, and rule weights with atomic activation warnings.
  - Trigger asynchronous reconciliation runs, monitor live progress via polling, and inspect paginated `1:1`, `1:N`, `N:1`, and `CURRENCY_MISMATCH` matches with hydrated bank and financial transactions.
- **Divergence Management & Manual Matching (`/divergences`, `/divergences/[id]`):**
  - Filterable queue with hydrated primary transactions, role-appropriate assignment (`ADMIN`: user dropdown; `ANALYST`: **Assign to me**), status transitions and suggestion confirm/reject with mandatory 3–2000 char justifications.
  - Two-column **Manual Match** modal querying `GET /transactions?unmatched=true`, enforcing `1:1`/`1:N`/`N:1` (blocking `M:N` client-side), surfacing explicit cross-currency warnings without summing mixed currencies, and handling `409` active-match conflicts.
- **Executive Dashboard, Reports & Audit Trail (`/dashboard`, `/reports`, `/audit-logs`, `/settings/users`):**
  - Scope selector (**By Run** or **By Period**), global reconciliation KPIs, **strictly per-currency monetary totals** (never summed across currencies, formatted via `BigInt` integer cents), Recharts divergence charts, **CSV/XLSX** report downloads preserving `Content-Disposition` filenames, immutable audit log viewer with payload drawer, and `ADMIN` user management.

---

## Role-Based Access Control (RBAC)

| Role | Access Scope |
| --- | --- |
| **`ADMIN`** | Full access: user management (`/settings/users`), reconciliation configs (`/settings/reconciliation-configs`), and all `ANALYST` + `VIEWER` capabilities. |
| **`ANALYST`** | Column mappings CRUD, file preview/upload/reprocess, trigger reconciliation runs, self-assign divergences, resolve/confirm/reject suggestions, manual matching, reports/exports, and audit logs. |
| **`VIEWER`** | Read-only access across all operational views, reports, CSV/XLSX exports, and audit logs. All mutation controls are hidden. |

---

## Tech Stack

- **Framework:** Next.js 16.5 (App Router, Turbopack) + React 19
- **Language:** TypeScript 5 (`strict: true`)
- **Styling & UI:** Tailwind CSS v4, shadcn/ui (`base-vega`), `@base-ui/react`, Lucide React, Inter & JetBrains Mono
- **Server State & Forms:** TanStack Query, React Hook Form, Zod
- **Charts:** Recharts
- **Testing:** Vitest, React Testing Library, Playwright

---

## Project Structure

```text
src/
  app/
    (auth)/login/       # Public sign-in route
    (dashboard)/        # Protected routes (dashboard, mappings, imports, transactions,
                        # reconciliation, divergences, reports, audit-logs, settings/*)
    api/auth/           # Next.js BFF Route Handlers (HttpOnly refreshToken cookie)
  components/
    ui/                 # shadcn + Base UI primitives, StatusBadge, Modal, PaginationBar
    layout/             # Sidebar, Header, RoleGuard, ErrorBanner
  features/             # Domain modules (auth, mappings, imports, transactions,
                        # reconciliation-configs, reconciliation, divergences, reports,
                        # audit, users)
  lib/                  # api-client, BigInt money helpers, UTC-safe dates, RBAC helpers
  types/                # Shared API enums & DTOs
tests/
  unit/                 # Unit tests (money, dates, rbac, api-client, auth BFF routes)
  integration/          # Component & workflow integration tests
e2e/                    # Playwright end-to-end smoke suite & deterministic API mocks
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+ (22+ recommended)
- Running instance of the backend API ([automatic-data-reconciliation-back](https://github.com/kelvinleandro/automatic-data-reconciliation-back)) on `http://localhost:3000` (default)

### Installation & Setup

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/kelvinleandro/automatic-data-reconciliation-front.git
   cd automatic-data-reconciliation-front
   npm install
   ```

2. Configure environment variables:

   ```bash
   cp .env.example .env.local
   ```

   | Variable | Default | Description |
   | --- | --- | --- |
   | `NEXT_PUBLIC_API_URL` | `http://localhost:3000` | Base URL of the Automatic Data Reconciliation backend API |

3. Start the development server (runs on port **3001** to avoid colliding with the backend on port `3000`):

   ```bash
   npm run dev
   ```

   Open [http://localhost:3001](http://localhost:3001) in your browser.

---

## Scripts & Quality Verification

```bash
# Development server (http://localhost:3001)
npm run dev

# Production build & start
npm run build
npm run start

# Type checking & linting
npx tsc --noEmit
npm run lint

# Unit & integration tests (Vitest + React Testing Library)
npm run test -- --run
npm run test -- --run --coverage

# End-to-end smoke tests (Playwright — uses deterministic network mocks)
npx playwright install chromium
npm run test:e2e
```
