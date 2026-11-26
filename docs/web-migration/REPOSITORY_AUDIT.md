# TripSplit / Wakeru — Repository & Architecture Audit

## 1. Executive Summary & Monorepo Structure

This repository contains the cross-platform ecosystem for **TripSplit / Wakeru**, a travel expense operating system, multi-currency budget tracker, and local travel experiences platform.

### Repository Organization

| Directory / Package | Stack & Technologies | Role & Purpose |
|---|---|---|
| `TripSplit/` | Expo SDK 57, React Native 0.86, React 19, Zustand 5, TanStack Query 5, Axios, Firebase 12 | Primary mobile application containing full screen implementations, local DB caching, offline sync engine, and comprehensive API client services. |
| `TripSplitNative/` | pnpm Monorepo (`apps/mobile`, `packages/domain`, `packages/design-system`, `packages/platform`) | Production monorepo isolating core domain math (`packages/domain`) such as debt simplification and split algorithms, design tokens, and native shell. |
| `wakeru-web/` | Next.js 16.3.8 (App Router, Turbopack), React 19, Tailwind CSS v4, TypeScript 5 | Existing Next.js web application. Contains the Wakeru Local discovery/vendor/admin portals and preliminary trip shells, requiring full integration of the TripSplit core feature set. |
| `docs/` | Architecture specs, vendor specs, audit reports | System architecture documentation and audits. |

---

## 2. Source of Truth: Backend API & Entry Points

- **Authoritative Backend Base URL:** `https://wakeru.onrender.com/api/v1`
- **Fallback / Local Base URL:** `http://localhost:8000/api/v1`
- **Authentication Provider:** Firebase Auth (`wareku-9e073`) client integration generates an `idToken` that is exchanged via `POST /auth/login` or `POST /auth/register` for server-signed JWT tokens:
  - `accessToken` (Bearer token for authorized API routes)
  - `refreshToken` (Used via `POST /auth/refresh-token`)
- **API Response Wrapper:**
  ```json
  {
    "success": true,
    "data": { ... },
    "message": "Optional message",
    "timestamp": "ISO-8601"
  }
  ```
- **API Error Structure:**
  ```json
  {
    "success": false,
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "error": {
      "code": "ERROR_CODE",
      "message": "Human readable message",
      "details": null
    }
  }
  ```

---

## 3. Verified Backend Modules & Route Groups

Authoritative endpoints verified from `TripSplit/api_analysis.json` and mobile service contracts:

1. **Auth & Identity (`/auth/*`):**
   - `POST /auth/register`, `POST /auth/login`, `POST /auth/forgot-password`, `POST /auth/send-password-reset`, `POST /auth/send-verification-email`, `POST /auth/refresh-token`, `POST /auth/logout`, `POST /auth/logout-all`, `GET /auth/sessions`, `GET /auth/me`, `PATCH /auth/me`, `PUT /auth/me/upi`, `POST /auth/me/upi/verify`, `PUT /auth/me/fcm-token`, `DELETE /auth/me`.
2. **Dashboard (`/dashboard`):**
   - `GET /dashboard` (Returns aggregated KPI cards, active trips, recent activity, pending settlements).
3. **Trips & Travel Planning (`/trips/*`, `/travel-plans/*`, `/invitations/*`):**
   - `GET /trips`, `POST /trips`, `GET /trips/:id`, `PATCH /trips/:id`, `DELETE /trips/:id`, `POST /trips/:id/unarchive`, `DELETE /trips/:id/permanent`.
   - `GET /trips/:id/summary`, `GET /trips/:id/insights`, `GET /trips/:id/story`.
   - `POST /trips/:id/stops`, `PATCH /trips/:id/stops/:stopId`, `PATCH /trips/:id/stops/reorder`, `DELETE /trips/:id/stops/:stopId`.
   - `GET /trips/:id/members`, `POST /trips/:id/members`, `PATCH /trips/:id/members/:userId/role`, `DELETE /trips/:id/members/:userId`.
   - `POST /trips/:id/invite/generate`, `DELETE /trips/:id/invite`, `GET /trips/join/:inviteCode`, `POST /trips/join/:inviteCode`.
   - `GET /trips/:id/join-requests`, `POST /trips/:id/join-requests/:requestId/approve`, `POST /trips/:id/join-requests/:requestId/reject`.
   - `GET /trips/:id/plan`, `PATCH /trips/:id/plan`, `GET /trips/:id/plan/budget`, `PATCH /trips/:id/plan/budget`, `POST /trips/:id/plan/checklist`, `PATCH /trips/:id/plan/checklist/:id/toggle`, `POST /trips/:id/plan/packing/init`, `PATCH /trips/:id/plan/packing/:catId/items/:itemId/toggle`, `POST /trips/:id/plan/itinerary`, `POST /trips/:id/plan/flights`, `POST /trips/:id/plan/accommodations`, `POST /trips/:id/plan/transport`, `POST /trips/:id/plan/documents`, `GET /trips/:id/plan/contacts`, `POST /trips/:id/plan/contacts`.
4. **Expenses & Splits (`/expenses/*`):**
   - `POST /expenses`, `GET /expenses/mine`, `GET /expenses/trip/:tripId`, `GET /expenses/trip/:tripId/analytics`, `GET /expenses/:id`, `PATCH /expenses/:id`, `DELETE /expenses/:id`, `POST /expenses/:id/comments`, `DELETE /expenses/:id/comments/:commentId`, `PATCH /expenses/:id/splits/:userId/pay`.
5. **Settlements & Balances (`/settlement/*`, `/ledger/*`):**
   - `GET /ledger/balances`, `GET /ledger/breakdown`.
   - `GET /settlement/mine`, `GET /settlement/trip/:tripId`, `GET /settlement/trip/:tripId/summary`, `POST /settlement/trip/:tripId/calculate`, `POST /settlement/trip/:tripId/pay`, `POST /settlement/trip/:tripId/confirm`, `POST /settlement/trip/:tripId/transactions/:txId/confirm`, `POST /settlement/trip/:tripId/dispute`, `POST /settlement/trip/:tripId/transactions/:txId/settle`, `POST /settlement/trip/:tripId/settle-all`, `GET /settlement/trip/:tripId/export`.
6. **Personal Finance & Budgeting (`/finance/*`):**
   - `GET /finance/dashboard`, `GET /finance/overview`, `GET /finance/analytics`, `GET /finance/trends`, `GET /finance/streak`.
   - `GET /finance/transactions`, `POST /finance/transactions`, `GET /finance/transactions/:id`, `PUT /finance/transactions/:id`, `DELETE /finance/transactions/:id`.
   - `GET /finance/budget`, `POST /finance/budget`, `PUT /finance/budget/:id`, `DELETE /finance/budget/:id`, `GET /finance/budget/categories`.
   - `GET /finance/bills`, `POST /finance/bills`, `PUT /finance/bills/:id`, `POST /finance/bills/:id/pay`, `DELETE /finance/bills/:id`.
   - `GET /finance/goals`, `POST /finance/goals`, `PUT /finance/goals/:id`, `POST /finance/goals/:id/contribute`, `DELETE /finance/goals/:id`.
   - `GET /finance/lending`, `POST /finance/lending`, `GET /finance/lending/summary`, `POST /finance/lending/:id/repay`.
   - `GET /finance/categories`, `GET /finance/tags`.
7. **Social & Friends (`/friends/*`):**
   - `GET /friends`, `GET /friends/requests`, `POST /friends/request`, `POST /friends/request/:id/accept`, `POST /friends/request/:id/decline`, `DELETE /friends/:id`, `GET /friends/search`, `GET /friends/suggestions`.
8. **Notifications (`/notifications/*`):**
   - `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/:id/read`, `POST /notifications/read-all`, `POST /notifications/read-by-type`, `DELETE /notifications/:id`, `DELETE /notifications/clear-all`.
9. **Receipts & OCR (`/receipt/*`, `/receipts/*`):**
   - `POST /receipt/upload`, `GET /receipt/trip/:tripId`, `GET /receipt/:id`.
10. **Users & Profile Settings (`/users/*`):**
    - `GET /users/preferences`, `PUT /users/preferences`, `PUT /users/banking`, `POST /users/profile-picture`, `GET /users/stats`, `GET /users/search`, `GET /users/:userId`.
11. **Achievements & Gamification (`/achievements/*`):**
    - `GET /achievements`, `GET /achievements/notifications`, `GET /achievements/leaderboard/:tripId`.
12. **Subscriptions & Entitlements (`/subscription/*`, `/admin/plans/*`):**
    - `GET /subscription/plans`, `GET /subscription/entitlements`, `POST /subscription/checkout`, `POST /subscription/cancel`, `GET /admin/plans`.
13. **Local Travel, Marketplace & Admin (`/api/v1/discover/*`, `/api/v1/vendor/*`, `/api/v1/admin/*`):**
    - Already partially implemented in `wakeru-web`.

---

## 4. Architectural Decision: Enhancing `wakeru-web`

Following Phase Two guidance:
*"If a Next.js web application already exists, improve it rather than creating a duplicate."*

`wakeru-web` is already configured with Next.js 16.3.8, Tailwind CSS v4, and App Router. It compiles cleanly in under 40s. We will consolidate the complete TripSplit feature suite into `wakeru-web` with direct backend integration to `https://wakeru.onrender.com/api/v1`.
