# Porting Deviations & Architectural Decisions

This document records every intentional deviation, native conflict resolution, and platform adaptation between `TripSplitNative` (`apps/mobile`, `packages/*`) and `wakeru-web` (Next.js App Router).

## 1. Native API Tree Disagreements (Resolved in Favor of Live Screen Callers)

Where `apps/mobile/src/services/api/*` (screen-level API tree) and `apps/mobile/src/core/api/services/*` disagree, `wakeru-web` implements the contract called by the live native screens (`services/api/*`), matching `docs/porting/api-contract.md`:

| Area | Screen-Level (`services/api/*`) | Core Tree (`core/api/services/*`) | Web Decision |
|---|---|---|---|
| Forgot password | `POST /auth/send-password-reset` `{ email }` | `POST /auth/forgot-password` `{ email }` | Use `POST /auth/send-password-reset` (canonical screen caller). |
| Clear all notifications | `DELETE /notifications/clear-all` | `DELETE /notifications` | Use `DELETE /notifications/clear-all`. |
| Admin broadcast | `POST /notifications/admin/broadcast-update` `{ version?, title?, message?, link, forceUpdate? }` | `{ password, link }` | Use `{ version?, title?, message?, link, forceUpdate? }` matching `AdminBroadcastModal.tsx`. |
| Transport update | `PATCH /trips/{tripId}/plan/transport/{transportId}` | Missing | Include `PATCH /trips/{tripId}/plan/transport/{transportId}`. |
| Trip invite lookup | `GET /trips/join/{inviteCode}` + `POST /trips/join/{inviteCode}` | `POST` only | Support both `GET` preview and `POST` join. |
| Finance overview & lending | `GET /finance/overview` and `/finance/lending/*` | Missing | Include overview & lending endpoints called by `useFinance.ts`. |
| Invitations sent & cancel | `GET /invitations/sent`, `DELETE /invitations/{id}` | Missing | Include sent & cancel endpoints called by `useInvitations.ts`. |
| Settlement revert | `POST /settlements/trip/{tripId}/transactions/{transactionId}/revert` | Missing | Include revert endpoint called by `useSettlements.ts`. |
| Auth login / refresh normalization | Nested `{ data: { user, tokens } }` | Root or nested `{ user, tokens }` | BFF normalizes both root and `data`-nested shapes while omitting raw JWTs from browser JSON. |

## 2. Web Platform Adaptations & Security Boundaries

- **Session & Token Storage**: Native stores JWT tokens in Keychain/EncryptedStorage (`SecureStorage`). On web, storing bearer tokens in `localStorage` is prohibited for XSS safety; `wakeru-web` stores `accessToken`, `refreshToken`, `vendorToken`, and step-up HMAC tokens exclusively in `HttpOnly`, `SameSite=Lax` cookies managed by the Next.js BFF (`/api/v1/*`). Non-sensitive preferences (theme, card style, wallpaper position, region code, wishlist IDs) persist in `localStorage` / non-sensitive cookies.
- **Identity Separation (`_id` vs `firebaseUid`)**: Maintained strictly as separate fields (`user._id` / `user.id` for Wakeru backend endpoints and React Query keys; `user.firebaseUid` strictly for Firebase Auth identity checks).
- **Navigation Mapping**: React Navigation stack/tabs are mapped to Next.js App Router route groups (`(guest)` / `(auth)`, `(traveler)`, `(vendor)`, `(admin)`, `(dev)`), preserving screen semantics and query/path parameters from `route-mapper.ts` and `types.ts`.
- **Responsive Navigation Chrome**: `Platform.OS === 'web'` checks in `AuthenticatedNavigator.tsx` are replaced with CSS media queries + Tailwind breakpoints + responsive viewport hooks (mobile floating bottom tab bar below `md`, collapsible desktop sidebar at `md` and above).
- **Modals & Bottom Sheets**: `@gorhom/bottom-sheet` and RN `Modal` are replaced by accessible native HTML `<dialog>` (`showModal()`) styled as a bottom sheet on mobile viewports and centered dialog on desktop viewports, with `overscroll-behavior: contain` and `Esc`/backdrop dismissal.
- **File & Image Pickers**: `react-native-image-picker` / `expo-image-picker` are replaced by `<input type="file" accept="image/*" />` with native size/MIME validation (`10MB`, `image/jpeg`, `image/png`, `image/heic`, `image/webp`).
- **Share**: `react-native-share` / `expo-sharing` are replaced by Web Share API (`navigator.share`) with clipboard copy fallback (`navigator.clipboard.writeText`).
- **Maps**: `WebView`-hosted Leaflet in `LeafletMap.tsx` is replaced by client-only dynamic `react-leaflet` / `leaflet` + `leaflet.markercluster` (`ssr: false`), keeping the exact same Voyager/Dark/Satellite layers, Photon geocoding (`photon.komoot.io`), and OSRM routing (`router.project-osrm.org`).
- **Animations**: `react-native-reanimated` springs and entering animations are ported to `framer-motion` using design-token durations/easings and `prefers-reduced-motion` support.
- **Lists**: `@shopify/flash-list` is ported using `@tanstack/react-virtual` for long lists.
- **Charts**: `SimpleBarChart` and `SimpleDonut` are ported as accessible SVG/HTML charts themed by CSS custom properties (`var(--token-*)`) with `<figure>`/`<figcaption>` semantics.
- **Native-Only Capabilities (Intentionally Omitted)**:
  - **Biometric App Lock (`src/services/biometrics/biometricAuth.ts`, `useBiometricLock.ts`, `BiometricLockOverlay.tsx`)**: Hardware FaceID/TouchID/Keychain biometric unlock is mobile-native only; web relies on standard session cookies, 2FA, and password re-authentication.
  - **Haptics (`src/utils/haptics.ts`, `src/shared/utils/haptics.ts`)**: Mobile haptic feedback has no reliable cross-browser web equivalent; omitted (no-op).
  - **Home Screen Widgets (`src/widgets/`, `src/services/widget/widgetService.ts`, `src/native/widgets/`)**: iOS WidgetKit / Android AppWidgets are mobile-native only; omitted.
  - **Background Tasks & Local SQLite/MMKV Sync (`op-sqlite`, `syncEngine.ts`, `offlineVoucherVault.ts`)**: Web uses React Query caching + standard online API calls; offline SQLite sync engine is omitted and flagged as a future PWA/IndexedDB follow-up if offline mode is needed.
  - **Push Notifications (`@notifee/react-native`, `@react-native-firebase/messaging`, `PushService.ts`)**: Mobile FCM/Notifee local/push notifications are omitted on web pending VAPID/Web Push backend support; in-app notification polling via React Query (`/notifications`, `/notifications/unread-count`) provides live updates.
  - **AdMob (`admob.service.ts`)**: Native AdMob SDK slots are omitted on web (or deferred to web ad slots if configured).
  - **Google Play / Apple Store App Review & Native Print/ViewShot (`react-native-print`, `react-native-view-shot`, `react-native-html-to-pdf`)**: Replaced with browser print (`window.print()`) and JSON/CSV download exports where applicable.

## 3. Existing `wakeru-web` Routes Without Direct Native Counterpart

The prior `wakeru-web` scaffold contained routes/files that differ from or supplement native routes:
- `/` (Marketing `LandingPage` when unauthenticated vs Traveler Home when authenticated): Kept as public marketing landing page for guests, redirecting or rendering Traveler Home when authenticated — matching native `TripSplitLandingScreen` / `Home` split.
- `/saved`: Existing saved/wishlist page mapped to native wishlist store (`useWishlistStore`).
- `/vendor/businesses/[id]/*` sub-routes (`analytics`, `availability`, `bookings`, `campaigns`, `inbox`, `leads`, `media`, `offers`, `overview`, `reservations`, `reviews`, `services`): Native implements these as tabs inside `VendorBusinessManage` (`/vendor/business/[id]`). Web keeps both the unified tabbed `VendorBusinessManage` view and deep-link redirects/sub-routes so existing links do not break.
- `/admin/*` sub-routes (`audit-logs`, `bookings`, `campaigns`, `demand`, `media`, `reservations`, `reviews/reports`, `vendors`): Native exposes `AdminBusinesses` (with internal tabs for businesses, media, review reports, vendors, bookings, etc.) and `AdminPlans` / `AdminPlanDetail`. Web implements the full native `AdminBusinesses` tabbed console + `AdminPlans` + `AdminPlanDetail` and links the existing `/admin/*` sub-routes cleanly to those views.
- `/dev/logs` & `/dev/tokens`: Dev-only routes (`NODE_ENV !== 'production'`, returning `notFound()` in production).
