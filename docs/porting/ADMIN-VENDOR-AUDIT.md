# Admin & Vendor UI + API Architecture Audit (Part A)

**Measured Before State:** 2026-12-05 (`wakeru-web` production build on `http://localhost:3100`, upstream fixture harness + `d:\Split\New\wakeru` static inspection)
**Screenshots Directory:** [docs/porting/screens/before/](file:///d:/Split/New/wakeru-web/docs/porting/screens/before/) (`41` views across `360, 390, 412, 600, 768, 1024, 1440`)
**Machine-Readable Metrics:** [_metrics-before.json](file:///d:/Split/New/wakeru-web/docs/porting/screens/before/_metrics-before.json)

---

## A1. Responsive UI & Accessibility Audit (`360`–`1440px`)

### Measured Before DOM Geometry

| Route | Widths Tested | Document Overflow (`scrollWidth > innerWidth`) | Shell Header (`px`) | Sidebar (`px`) | Main Content Width (`px`) | Bottom Nav (`px`) | H1 Font (`px`) | Body Font (`px`) | `<44px` Hit Targets | API Requests on Mount |
|---|---|---|---|---|---|---|---|---|---|---|
| `/vendor` | `360, 390, 412, 600` | **YES** (`scrollW: 765`) | `49` | `0` | `360–600` | `64` | `30` | `16` | `4` | `7` |
| `/vendor` | `768` (tablet) | **YES** (`scrollW: 1029`) | `0` (page hdr `147`) | `256` | `512` (cramped) | `0` | `30` | `16` | `11` | `7` |
| `/vendor` | `1024` / `1440` | **YES @1024** (`1029`), No @1440 | `0` | `256` | `768` / `1184` | `0` | `30` | `16` | `11` | `7` |
| `/admin/master` | `360, 390, 412, 600` | No | `68` | `0` | `360–600` | `0` | `24` | `16` | `5` | `6` |
| `/admin/master` | `768, 1024, 1440` | No | `68` | `256` | `512, 768, 1184` | `0` | `24` | `16` | `17–18` | `6` |
| `/admin/businesses` | `360, 412, 768, 1440` | No | `68` | `0 / 256` | `360–1184` | `0` | `24` | `16` | `4–18` | `5` |
| `/admin` (Overview) | `360, 412, 768, 1440` | No | `68` | `0 / 256` | `360–1184` | `0` | `20` | `16` | `15–29` | **`12`** |
| `/admin/vendors` | `360, 768, 1440` | No | `68` | `0 / 256` | `360–1184` | `0` | `24` | `16` | `3–17` | `3` |
| `/admin/bookings` | `360, 768, 1440` | No | `68` | `0 / 256` | `360–1184` | `0` | `20` | `16` | `10–24` | `3` |
| `/vendor/bookings` | `360, 412, 768` | **YES** (`scrollW: 694–958`) | `49` / `0` | `0 / 256` | `360–512` | `64` / `0` | `30` | `16` | `4–11` | `3` |
| `/vendor/payouts` | `360, 768, 1440` | No | `49` / `0` | `0 / 256` | `360–1184` | `64` / `0` | `30` | `16` | `9–16` | `6` |
| `/vendor/organization` | `360, 768, 1440` | No | `49` / `0` | `0 / 256` | `360–1184` | `64` / `0` | `30` | `16` | `8–15` | `3` |
| `/vendor/businesses/create` | `360, 768, 1440` | No | `49` / `0` | `0 / 256` | `360–1184` | `64` / `0` | `30` | `16` | `13–20` | `5` |

### Key UI, Density & Layout Defects Found

1. **Mobile & Tablet Horizontal Page Overflow (`Vendor Hub`, `Vendor Bookings`)**:
   - `VendorHubPage` (`min-w-[700px]`, `min-w-[760px]`) and `VendorBookingsPage` (`<Table>`) push `document.documentElement.scrollWidth` to `765px` at `360/390/412/600px` and `1029px` at `768/1024px`.
   - Wide tables do not collapse into compact mobile card-rows `<768px`.
2. **Oversized Chrome & First-Screen Pushdown on `360px`–`412px` Android**:
   - `AdminShell` header is `68px` tall (`h-[68px]`) with breadcrumbs/region `<select>` (`h: 36px` `< 44px`), and desktop `w-64` (`256px`) fixed sidebar already kicks in at `768px` (`md`), crushing tablet `main` down to `512px`.
   - `VendorShell` mobile topbar lacks region switcher/overflow drawer/notifications parity, mobile bottom nav has only 4 tabs (`Vendor`, `Bookings`, `Payouts`, `Organization` — hides `New Listing`, `Inbox`, `Account`), and desktop `w-64` expands at `768px`.
   - On `/admin/master` at `360x800`, header (`68px`) + H1/actions (`126px`) + 5-metric KPI card (`196px`) + scrollable 7-button tab row (`54px`) + chip strip with scrollbar (`145px`) + 4 stacked filter inputs (`210px`) consume the entire viewport (`799px`) before the list/table even begins!
3. **Double-Boxed Narrow `EmptyState` Bug (Confirmed in `GenericMasterManager.tsx` + `Feedback.tsx`)**:
   - `EmptyState` (`Feedback.tsx:202-203`) wraps itself in `<Card variant="outlined" padding="xl">` with `mx-auto max-w-md`. Parent pages (`GenericMasterManager.tsx`, `vendor/page.tsx`, `vendor/bookings/page.tsx`, `vendor/inbox/page.tsx`, `admin/plans/page.tsx`) also wrap `<EmptyState>` in `<Card variant="outlined" padding="lg">`, producing a narrow nested rounded rectangle floating inside a wide outer card (`admin-master--768px.png`, `1440px.png`).
4. **Hardcoded Arbitrary Values & Raw Visuals Outside Tokens**:
   - `AdminShell.tsx`: `text-[10px]`, `text-[11px]`, `text-[9px]`, `tracking-[0.18em]`, `tracking-[0.13em]`, `h-[68px]`, `h-[calc(100dvh-68px)]`, `w-[3px]`.
   - `VendorPage`: `text-[11px]`, `tracking-[0.16em]`, `text-[10px]`, `!h-9 !px-3 !py-2`, `min-w-[700px]`, `min-w-[760px]`.
   - `globals.css`: Hardcoded hex color overrides + `1.5rem !important` typography overrides in `.admin-command-center` and `.vendor-portal-theme`.
   - `BusinessNavTabs.tsx`: Raw Unicode emoji icons (`🏢`, `📊`, `🏷️`, etc.) instead of `AppIcon`.
   - `admin/reservations/page.tsx`: Hardcoded `'24,000'` fallback currency string (`:81-83`).
5. **WCAG AA Contrast Failures (`< 4.5:1`) in Admin & Vendor Shell CSS (`globals.css`)**:
   - Admin `#ffffff` on `#ed5a22` primary button: **`3.45:1`** (FAIL) -> Fix to `#c94314` (`4.87:1`).
   - Admin `#e85a24` brand text on `#ffffff`: **`3.55:1`** (FAIL) -> Fix to `#c94314` (`4.87:1`).
   - Admin `#918880` tertiary text on `#ffffff`: **`3.48:1`** (FAIL) -> Fix to `#6d655e` (`5.5:1+`).
   - Vendor light `#777a78` tertiary text on `#fffdf8`: **`4.27:1`** (FAIL) -> Fix to `#666967` (`5.3:1+`).
   - *(All 14 theme presets in `tokens.json` pass `>= 4.5:1` AA on surface/text/link/accentOn checks.)*
6. **Sub-44px Interactive Hit Targets**:
   - Desktop & mobile sidebar links (`32px–40px` height), header select/links (`36px`), vendor "Traveler Mode" (`16px` height text link), pagination/filter chips (`32px–36px`), `AdminDashboard` tabs (`42px`).

---

## A2. Backend, BFF & Client API Payload/Query Audit

### Critical Functional & Data Bugs Found in `d:\Split\New\wakeru`

1. **Why `/master/admin/items` & `/master/admin/stats` Return `0` / Empty While Categories Show `19`**:
   - Public `GET /master/categories` & `GET /master/bootstrap` fall back to in-memory constants (`INITIAL_MASTER_CATEGORIES` — 19 categories, `INITIAL_MASTER_ITEMS`) when the Postgres shard has unseeded tables. `server.ts` does **not** run `seedMasterData()`, whereas `MasterRepository.getMasterStats` (`master.repository.ts:442`) and `MasterRepository.listItems` (`master.repository.ts:87`) query `localPrisma` directly with no seed/fallback awareness.
   - **Silently Hidden Inactive Items Bug**: `MasterRepository.listItems` (`master.repository.ts:101`) checks `if (opts?.activeOnly !== false) where.isActive = true`. When `adminListItems` omits `isActive` (`status=all`), `activeOnly` is `undefined`, `undefined !== false` evaluates `true`, silently hiding all inactive items!
   - **UUID Validator Bug**: `listMasterItemsQuerySchema` (`master.validators.ts:52`) requires `masterCategoryId: z.string().uuid().optional()`, rejecting fallback IDs like `cat_amenities` with 400.
   - **Uncapped Full-Table Load**: `MasterRepository.listItems` has **zero pagination / no `take`** and includes full `metadata` JSONB on every row.
2. **Admin Plan Route Shadowing Bug** (`admin-plan.routes.ts:13 vs 16`):
   - `GET /admin/plans/:id` is registered BEFORE `GET /admin/plans/audit-logs`, so `GET /api/v1/admin/plans/audit-logs` casts `"audit-logs"` as a Mongo ObjectId and fails.
3. **Security / PII Leaks & Missing Ownership Checks**:
   - `PATCH /admin/vendors/:id/suspend` (`advertisement.repository.ts:817`) calls `vendorAccount.update` with **no `select`**, returning `passwordHash` in the JSON response!
   - `GET /admin/reviews/reports` (`admin.controller.ts:140`) returns full `BusinessReview` docs including `travelerUserId`, `travelerHash`, `ownerMongoUserId`, AND defaults status to `'PENDING'` whereas `ReviewReport` rows are written lowercase `'pending'`.
   - `GET /vendor/businesses/:businessId/verification`, `GET /vendor/businesses/:businessId/reviews`, and `GET /vendor/services/:serviceId/time-slots` do not enforce `vendorId` ownership against `req.vendorId`.
   - `POST /vendor/payouts/step-up` exists in `wakeru-web/src/api/vendor.ts` / BFF, but must stay verified cleanly in BFF cookie signing without broken upstream expectation.
4. **Heavy Endpoints, Over-Fetching & Waterfalls (Ranked Highest-Impact First)**:
   1. **`AdminDashboardPage` (`GET /admin`) Waterfall**: Fires **10 admin/master API calls** simultaneously (`getBusinesses`, `getMediaQueue`, `getAuditLogs`, `getDemandInsights`, `getVendors`, `getFlags`, `getRegions`, `getCampaigns`, `masterAdminApi.getStats`, `adminApi.getStats`) just for 6 counts + tab counts! Should be **1 lightweight `/admin/overview?view=summary`**.
   2. **`GET /vendor/businesses` & `GET /vendor/dashboard`**: Calls `buildVendorBusinessInclude()` (`advertisement.repository.ts:346-370`) on EVERY business, eagerly loading **all** `media`, **all** `services`, **all** `offers`, and **all** `masterItems` (with nested `MasterItem` + `MasterCategory`) with no `select` and no pagination (`> 20-150 KB+` for real listings). Vendor Hub also fires **7 parallel requests** (`/auth/me`, `/users/preferences`, `/vendor/dashboard`, `/vendor/businesses`, `/vendor/booking-requests?statusGroup=new`, `/vendor/organization`, `/vendor/wallet`) instead of a slim `/vendor/businesses?view=summary&limit=20` + `/vendor/dashboard/summary`!
   3. **`GenericMasterManager` (`GET /admin/master`)**: Eagerly fetches `/master/bootstrap`, `/master/categories`, `/master/admin/stats`, AND uncapped `/master/admin/items` (all items + full `metadata` JSON across all 19 categories). And `MasterGeoPanel` fetches full nested Geo lists instead of paginated/searchable Geo countries -> lazy states -> lazy cities.
   4. **`GET /admin/businesses` & `GET /admin/businesses/:id`**: List returns full `Business` + `BusinessMedia` objects; Detail fetches 7 unbounded nested arrays (`verifications`, `media`, `campaigns`, `services`, `offers`, `masterItems`) at once instead of lazy per-section endpoints.
   5. **`GET /admin/booking-requests` (`limit=100` forced by web)** & `GET /admin/reservations` & `GET /vendor/booking-requests`: Default `limit` is too high or uncapped on admin routes (`getMediaQueue`, `getAuditLogs`, `getReportedReviews`, `getBookingQueue`, `getReservations`), returning heavyweight JSON blobs (`blueprintSnapshot`, `statusHistory`, `priceBreakdown`, `customInputs`) in list responses.
   6. **`GET /vendor/businesses/:id/services`, `/overview`, `/completeness`**: Redundant double-fetch (`getVendorBusinessById` + `listBusinessServices`!) and fetching full `media/services/masterItems` arrays only to count length (`completeness` & `overview`).
   7. **N+1 Queries**: Sequential `for (slot of slots) upsert(...)` in `InventoryHoldService.upsertTimeSlots` (up to 100 queries), and `Promise.all(updates.map(updateMany))` in `reorderBusinessMedia`.
   8. **Missing Postgres & MongoDB Compound Indexes**: Missing `(createdAt)` / `(status, createdAt)` / `(businessId, createdAt)` / `(businessId, status, createdAt)` across `Business`, `BusinessMedia`, `BusinessOffer`, `VendorAuditLog`, `VendorAccount`, `AdCampaign`, `BookingRequest`, `Reservation`, `BusinessReview`, `BusinessLead`, `BusinessService`, `VendorWalletLedger`, `BookingPayment`, `MasterItem`, plus Mongo `Subscription(status, planKey)` & `SubscriptionAuditLog(createdAt: -1)`.

---

## Ranked Execution Priority (Parts B → E)

1. **P0 — Token Density Layer, WCAG AA Shell Contrast Fix & Shared Primitives** (`tokens.json` -> `design-tokens.generated.css`, `AdminShell`, `VendorShell`, `Feedback`/`EmptyState`, `StatCard`/`KpiStrip`, `DataTable`, `FilterSheet`, `Modal`, `PageHeader`, `ScrollableTabs`).
2. **P0 — Backend + BFF LIST/DETAIL/SUMMARY & Bug Fixes** (`wakeru` additive `view=summary` + `fields` allow-list + `limit<=50` + cursor/page pagination + ETag/304 + Postgres/Mongo indexes + Master `isActive` & seeding/fallback visibility + `passwordHash` strip + plan route order + ownership checks; `wakeru-web` BFF & Zod `Summary`/`Detail` contracts).
3. **P0 — Vendor Hub + Admin Master Data (`/vendor`, `/admin/master`)**: Eliminate mobile overflow (`765px -> 0`), eliminate 10-call/7-call waterfalls, lazy-load 7 master tabs + CSV + Audit, fix double-boxed `EmptyState`.
4. **P1 — High-Traffic Admin & Vendor Operations**: `/admin/businesses`, `/admin/vendors`, `/vendor/bookings`, `/vendor/payouts`, `/vendor/organization`, `/vendor/businesses/create`, `/vendor/businesses/[id]/*`.
5. **P1 — Remaining Admin & Vendor Queues**: `/admin` Overview, `/admin/bookings`, `/admin/reservations`, `/admin/demand`, `/admin/reviews/reports`, `/admin/campaigns`, `/admin/media`, `/admin/audit-logs`, `/admin/plans`, `/vendor/account`, `/vendor/inbox/*`.
6. **P2 — Automated Tests, Mobile Lighthouse & Verification Report**.
