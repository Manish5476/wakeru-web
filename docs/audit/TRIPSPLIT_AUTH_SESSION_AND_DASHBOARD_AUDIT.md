# TripSplit / Wakeru Web — Authentication, Session Security, Navigation & UX Audit

**Repository:** `d:\Split\New\wakeru-web` (Next.js 16.3.8 App Router Web / PWA)  
**Overall Verdict:** `PARTIAL` (Web / PWA security, session isolation, landing visibility, header cleanup, and core UX flows implemented and verified with automated tests; native Android build & physical Android device testing remain outside the scope of this web repository.)

---

## 1. Executive Summary

A full investigation of `wakeru-web` uncovered critical authentication/session isolation gaps, a stale-cookie redirect loop on session expiry, a fixed-navbar overlap clipping the landing Hero badge, duplicated header/mode-switch controls, a stacked trip card layout consuming excessive vertical dashboard space, legacy invalid CSS tokens on expenses, and fabricated pitch/traction metrics paired with brown/warm-beige default accents on the public landing page.

All identified issues within `wakeru-web` have been resolved and verified end-to-end against `next build` (`typecheck`, `eslint`, `stylelint`, 57/57 Node unit tests, and 11/11 Playwright E2E scenarios).

---

## 2. Severity-Classified Findings & Fixes

### 2.1 `[CRITICAL]` Logout Teardown & Multi-User Data Isolation

- **Root Causes Identified:**
  1. `AuthContext` did not cancel in-flight queries or clear React Query cache on logout or account switch (`useTrips` had `staleTime: Infinity`).
  2. No async epoch guard (`authEpochRef`) or active-user boundary guard (`lastUserIdRef`) prevented stale background fetches from re-hydrating prior-user state after logout/switch.
  3. User-scoped browser storage keys (`wakeru:voucher_bookings_v1`, `wakeru:vouchers_v1`, `wakeru_saved_venues_v1`, `wakeru_wishlist_ids_v1`, `dismiss_onboarding`, `crew_invited`, `balances_checked`, `wakeru_community_*`, `wakeru_pending_receipt`) and Service Worker cached `/api/` responses persisted across logouts.
- **Fixes Implemented:**
  - Added [`src/lib/sessionCleanup.ts`](file:///d:/Split/New/wakeru-web/src/lib/sessionCleanup.ts) (`clearClientSessionData`) to wipe user-scoped `localStorage`/`sessionStorage` keys and dispatch `WAKERU_LOGOUT` to the active Service Worker (`public/sw.js`).
  - Updated [`src/stores/wishlist.store.ts`](file:///d:/Split/New/wakeru-web/src/stores/wishlist.store.ts) with `clearFavorites()`.
  - Updated [`src/features/auth/AuthContext.tsx`](file:///d:/Split/New/wakeru-web/src/features/auth/AuthContext.tsx) with `authEpochRef`, `lastUserIdRef`, `queryClient.cancelQueries()` + `queryClient.clear()`, `cancelThemePreferenceSync()`, `clearClientSessionData()`, and `subscribeSessionExpired` cleanup.
  - Updated [`src/hooks/useAuth.ts`](file:///d:/Split/New/wakeru-web/src/hooks/useAuth.ts) (`useDeleteAccount`) and [`src/hooks/useTrips.ts`](file:///d:/Split/New/wakeru-web/src/hooks/useTrips.ts) (`enabled: isInitialized && isAuthenticated`).

### 2.2 `[CRITICAL]` Expired Session Redirect Loop & Protected Route Guards

- **Root Causes Identified:**
  1. When an access token expired and `/api/v1/auth/refresh-token` failed (`401`/`403`), `apiClient` threw without notifying `AuthContext`.
  2. Client-side `(traveler)/layout.tsx` and `RoleGuard.tsx` redirected to `/login` without `?force=1`. If an invalid/expired `wakeru_access_token` or `wakeru_refresh_token` cookie remained in the browser, [`src/middleware.ts`](file:///d:/Split/New/wakeru-web/src/middleware.ts) saw `hasSessionCookie(request) === true` on `/login` and bounced the user back to `/dashboard` in an infinite `Verifying session...` loop.
  3. `(traveler)/layout.tsx` lacked a client-side `pageshow` (`event.persisted`) bfcache revalidation hook, and `RoleGuard` rendered an unauthenticated "Return to Traveler Hub" button.
  4. `GET /api/v1/auth/me` returned `401` when only a `refreshToken` cookie existed instead of attempting server-side `refreshSessionTokens`.
- **Fixes Implemented:**
  - Updated [`src/api/client.ts`](file:///d:/Split/New/wakeru-web/src/api/client.ts) (`setLogoutInFlight`, `subscribeSessionExpired`, `emitSessionExpired` on unrecoverable `401`).
  - Updated [`src/app/api/v1/auth/refresh-token/route.ts`](file:///d:/Split/New/wakeru-web/src/app/api/v1/auth/refresh-token/route.ts) to clear all session cookies on `401` and `403`.
  - Updated [`src/app/api/v1/auth/me/route.ts`](file:///d:/Split/New/wakeru-web/src/app/api/v1/auth/me/route.ts) to restore via `refreshSessionTokens`, clear cookies on invalid refresh, and send `Cache-Control: no-store, no-cache, must-revalidate, private`.
  - Updated [`src/app/(traveler)/layout.tsx`](file:///d:/Split/New/wakeru-web/src/app/(traveler)/layout.tsx) and [`src/features/auth/RoleGuard.tsx`](file:///d:/Split/New/wakeru-web/src/features/auth/RoleGuard.tsx) to redirect unauthenticated users with `/login?force=1` (preventing middleware bounce) and revalidate sessions on `pageshow` bfcache restore.

### 2.3 `[HIGH]` Landing Hero Clipping, Theme Wash & Fake Pitch Metrics

- **Root Causes Identified:**
  1. `Hero.tsx` used top padding `pt-8 lg:pt-12` (`32px`/`48px`), causing `"Boarding · Group travel, sorted"` to render behind fixed `Nav.tsx` (`84px`). Hero headline/badge also started at `opacity: 0` behind `IntersectionObserver` until tick.
  2. `.landing-page` inherited `cream` (`#f5edde`), `cream-2` (`#ece1cb`), `paper` (`#fcf8ee`), and `DEFAULT_LANDING_ACCENT = 'brown'` (`#946244`), giving the landing page a warm tan/brown tone instead of crisp white.
  3. Multiple landing components displayed fabricated traction figures, partner/vendor counts (`1,247`, `892`, `₹4.82Cr GMV`), fake review counts (`(142)`, `(412)`), and fabricated quotes (`Aarav`, `Sarah`, `Daniel` with `Verified trip` stamps).
- **Fixes Implemented:**
  - Updated [`src/landing/components/Hero.tsx`](file:///d:/Split/New/wakeru-web/src/landing/components/Hero.tsx) (`pt-24 sm:pt-28 lg:pt-28`, `min-h-[100dvh]`, immediate `Hero` visibility without hidden first-paint mask, pure light white backdrop overlay) and [`src/landing/lib/ui.tsx`](file:///d:/Split/New/wakeru-web/src/landing/lib/ui.tsx) (`immediate` prop).
  - Updated [`src/features/appearance/landingAccents.ts`](file:///d:/Split/New/wakeru-web/src/features/appearance/landingAccents.ts) and [`src/app/globals.css`](file:///d:/Split/New/wakeru-web/src/app/globals.css) to remove warm brown defaults, set `Fresh Teal` (`#087f70`) as default accent, and override `.landing-page` surfaces to crisp `#ffffff` / `#f8fafc` / `#0f172a`.
  - Audited and replaced fabricated metrics/testimonials/bookings in [`src/landing/components/Sections1.tsx`](file:///d:/Split/New/wakeru-web/src/landing/components/Sections1.tsx) through [`src/landing/components/Sections9.tsx`](file:///d:/Split/New/wakeru-web/src/landing/components/Sections9.tsx) with honest workflow explanations and clearly scoped interactive previews, and fixed the broken dark chat card contrast in `WhatsAppSettlement`.

### 2.4 `[HIGH]` Header Prioritization, Mode Switcher & Horizontal Trip Carousel

- **Root Causes Identified:**
  1. `PwaInstallButton` occupied primary top header space across desktop and mobile shells, and `ModeSwitch` was duplicated in `GlobalHeader`, `AppSidebar`, and `DashboardClient`.
  2. Multi-trip dashboards stacked full cards vertically, consuming excessive vertical space.
  3. `SegmentedControl.tsx` called `activeEl.scrollIntoView()` on mount causing unintended vertical auto-scrolling; unlayered `p, li { text-wrap: pretty; }` in `globals.css` overrode Tailwind `.truncate`.
- **Fixes Implemented:**
  - Updated [`src/design-system/components/GlobalHeader.tsx`](file:///d:/Split/New/wakeru-web/src/design-system/components/GlobalHeader.tsx), [`src/design-system/components/AppSidebar.tsx`](file:///d:/Split/New/wakeru-web/src/design-system/components/AppSidebar.tsx), [`src/features/vendor/VendorShell.tsx`](file:///d:/Split/New/wakeru-web/src/features/vendor/VendorShell.tsx), and [`src/app/(traveler)/profile/ProfileClient.tsx`](file:///d:/Split/New/wakeru-web/src/app/(traveler)/profile/ProfileClient.tsx) to relocate PWA Install to sidebar/profile/more sheet and consolidate workspace mode switching cleanly.
  - Created [`src/components/dashboard/TripCarousel.tsx`](file:///d:/Split/New/wakeru-web/src/components/dashboard/TripCarousel.tsx) supporting 0-trip empty CTA, 1-trip standalone card, and 2+ horizontal scroll-snap carousel with next-card peek, prev/next buttons, and pagination dots.
  - Updated [`src/design-system/components/SegmentedControl.tsx`](file:///d:/Split/New/wakeru-web/src/design-system/components/SegmentedControl.tsx) (horizontal-only `scrollLeft` centering + contrast tokens) and wrapped `h1/h2/h3/p/li` base typography rules inside `@layer base` in `src/app/globals.css`.

### 2.5 `[MEDIUM]` Dashboard, Trips, Expenses & Explore Local Redesign

- **Fixes Implemented (Token-Driven Across All 14 Presets):**
  - Dashboard & Artwork: [`src/components/dashboard/DashboardArtwork.tsx`](file:///d:/Split/New/wakeru-web/src/components/dashboard/DashboardArtwork.tsx), [`src/design-system/components/ExecutiveBalanceCard.tsx`](file:///d:/Split/New/wakeru-web/src/design-system/components/ExecutiveBalanceCard.tsx), [`src/components/dashboard/MoneyOverviewWidget.tsx`](file:///d:/Split/New/wakeru-web/src/components/dashboard/MoneyOverviewWidget.tsx), [`src/app/(traveler)/dashboard/DashboardClient.tsx`](file:///d:/Split/New/wakeru-web/src/app/(traveler)/dashboard/DashboardClient.tsx).
  - Trips: [`src/app/(traveler)/trips/TripsTabClient.tsx`](file:///d:/Split/New/wakeru-web/src/app/(traveler)/trips/TripsTabClient.tsx).
  - Expenses & Details (remediated legacy undefined CSS tokens `--token-semantic-colors-border-light` / `--token-semantic-colors-positive` / `--token-semantic-colors-negative` etc.): [`src/design-system/components/TransactionTimeline.tsx`](file:///d:/Split/New/wakeru-web/src/design-system/components/TransactionTimeline.tsx), [`src/app/(traveler)/trips/[id]/TripExpenseTimeline.tsx`](file:///d:/Split/New/wakeru-web/src/app/(traveler)/trips/[id]/TripExpenseTimeline.tsx), [`src/app/(traveler)/expenses/ExpensesTabClient.tsx`](file:///d:/Split/New/wakeru-web/src/app/(traveler)/expenses/ExpensesTabClient.tsx), [`src/app/(traveler)/expenses/[id]/ExpenseDetailsClient.tsx`](file:///d:/Split/New/wakeru-web/src/app/(traveler)/expenses/[id]/ExpenseDetailsClient.tsx).
  - Explore Local (`/discover`): [`src/app/(traveler)/discover/client-page.tsx`](file:///d:/Split/New/wakeru-web/src/app/(traveler)/discover/client-page.tsx) (clean palm-coast hero, aligned date/traveler/split inputs, mobile circular category tiles, discrete desktop pill chips with horizontal scroll controls, `shield-check` verified toggle, atmospheric empty state with `Clear Filters` / `Refresh Nearby`, and `Business` typed cover image/pricing rendering).

---

## 3. Automated Verification Results (Observed After Final Edit)

| Check / Suite | Command | Scope & Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | Passed (exit `0`, zero errors) |
| ESLint | `npm run lint` | Passed (exit `0`, zero errors/warnings) |
| Stylelint | `npm run stylelint` | Passed (exit `0`) |
| Unit Tests | `npm run test` (`node --experimental-strip-types --test tests/unit/*.test.ts`) | **57 / 57 passed**, 0 failed |
| Production Build | `npm run build` (`next build`) | Passed (exit `0`, compiled & generated `91/91` static pages alongside dynamic routes) |
| Playwright E2E | `npx playwright test tests/auth-dashboard-audit.spec.ts tests/smoke-ported.spec.ts --workers=2 --reporter=list` against `next start` | **11 / 11 passed** (8.9s), covering: Landing hero non-clipping, User A -> logout -> back-nav/storage isolation -> User B, expired access + failed refresh -> `/login` redirect, Header & `TripCarousel`, Trips UI, Expenses & Details UI, Explore Local `/discover` UI + filters, Guest smoke, Route guard redirect, All 14 design token presets, and Health/dev-logs probe |

---

## 4. Scope Boundaries & Remaining Native Work (`PARTIAL`)

1. **Native Android / React Native Parity:** This workspace (`wakeru-web`) contains only the Next.js web application. SafeAreaProvider, Android hardware back button handling across native React Navigation stacks, `AsyncStorage` / `SecureStore` native teardown, and physical Android screen matrix verification could not be executed here and must be audited in the separate mobile native repository.
2. **Mocked Backend Routes in Playwright Audit Suite:** `tests/auth-dashboard-audit.spec.ts` stubs `/api/v1/**` responses in Chromium to deterministically simulate expired tokens, failed refresh responses, multi-user session switches, and 0–3 trip counts. Live upstream integration verification relies on the backend contract & reachability checks in `tests/unit/backend-integration.test.ts` and `tests/unit/wakeru-web-integration.test.ts` (included in the 57/57 passing unit suite).
