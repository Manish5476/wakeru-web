# Wakeru – Global Decorative Background Pattern System

## 1. Feature Overview

The Global Decorative Background Pattern System adds subtle, theme-aware vector and gradient artwork (`geometric-orbit`) across supported Wakeru Web surfaces while preserving readability, layout stability, and user control.

- **Default Behavior:** Disabled (`enabled: false`) for all new accounts, unauthenticated sessions, and existing accounts that do not yet have a stored pattern preference.
- **Control Location:** **Appearance Studio** (`/(traveler)/appearance`) under **Background Patterns → Decorative Background Patterns**.
- **Persistence:** Stored per authenticated user in MongoDB via `PUT /api/v1/users/preferences` (`preferences.appearance.backgroundPattern`) and returned on session/preference fetches (`GET /api/v1/users/preferences`, `GET /api/v1/auth/me`, `GET /api/v1/users/profile`).

## 2. Pattern Architecture (`wakeru-web`)

Centralized in `src/components/background-patterns/`:

- [PatternConfig.ts](../../src/components/background-patterns/PatternConfig.ts): Defines `BackgroundPatternPreferences` (`{ enabled: boolean; style: 'geometric-orbit' }`), `PatternSurfaceVariant` (`'canvas' | 'hero' | 'card' | 'empty' | 'header' | 'section'`), `PatternPlacement`, `PatternDensity`, `DEFAULT_BACKGROUND_PATTERN`, `BACKGROUND_PATTERN_STYLES`, and `normalizeBackgroundPattern()`.
- [PatternTokens.ts](../../src/components/background-patterns/PatternTokens.ts): Maps CSS pattern variables (`--pattern-*`) and per-variant opacity scaling (`PATTERN_VARIANT_SCALES`) cleanly without hardcoded color values.
- [PatternDefinitions.tsx](../../src/components/background-patterns/PatternDefinitions.tsx): Reusable SVG `<defs>` (`ambientGlow`, `coreRadial`, `midRadial`, `orbitStroke`, `rayStroke`) keyed by `useId()` to avoid ID collisions across multiple mounted surfaces.
- [BackgroundPattern.tsx](../../src/components/background-patterns/BackgroundPattern.tsx): Renders the lightweight, static SVG + radial gradient `geometric-orbit` compositions (`canvas`, `hero`, `card`, `header`, `section`, `empty`). Marks decorative layers `aria-hidden="true"`, `pointer-events-none`, and `select-none`, gates SSR hydration via `useSyncExternalStore`, and simplifies dense detail lines on smaller viewports.
- [PatternSurface.tsx](../../src/components/background-patterns/PatternSurface.tsx): Wrapper container using `relative isolate overflow-hidden` so decorative artwork clips cleanly to rounded borders, never intercepts clicks, and introduces zero stacking-context conflicts.
- [BackgroundPatternProvider.tsx](../../src/components/background-patterns/BackgroundPatternProvider.tsx): Exposes `useBackgroundPattern()` scoped to the authenticated user inside `<AuthProvider>`, wiring optimistic toggles and rollback via `useUpdateBackgroundPatternPreference()`.
- [index.ts](../../src/components/background-patterns/index.ts): Barrel export for the pattern design system.

## 3. Appearance Settings Integration

Added [BackgroundPatternSettingsSection.tsx](../../src/features/appearance/BackgroundPatternSettingsSection.tsx) into [AppearanceClient.tsx](../../src/app/(traveler)/appearance/AppearanceClient.tsx):

- **Section Heading:** `Background Patterns`
- **Subtitle:** `"Add subtle decorative patterns and geometric elements throughout your Wakeru experience."`
- **Primary Control:** Accessible `<Switch>` labeled `Decorative Background Patterns`.
- **Feedback & Preview:** Live theme-aware preview card updating immediately without full page reload, status badge (`Enabled` / `Disabled`), saving indicator (`Saving…`), and error alert with retry when backend persistence fails (automatically rolling back optimistic UI changes).

## 4. Backend Preference Structure (`wakeru`)

Stored under `user.preferences.appearance.backgroundPattern`:

```json
{
  "appearance": {
    "backgroundPattern": {
      "enabled": false,
      "style": "geometric-orbit"
    }
  }
}
```

### Backend Changes (`d:\Split\New\wakeru`)

- [user.schema.ts](../../../wakeru/src/modules/auth/infrastructure/persistence/user.schema.ts): Added `IBackgroundPatternPreferences`, `DEFAULT_BACKGROUND_PATTERN_PREFERENCES`, `normalizeBackgroundPatternPreferences()`, nested Mongoose schema definition with default `enabled: false, style: 'geometric-orbit'`, `DEFAULT_USER_PREFERENCES` inclusion, and serialization normalization in `toJSON` / `toObject`.
- [auth.validation.ts](../../../wakeru/src/modules/auth/presentation/validators/auth.validation.ts): Extended `updatePreferencesSchema` to validate `appearance.backgroundPattern` (`enabled?: boolean`, `style?: 'geometric-orbit'`, requiring at least one field).
- [GetPreferencesUseCase.ts](../../../wakeru/src/modules/user/application/use-cases/GetPreferencesUseCase.ts): Normalizes missing `backgroundPattern` fields on legacy user documents to `{ enabled: false, style: 'geometric-orbit' }` on read.
- [UpdatePreferencesUseCase.ts](../../../wakeru/src/modules/user/application/use-cases/UpdatePreferencesUseCase.ts): Uses MongoDB dot-notation (`preferences.appearance.<subKey>`, `preferences.notifications.<subKey>`) and merges partial `backgroundPattern` updates so toggling patterns never overwrites sibling `appearance`, `notifications`, currency, or locale preferences.
- [user.types.ts](../../../wakeru/src/shared/types/user.types.ts): Added `backgroundPattern` typing to `IUser['preferences']['appearance']`.

## 5. Database Migration Status

No database migration was necessary. MongoDB sub-schema defaults combined with read/serialization normalization ensure existing user documents cleanly receive `{ enabled: false, style: 'geometric-orbit' }` without batch-writing legacy records.

## 6. API & Global State Integration

- Requests route strictly through the existing same-origin Next.js BFF (`/api/v1/users/preferences` → Wakeru Express `/api/v1/users/preferences`).
- [useUsers.ts](../../src/hooks/useUsers.ts): `useUpdateBackgroundPatternPreference()` performs optimistic cache + Zustand store updates, cancels competing debounced theme syncs (`cancelThemePreferenceSync()`), rolls back cleanly on error, and updates `['users', 'preferences']`, `queryKeys.users.profile`, and `queryKeys.auth.profile` on success.
- [theme.store.ts](../../src/stores/theme.store.ts) & [AuthContext.tsx](../../src/features/auth/AuthContext.tsx): Keep `backgroundPattern` account-scoped (not persisted in shared unscoped `localStorage`), hydrate immediately from authenticated user payloads with `userId`/epoch guards, and reset via `resetAccountPatternState()` on logout or account switch to prevent cross-account leakage or pre-auth flashing.

## 7. Supported Surfaces

- **Global Shells & Canvas:** [GlobalBackground.tsx](../../src/design-system/components/GlobalBackground.tsx) (all Traveler & Vendor portals), [AdminShell.tsx](../../src/features/admin/AdminShell.tsx) (all Admin Command Center pages).
- **Shared Design-System Primitives:**
  - [GlassCard.tsx](../../src/design-system/components/GlassCard.tsx) & [Card.tsx](../../src/design-system/components/Card.tsx) (opt-in `pattern`, `patternDensity`, `patternPlacement` props)
  - [Feedback.tsx](../../src/design-system/components/Feedback.tsx) (`EmptyState` orbital halo ring accent)
  - [StatCard.tsx](../../src/design-system/components/StatCard.tsx) (`StatCard` subtle corner geometry)
  - [ExecutiveBalanceCard.tsx](../../src/design-system/components/ExecutiveBalanceCard.tsx) (complementary top-left corner orbit)
  - [CompactShellPrimitives.tsx](../../src/design-system/components/CompactShellPrimitives.tsx) (`PageHeader` pattern banner support across Vendor & Admin sections)
- **Traveler Portal:** Dashboard (`DashboardClient.tsx`, `NewUserDashboard.tsx`), Trips (`TripsTabClient.tsx`), Trip Details & Planner Overview (`TripDetailsClient.tsx`, `TripOverviewDashboard.tsx`, `TravelPlanOverviewBar.tsx`), Expenses (`ExpensesTabClient.tsx`), Settlements (`SettlementsListClient.tsx`), Finance (`FinanceClient.tsx`), Analytics (`AnalyticsClient.tsx`), Discover (`discover/client-page.tsx`), Profile (`ProfileClient.tsx`), Appearance (`AppearanceClient.tsx`), Notifications (`NotificationsClient.tsx`).
- **Vendor Portal:** Partner Hub & Onboarding (`(vendor)/vendor/page.tsx`), Business Overview (`overview/page.tsx`), Partner Account (`account/page.tsx`), plus global canvas & `PageHeader` surfaces across Bookings, Businesses, Inbox, Organization, and Payouts.
- **Admin Portal:** Command Center global canvas (`AdminShell.tsx`), Admin Dashboard & section headers across Master Data, Businesses & KYC, Ad Campaigns, Media Moderation, Bookings, Reservations, Demand Insights, Review Reports, Plans & Feature Flags, Audit Logs, and API Docs.

## 8. Theme Adaptations & Accessibility

Defined in [globals.css](../../src/app/globals.css):

- **Light Themes (`light`, `ocean`, `sunset`, `forest`, `rose`, `aurora`):** Uses soft mint, aqua, and pale cyan translucent gradients (`oklch(76% 0.11 168deg)`, `oklch(80% 0.085 196deg)`), delicate concentric fills, and dashed orbital strokes (`--pattern-*` variables).
- **Dark & AMOLED Themes (`dark`, `midnight`, `monochrome`, `gold`, `obsidian`, `emerald`, `amethyst`, `titanium`):** Adapts automatically via `light-dark(...)` and explicit dark `[data-theme]` rules using low-opacity deep teal/cyan accents (`oklch(68% 0.095 184deg)`, `oklch(64% 0.085 212deg)`) at 4%–10% fill opacity without altering base dark/AMOLED canvas surfaces or adding dusty grey overlays.
- **Accessibility & Performance:** Zero infinite CSS animations, subtle GPU-friendly static vector primitives, responsive simplification (`hidden sm:inline` / `hidden md:inline` on secondary rays), and automatic suppression in `@media (forced-colors: active)`.

## 9. Testing & Verification Results

### Wakeru Web (`d:\Split\New\wakeru-web`)
- `npm run test` (`node --experimental-strip-types --test tests/unit/*.test.ts`): **77 / 77 passed** (`0` failed), including [background-pattern-system.test.ts](../../tests/unit/background-pattern-system.test.ts).
- `npm run typecheck` (`tsc --noEmit`): **0 errors**.
- `npm run lint` (`eslint`): **0 errors**.
- `npm run stylelint` (`stylelint src/app/globals.css`): **0 errors**.
- `npm run tokens:check`: **Passed** (`848` primitives, `275` semantic, `240` components, `124` domains, `6` breakpoints, `52` legacy aliases).
- `npm run build` (`next build`): **Exited `0`** — all static and dynamic routes compiled cleanly.

### Wakeru Backend (`d:\Split\New\wakeru`)
- `npx jest --runInBand --forceExit tests/unit/backgroundPatternPreferences.test.ts tests/unit/pushAndPreferences.test.ts tests/unit/user.use-cases.test.ts`: **3 / 3 suites passed, 13 / 13 tests passed**, including [backgroundPatternPreferences.test.ts](../../../wakeru/tests/unit/backgroundPatternPreferences.test.ts).
- `npx eslint` on modified backend files: **0 errors** (`15` pre-existing unused-var warnings).
- `npm run build` (`prisma generate` control & local + `tsc`): **Exited `0`**.

## 10. Future Mobile Integration Notes (`TripSplitNative`)

- `TripSplitNative` is intentionally out of scope for this release.
- Because the backend schema (`preferences.appearance.backgroundPattern`) and `GET`/`PUT /api/v1/users/preferences` endpoints are already normalized and backward-compatible, TripSplit Native can consume the same `{ enabled, style: 'geometric-orbit' }` contract with `react-native-svg` in a future milestone while staying synced across web and mobile sessions for the same user account.
