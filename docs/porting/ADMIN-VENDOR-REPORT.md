# Admin & Vendor Redesign + API Re-Architecture Verification Report

**Date:** 2026-12-05  
**Scope:** All Admin routes (`src/app/(admin)/*`), Vendor routes (`src/app/(vendor)/*`), shared shells (`AdminShell`, `VendorShell`, `BusinessNavTabs`, `CompactShellPrimitives`), Design Tokens (`src/design-system/tokens/tokens.json`), BFF proxy (`src/app/api/v1/**`), and Backend APIs (`d:\Split\New\wakeru`).  
**Baseline Audit:** [ADMIN-VENDOR-AUDIT.md](file:///d:/Split/New/wakeru-web/docs/porting/ADMIN-VENDOR-AUDIT.md)  
**Screenshots:** [docs/porting/screens/before/](file:///d:/Split/New/wakeru-web/docs/porting/screens/before/) (`41` views) · [docs/porting/screens/after/](file:///d:/Split/New/wakeru-web/docs/porting/screens/after/) (`55` views)  
**Raw Metrics:** [_metrics-before.json](file:///d:/Split/New/wakeru-web/docs/porting/screens/before/_metrics-before.json) · [_metrics-after.json](file:///d:/Split/New/wakeru-web/docs/porting/screens/after/_metrics-after.json)

---

## 1. Before vs After Measured UI & Network Metrics

Measured against optimized `next start -p 3100` production builds with Chromium Playwright (`pageErrors === 0`, `console.error` check, interactive filter sheet `Escape` test).

| Route | Width (`px`) | Horizontal Overflow (Before → After) | `scrollWidth` (Before → After) | Header Height (Before → After) | Sidebar Width (Before → After) | `<44px` Targets (Before → After) | Mount API Calls (Before → After) | After First-Screen JSON (gzip) |
|---|---|---|---|---|---|---|---|---|
| `/vendor` | `360–600` | **YES → NO** | `765px → 360–600px` | `49px → 48px` | `0 → 0` | `4 → 0` | `7 → 7` | `1.7 KB` |
| `/vendor` | `768` | **YES → NO** | `1029px → 768px` | `147px → 65px` | `256px → 220px` | `11 → 0` | `7 → 7` | `1.7 KB` |
| `/vendor` | `1024–1440` | **YES @1024 → NO** | `1029/1440px → 1024/1440px` | `70px → 68–69px` | `256px → 220px` | `11 → 0` | `7 → 7` | `1.7 KB` |
| `/vendor/bookings` | `360, 412` | **YES → NO** | `694px → 360, 412px` | `49px → 48px` | `0 → 0` | `4 → 0` | `3 → 3` | `0.7 KB` |
| `/vendor/bookings` | `768` | **YES → NO** | `958px → 768px` | `0 → 65px` | `256px → 220px` | `11 → 0` | `3 → 3` | `0.7 KB` |
| `/vendor/payouts` | `360–1440` | `NO → NO` | `= innerWidth` | `49px → 48px` (`360px`) | `256px → 220px` | `9–16 → 0` | `6 → 6` | `0.8 KB` |
| `/vendor/organization` | `360–1440` | `NO → NO` | `= innerWidth` | `49px → 48px` (`360px`) | `256px → 220px` | `8–15 → 0` | `3 → 3` | `0.5 KB` |
| `/vendor/businesses/create` | `360–1440` | `NO → NO` | `= innerWidth` | `49px → 48px` (`360px`) | `256px → 220px` | `13–20 → 0` | `5 → 5` | `1.0 KB` |
| `/vendor/inbox` | `360, 1440` | `— → NO` | `360, 1440px` | `48 / 69px` | `0 / 220px` | `0` | `4` | `0.9 KB` |
| `/admin` (Overview) | `360, 412, 768, 1440` | `NO → NO` | `= innerWidth` | `68px → 48–50px` | `256px → 220px` | `15–29 → 0` | **`12 → 3`** | **`0.5 KB`** *(was `2.2 KB`)* |
| `/admin/master` | `360–1440` | `NO → NO` | `= innerWidth` | `68px → 48–50px` | `256px → 220px` | `5–18 → 0` | `6 → 6` | `1.8 KB` |
| `/admin/businesses` | `360, 412, 768, 1440` | `NO → NO` | `= innerWidth` | `68px → 48–50px` | `256px → 220px` | `4–18 → 0` | `5 → 4` | `1.0 KB` *(lazy tabs)* |
| `/admin/vendors` | `360, 768, 1440` | `NO → NO` | `= innerWidth` | `68px → 48–50px` | `256px → 220px` | `3–17 → 0` | `3 → 4` | `0.8 KB` |
| `/admin/bookings` | `360, 768, 1440` | `NO → NO` | `= innerWidth` | `68px → 48–50px` | `256px → 220px` | `10–24 → 0` | `3 → 4` | `0.9 KB` |
| `/admin/reservations` | `360, 1440` | `— → NO` | `360, 1440px` | `48 / 50px` | `0 / 220px` | `0` | `3` | `0.6 KB` |
| `/admin/campaigns` | `360, 1440` | `— → NO` | `360, 1440px` | `48 / 50px` | `0 / 220px` | `0` | `3` | `0.5 KB` |
| `/admin/reviews/reports` | `360, 1440` | `— → NO` | `360, 1440px` | `48 / 50px` | `0 / 220px` | `0` | `3` | `0.3 KB` |
| `/admin/media` | `360, 1440` | `— → NO` | `360, 1440px` | `48 / 50px` | `0 / 220px` | `0` | `3` | `0.3 KB` |
| `/admin/audit-logs` | `360, 1440` | `— → NO` | `360, 1440px` | `48 / 50px` | `0 / 220px` | `0` | `3` | `0.5 KB` |
| `/admin/plans` | `360, 1440` | `— → NO` | `360, 1440px` | `48 / 50px` | `0 / 220px` | `0` | `6` | `0.6 KB` |

*(Note: Mobile Lighthouse CLI is not installed in the workspace environment and no third-party dependency was added; performance and accessibility checks were verified via Chromium Playwright timing, zero-overflow checks, `>= 44px` hit-target scans across all 55 views, WCAG AA token contrast checks, and `payload-budgets.test.ts` assertions.)*

---

## 2. Design System & Responsive UI Summary (Parts B & D)

1. **Tokenized Density & Contrast (`tokens.json`, `generate-design-tokens.mjs`, `globals.css`)**:
   - Added `[data-density="compact"]` & `[data-density="comfortable"]`, fluid `clamp()` typography/spacing tokens, and WCAG AA shell tokens (`#c94314` terracotta primary brand/CTA at `>= 4.5:1`, `#6d655e` & `#646967` accessible muted copy).
   - Removed all hardcoded CSS color/font overrides from `.admin-command-center` and `.vendor-portal-theme` in `src/app/globals.css`.
2. **Android-First Primitives (`CompactShellPrimitives.tsx`, `Feedback.tsx`, `StatCard.tsx`, `SegmentedControl.tsx`, `Input.tsx`, `PhoneInput.tsx`, `Modal.tsx`)**:
   - Created `PageHeader`, `KpiStrip`, `ChipFilterStrip`, `FilterBar` (collapses filters into a swipe-handle mobile `Modal variant="sheet"` below `768px`), and `ResponsiveDataView` (compact `<768px` mobile card-rows + `>=768px` table with virtualized body above 50 rows).
   - Eliminated double-boxed `<Card><EmptyState /></Card>` nesting via `EmptyState` `contained={false}` & `compact` mode.
   - Enforced `>= 44px` interactive touch targets (`--token-semantic-sizes-touch-target-min`) across mobile bottom nav tabs, filter chips, tabs, checkboxes, switches, `<select>`, and search/text inputs.
3. **Rebuilt Shells (`AdminShell.tsx`, `VendorShell.tsx`, `BusinessNavTabs.tsx`)**:
   - Collapsible `220px`/`64px` desktop sidebar, `48–50px` header, 5-item Android sticky bottom navigation with "More" sheet drawer, and `AppIcon` icons replacing emojis.
4. **Hardcoded Value & Confirm Dialog Cleanups**:
   - Removed hardcoded `'24,000'` fallback in [admin/reservations/page.tsx](file:///d:/Split/New/wakeru-web/src/app/(admin)/admin/reservations/page.tsx) and hardcoded campaign fallback in [admin/campaigns/page.tsx](file:///d:/Split/New/wakeru-web/src/app/(admin)/admin/campaigns/page.tsx).
   - Replaced native `window.confirm` with `showConfirmDialog` in [admin/vendors/page.tsx](file:///d:/Split/New/wakeru-web/src/app/(admin)/admin/vendors/page.tsx) and [admin/reviews/reports/page.tsx](file:///d:/Split/New/wakeru-web/src/app/(admin)/admin/reviews/reports/page.tsx).

---

## 3. Backend, BFF & Client API Architecture Summary (Part C)

1. **Additive LIST / DETAIL / SUMMARY Endpoints (`d:\Split\New\wakeru`)**:
   - Added shared `listQuery.utils.ts` (`parseListPagination` default `20` / hard cap `50`, `buildPaginationMeta` with `hasMore`, `resolveAllowedFields`, `sendJsonWithEtag` for `304 Not Modified`).
   - Added `GET /admin/overview`, `GET /admin/businesses/:id/:section` (`media|services|offers|verifications|campaigns`), `GET /vendor/dashboard/summary`, `GET /master/admin/items/:id`, `POST /master/admin/sync-defaults`, and `?view=summary` projections on businesses, bookings, reservations, campaigns, media, and master items (`TripSplitNative` backwards-compatibility preserved).
2. **Backend Security, Query & Cache Fixes**:
   - Fixed `MasterRepository.listItems` `isActive` filter bug when `activeOnly` is omitted, relaxed non-UUID `masterCategoryId`, and fixed `masterDataCache.invalidate()` matching region-prefixed cache keys (`IN:categories...`).
   - Fixed Express route shadowing (`/plans/audit-logs` registered before `/plans/:id`).
   - Redacted `passwordHash` from `adminSuspendVendor` update selection; stripped traveler PII from `getReportedReviews` + case-insensitive status normalization; enforced vendor ownership on `getBusinessVerification` and `getVendorServiceTimeSlots`.
   - Eliminated redundant over-fetches in `listVendorServices`, `getBusinessOverview`, and `GetBusinessCompletenessUseCase`; wrapped N+1 loops (`upsertTimeSlots`, `reorderBusinessMedia`) in `$transaction`.
   - Added compound Postgres indexes (`prisma/local.schema.prisma`) and Mongoose indexes (`subscription.schema.ts`, `audit-log.schema.ts`).
3. **Web BFF & Hooks (`wakeru-web`)**:
   - Forwarded `If-None-Match` / `ETag` / `Cache-Control` and `304` handling in `wakeruApiClient.ts`.
   - Updated Zod summary schemas (`BusinessSummarySchema`, `MasterItemSummarySchema`, `AdminOverviewSchema`, `VendorDashboardSummarySchema`) and React Query hooks (`keepPreviousData`, `AbortSignal`, lazy per-tab queries).
   - Verified payload budgets cleanly in [tests/unit/payload-budgets.test.ts](file:///d:/Split/New/wakeru-web/tests/unit/payload-budgets.test.ts).
