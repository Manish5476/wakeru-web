# TripSplit / Wakeru — Web Migration Implementation Plan

## 1. Goal
Deliver a complete, production-quality Next.js web application for TripSplit / Wakeru in `wakeru-web/` that closely matches the React Native mobile application's design, features, business logic, and API contracts.

---

## 2. Execution Phases

### Phase 1: Repository Audit & Contract Mapping ✅
- Complete audit of `TripSplit/`, `TripSplitNative/`, and `wakeru-web/`.
- Verify live backend reachability at `https://wakeru.onrender.com/api/v1`.
- Generate `REPOSITORY_AUDIT.md`, `API_INTEGRATION_MATRIX.md`, `FEATURE_PARITY_MATRIX.md`, and this plan.

### Phase 2: Centralized Web API Client & Auth Architecture
- Re-architect `wakeru-web/src/api/client.ts` to:
  - Point by default to `https://wakeru.onrender.com/api/v1` (with `NEXT_PUBLIC_API_BASE_URL` override).
  - Attach `Authorization: Bearer <accessToken>` from browser storage / cookies.
  - Generate automatic UUID `Idempotency-Key` headers for mutations (`POST`, `PUT`, `PATCH`, `DELETE`).
  - Standardize error parsing for `{ code, message, details }`.
- Build comprehensive typed API modules:
  - `authApi`, `dashboardApi`, `tripsApi`, `expensesApi`, `settlementsApi`, `ledgerApi`, `financeApi`, `friendsApi`, `notificationsApi`, `usersApi`, `achievementsApi`, `receiptsApi`.
- Implement robust Firebase Auth integration / fallback for web logins (`/login`, `/register`, `/forgot-password`).

### Phase 3: Global Navigation & Theme Refresh
- Update `wakeru-web/src/app/(traveler)/layout.tsx`:
  - Brand header with TripSplit logo and navigation links:
    - **Dashboard** (`/dashboard`)
    - **Trips** (`/trips`)
    - **Expenses** (`/expenses`)
    - **Finance & Budgets** (`/finance`)
    - **Balances** (`/balances`)
    - **Discover** (`/discover`)
  - User action dock:
    - **Notifications icon** with unread count badge linking to `/notifications`
    - **Friends icon** linking to `/friends`
    - **Host / Vendor Portal** linking to `/vendor`
    - **User Profile avatar** with dropdown (Profile, Settings, Active Sessions, Logout)
  - Mobile responsive bottom navigation bar matching the 5 core mobile tabs.

### Phase 4: Main Dashboard (`/dashboard`)
- KPI Summary Cards:
  - Total Personal Spend this month
  - Net Group Balance (You are owed vs You owe)
  - Active Trips Count
  - Pending Settlements Count
- Quick Actions Bar:
  - Create Trip
  - Add Expense
  - Settle Debts
  - Log Transaction
- Active & Upcoming Trips section with progress bars and member avatars.
- Recent Activity Feed with category icons and quick-view modals.

### Phase 5: Trip Management Suite
- `/trips` (Portfolio listing):
  - Filter tabs: All, Active, Planning, Completed, Archived.
  - Search by trip name and destination.
  - Create Trip CTA and Join Trip CTA.
- `/trips/create`:
  - Full creation form (Name, destination, date range, base currency, budget).
- `/trips/[id]` (Tabbed Workspace):
  - **Overview Tab:** Dates, destination, currency, budget progress, summary KPIs.
  - **Expenses Tab:** Trip expense table, category filter, payer filter, add expense button.
  - **Members Tab:** Member avatars, roles (Admin/Member/Viewer), add member, generate invite code/link, QR code modal.
  - **Itinerary & Stops Tab:** Ordered stops list, add stop, edit stop, reorder stops.
  - **Settlements Tab:** Minimized debt graph, calculate settlement CTA, UPI payment link, confirm payment, dispute.
  - **Travel Plan Tab:** Checklist items with interactive toggle, packing list, documents.
- `/trips/join/[code]`:
  - Code validation, trip preview banner, 1-click join confirmation.

### Phase 6: Expense Management Suite
- `/expenses` (Global Master Expense Ledger):
  - Paginated table of all user expenses across all trips.
  - Filter by category, payment method, date range, search query.
- `/trips/[id]/expenses/add` & Edit Modal:
  - Description, amount, currency, date, category, payer dropdown.
  - Split selector:
    - **Equal Split** (evenly distributed with penny remainder distribution).
    - **Percentage Split** (must total 100%).
    - **Exact Amount Split** (must match total).
    - **Shares Split** (ratio-based allocation).
    - **Personal** (100% assigned to payer).
- `/expenses/receipt-scanner`:
  - Receipt image drag-and-drop file upload (`/receipt/upload`), OCR extraction display, and 1-click conversion to expense.

### Phase 7: Personal Finance & Budgeting Suite (`/finance`)
- **Finance Overview:**
  - Income vs Expenses bar chart, net monthly cash flow.
- **Transactions Management:**
  - Tabular view with search, type toggle (All, Income, Expense, Transfer, Lending).
  - Add / Edit Transaction modal with category picker and payment method.
- **Budget Tracking:**
  - Monthly budget limits, category threshold progress meters.
  - Set/Update Budget dialog.
- **Lending & Borrowing:**
  - Lent vs Borrowed summary cards, record new loan, record partial repayment.

### Phase 8: Social, Notifications, Profile & Settings
- `/balances`:
  - Authoritative multi-party ledger from `/ledger/balances` showing counterparty balances and settlement status.
- `/friends`:
  - Friends list, search users by name/email, send friend request, accept/decline pending requests.
- `/notifications`:
  - Chronological notifications list, filter by type (trip/expense/settlement), mark single/all as read, delete old notifications.
- `/profile`:
  - User profile form (display name, email, phone number).
  - UPI ID / VPA configuration for receiving settlements.
  - Preferences (Default currency, notification toggles, theme selector).
- `/profile/sessions`:
  - Active login sessions with IP address, device, and last active time.
- `/achievements`:
  - Badges and travel milestones showcase.

### Phase 9: Testing, Validation & Build
- Verify TypeScript types across the entire Next.js project (`tsc --noEmit`).
- Verify production build with Next.js Turbopack (`npm run build`).
- Validate responsive layouts at 375px, 768px, 1024px, and 1440px.
- Create automated Playwright / unit tests for core user workflows.

### Phase 10: Documentation & Handover
- Produce `docs/web-migration/IMPLEMENTATION_REPORT.md`.
- Update `wakeru-web/README.md`.
