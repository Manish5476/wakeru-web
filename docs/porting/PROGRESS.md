# TripSplitNative -> wakeru-web Porting Progress

Last updated: All Steps (Steps 0–5: Security, Inventory, API Contracts & Schema Validation, Regional/i18n/Phone/Currency, Server-Enforced Admin & Generic Master-Data Manager, and Cross-App Parity Fixes) complete and verified.

Status legend:
- `Pending`: Not yet ported/verified against native source.
- `In Progress`: Currently being ported or refactored.
- `Complete`: Ported 1:1 from native source, token-compliant, typechecked, linted.
- `Intentionally Omitted`: Native-only capability with no web equivalent (documented in `DEVIATIONS.md`).

---

## Step 0 & Step 2: Foundations, Security & Contracts

| Area | Native Source | Web Target | Status |
|---|---|---|---|
| Env placeholders & check | `.env.example`, `src/core/config/index.ts`, `runtimeConfig.ts` | `.env.example`, `scripts/check-env-example.mjs`, `docs/porting/SECURITY.md` | Complete |
| Typed Env Validation | `src/core/config/index.ts`, `runtimeConfig.ts` | `src/env/public.ts`, `src/env/server.ts` | Complete |
| API Contract Spec | `src/services/api/*`, `src/core/api/services/*`, `HttpClient.ts` | `docs/porting/api-contract.md` | Complete |
| BFF & Client Fetch | `src/services/api/client.ts` | `src/api/client.ts`, `src/server/wakeruApiClient.ts`, `src/server/auth.ts` | Complete |
| Query Keys & Client | `src/hooks/queryKeys.ts`, `ProviderComposer.tsx` | `src/hooks/queryKeys.ts`, `src/app/providers.tsx` | Complete |
| Middleware Auth Guards | `RootNavigator.tsx`, `linking.ts` | `src/middleware.ts` | Complete |
| State / Stores | `src/state/theme.store.ts`, `src/state/auth.store.ts`, `src/stores/region.store.ts`, `src/stores/wishlist.store.ts` | `src/stores/*` | Complete |
| Money & Splits Engine | `packages/domain/src/splits/expenseSplits.ts`, `debtSimplification.ts`, `src/utils/money/money.ts` | `src/lib/money.ts`, `src/lib/splitCalculator.ts`, `src/lib/debtSimplifier.ts` | Complete |
| Design Tokens (14 Presets) | `packages/design-system/src/theme/presets.ts`, `src/design-system/tokens/*` | `src/design-system/tokens/tokens.json`, `src/app/design-tokens.generated.css`, `src/design-system/tokens/generated.ts` | Complete |

---

## Guest Routes (7)

| Native Route | Native Screen | Web Route | Status |
|---|---|---|---|
| `Login` | `src/app/(auth)/login.tsx` | `src/app/login/page.tsx` | Complete |
| `Register` | `src/app/(auth)/register.tsx` | `src/app/register/page.tsx` | Complete |
| `ForgotPassword` | `src/app/(auth)/forgot-password.tsx` | `src/app/forgot-password/page.tsx` | Complete |
| `SetPassword` | `src/app/(auth)/set-password.tsx` | `src/app/set-password/page.tsx` | Complete |
| `TwoFactorChallenge` | `src/app/(auth)/two-factor.tsx` | `src/app/two-factor/page.tsx` | Complete |
| `Onboarding` | `src/app/(auth)/onboarding.tsx` | `src/app/onboarding/page.tsx` | Complete |
| `VerifyEmail` | `src/app/(auth)/verify-email.tsx` | `src/app/verify-email/page.tsx` | Complete |

---

## Primary Tabs (6) & Business Tabs (5)

| Native Route | Native Screen | Web Route | Status |
|---|---|---|---|
| `Home` (Tab) | `src/app/(app)/(tabs)/dashboard.tsx` | `src/app/(traveler)/dashboard/page.tsx` | Complete |
| `TripsTab` (Tab) | `src/app/(app)/(tabs)/home.tsx` | `src/app/(traveler)/trips/page.tsx` | Complete |
| `ExpensesTab` (Tab) | `src/app/(app)/(tabs)/expenses.tsx` | `src/app/(traveler)/expenses/page.tsx` | Complete |
| `FinanceTab` (Tab) | `src/app/(app)/(tabs)/finance.tsx` | `src/app/(traveler)/finance/page.tsx` | Complete |
| `NotificationsTab` (Tab) | `src/app/(app)/(tabs)/notifications.tsx` | `src/app/(traveler)/notifications/page.tsx` | Complete |
| `ProfileTab` (Tab) | `src/app/(app)/(tabs)/profile.tsx` | `src/app/(traveler)/profile/page.tsx` | Complete |
| `BusinessHome` (Tab) | `src/app/(app)/(business-tabs)/home.tsx` | `src/app/(vendor)/vendor/page.tsx` | Complete |
| `BusinessBookings` (Tab) | `src/app/(app)/(business-tabs)/bookings.tsx` | `src/app/(vendor)/vendor/bookings/page.tsx` | Complete |
| `BusinessBusinesses` (Tab) | `src/app/(app)/(business-tabs)/businesses.tsx` | `src/app/(vendor)/vendor/businesses/page.tsx` | Complete |
| `BusinessInbox` (Tab) | `src/app/(app)/(business-tabs)/inbox.tsx` | `src/app/(vendor)/vendor/inbox/page.tsx` | Complete |
| `BusinessAccount` (Tab) | `src/app/(app)/(business-tabs)/account.tsx` | `src/app/(vendor)/vendor/account/page.tsx` | Complete |

---

## Authenticated Routes (78)

| Native Route | Native Screen | Web Route | Status |
|---|---|---|---|
| `Tabs` | `AuthenticatedNavigator.tsx` (`BottomTabs`) | `src/app/(traveler)/layout.tsx` | Complete |
| `BusinessTabs` | `AuthenticatedNavigator.tsx` (`BusinessTabsNavigator`) | `src/app/(vendor)/layout.tsx` | Complete |
| `Notifications` | `src/app/(app)/(tabs)/notifications.tsx` | `src/app/(traveler)/notifications/page.tsx` | Complete |
| `AllTrips` | `src/app/(app)/trips/index.tsx` | `src/app/(traveler)/trips/all/page.tsx` | Complete |
| `CreateTrip` | `src/app/(app)/create-trip.tsx` | `src/app/(traveler)/trips/create/page.tsx` | Complete |
| `TripDetails` | `src/app/(app)/trips/[id].tsx` | `src/app/(traveler)/trips/[id]/page.tsx` | Complete |
| `TripExpenses` | `src/app/(app)/trips/[id]/expenses.tsx` | `src/app/(traveler)/trips/[id]/expenses/page.tsx` | Complete |
| `AddExpense` | `src/app/(app)/trips/[id]/add-expense.tsx` | `src/app/(traveler)/trips/[id]/expenses/add/page.tsx` | Complete |
| `EditExpense` | `src/app/(app)/trips/[id]/edit-expense.tsx` | `src/app/(traveler)/trips/[id]/expenses/edit/page.tsx` | Complete |
| `AddStop` | `src/app/(app)/trips/[id]/add-stop.tsx` | `src/app/(traveler)/trips/[id]/stops/add/page.tsx` | Complete |
| `EditStop` | `src/app/(app)/trips/[id]/edit-stop.tsx` | `src/app/(traveler)/trips/[id]/stops/edit/page.tsx` | Complete |
| `TripStopDetails` | `src/app/(app)/trips/[id]/stops/[stopId].tsx` | `src/app/(traveler)/trips/[id]/stops/[stopId]/page.tsx` | Complete |
| `TripStopsReorder` | `src/app/(app)/trips/[id]/stops/reorder.tsx` | `src/app/(traveler)/trips/[id]/stops/reorder/page.tsx` | Complete |
| `TripAnalytics` | `src/app/(app)/trips/[id]/analytics.tsx` | `src/app/(traveler)/trips/[id]/analytics/page.tsx` | Complete |
| `TripInsights` | `src/app/(app)/trips/[id]/insights.tsx` | `src/app/(traveler)/trips/[id]/insights/page.tsx` | Complete |
| `TripLeaderboard` | `src/app/(app)/trips/[id]/leaderboard.tsx` | `src/app/(traveler)/trips/[id]/leaderboard/page.tsx` | Complete |
| `TripMap` | `src/app/(app)/trips/[id]/map.tsx` | `src/app/(traveler)/trips/[id]/map/page.tsx` | Complete |
| `TripSettings` | `src/app/(app)/trips/[id]/settings.tsx` | `src/app/(traveler)/trips/[id]/settings/page.tsx` | Complete |
| `TripStory` | `src/app/(app)/trips/[id]/story.tsx` | `src/app/(traveler)/trips/[id]/story/page.tsx` | Complete |
| `TripSummary` | `src/app/(app)/trips/[id]/summary.tsx` | `src/app/(traveler)/trips/[id]/summary/page.tsx` | Complete |
| `TripJoin` | `src/app/(app)/trips/join.tsx` | `src/app/(traveler)/trips/join/page.tsx` & `[code]/page.tsx` | Complete |
| `ExpenseDetails` | `src/app/(app)/expenses/[id].tsx` | `src/app/(traveler)/expenses/[id]/page.tsx` | Complete |
| `ExpenseCreate` | `src/app/(app)/expenses/create.tsx` | `src/app/(traveler)/expenses/create/page.tsx` | Complete |
| `Splits` | `src/app/(app)/splits.tsx` | `src/app/(traveler)/splits/page.tsx` | Complete |
| `Balances` | `src/app/(app)/balances.tsx` | `src/app/(traveler)/balances/page.tsx` | Complete |
| `ReceiptUpload` | `src/app/(app)/receipts/upload.tsx` | `src/app/(traveler)/receipts/upload/page.tsx` | Complete |
| `ReceiptConfirm` | `src/app/(app)/receipts/confirm.tsx` | `src/app/(traveler)/receipts/confirm/page.tsx` | Complete |
| `FinanceAdd` | `src/app/(app)/finance/add.tsx` | `src/app/(traveler)/finance/add/page.tsx` | Complete |
| `FinanceBudget` | `src/app/(app)/finance/budget.tsx` | `src/app/(traveler)/finance/budget/page.tsx` | Complete |
| `FinanceTimeline` | `src/app/(app)/finance/timeline.tsx` | `src/app/(traveler)/finance/timeline/page.tsx` | Complete |
| `FinanceTransactions` | `src/app/(app)/finance/transactions.tsx` | `src/app/(traveler)/finance/transactions/page.tsx` | Complete |
| `TransactionCreate` | `src/app/(app)/finance/transaction/create.tsx` | `src/app/(traveler)/finance/transaction/create/page.tsx` | Complete |
| `TransactionDetails` | `src/app/(app)/finance/transaction/[id].tsx` | `src/app/(traveler)/finance/transaction/[id]/page.tsx` | Complete |
| `TransactionEdit` | `src/app/(app)/finance/transaction/edit/[id].tsx` | `src/app/(traveler)/finance/transaction/edit/[id]/page.tsx` | Complete |
| `SettlementsList` | `src/app/(app)/settlements/index.tsx` | `src/app/(traveler)/settlements/page.tsx` | Complete |
| `SettlementDetails` | `src/app/(app)/settlements/[tripId].tsx` | `src/app/(traveler)/settlements/[tripId]/page.tsx` | Complete |
| `Reminders` | `src/app/(app)/reminders.tsx` | `src/app/(traveler)/reminders/page.tsx` | Complete |
| `Requests` | `src/app/(app)/requests.tsx` | `src/app/(traveler)/requests/page.tsx` | Complete |
| `Friends` | `src/app/(app)/friends.tsx` | `src/app/(traveler)/friends/page.tsx` | Complete |
| `PersonProfile` | `src/app/(app)/person/[userId].tsx` | `src/app/(traveler)/person/[userId]/page.tsx` | Complete |
| `Analytics` | `src/app/(app)/analytics.tsx` | `src/app/(traveler)/analytics/page.tsx` | Complete |
| `Achievements` | `src/app/(app)/achievements.tsx` | `src/app/(traveler)/achievements/page.tsx` | Complete |
| `Appearance` | `src/app/(app)/appearance.tsx` | `src/app/(traveler)/appearance/page.tsx` | Complete |
| `Insights` | `src/app/(app)/insights.tsx` | `src/app/(traveler)/insights/page.tsx` | Complete |
| `Invitations` | `src/app/(app)/invitations.tsx` | `src/app/(traveler)/invitations/page.tsx` | Complete |
| `Privacy` | `src/app/(app)/privacy.tsx` | `src/app/(traveler)/privacy/page.tsx` | Complete |
| `QuickActions` | `src/app/(app)/quick-actions.tsx` | `src/app/(traveler)/quick-actions/page.tsx` | Complete |
| `Banking` | `src/app/(app)/profile/banking.tsx` | `src/app/(traveler)/profile/banking/page.tsx` | Complete |
| `ChangePassword` | `src/app/(app)/profile/change-password.tsx` | `src/app/(traveler)/profile/change-password/page.tsx` | Complete |
| `TwoFactorSettings` | `src/app/(app)/profile/two-factor.tsx` | `src/app/(traveler)/profile/two-factor/page.tsx` | Complete |
| `SetPassword` (Auth'd) | `src/app/(auth)/set-password.tsx` | `src/app/set-password/page.tsx` | Complete |
| `ProfileDashboard` | `src/app/(app)/profile/dashboard.tsx` | `src/app/(traveler)/profile/dashboard/page.tsx` | Complete |
| `ProfileEdit` | `src/app/(app)/profile/edit.tsx` | `src/app/(traveler)/profile/edit/page.tsx` | Complete |
| `Feedback` | `src/app/(app)/profile/feedback.tsx` | `src/app/(traveler)/profile/feedback/page.tsx` | Complete |
| `Reviews` | `src/app/(app)/profile/reviews.tsx` | `src/app/(traveler)/profile/reviews/page.tsx` | Complete |
| `ReviewDetail` | `src/app/(app)/profile/review-detail.tsx` | `src/app/(traveler)/profile/review-detail/page.tsx` | Complete |
| `Sessions` | `src/app/(app)/profile/sessions.tsx` | `src/app/(traveler)/profile/sessions/page.tsx` | Complete |
| `Plans` | `src/app/(app)/plans.tsx` | `src/app/(traveler)/plans/page.tsx` | Complete |
| `Explore` | `src/app/(app)/explore/index.tsx` | `src/app/(traveler)/discover/page.tsx` (+ `/explore` alias) | Complete |
| `BusinessDetail` | `src/app/(app)/explore/business/[id].tsx` | `src/app/(traveler)/discover/business/[id]/page.tsx` | Complete |
| `CompareBusinesses` | `src/app/(app)/explore/compare.tsx` | `src/app/(traveler)/compare/page.tsx` | Complete |
| `OrganizationPortfolio` | `src/app/(app)/explore/org/[slug].tsx` | `src/app/(traveler)/discover/org/[slug]/page.tsx` | Complete |
| `Bookings` | `src/app/(app)/bookings/index.tsx` | `src/app/(traveler)/bookings/page.tsx` | Complete |
| `BookingDetail` | `src/app/(app)/bookings/[id].tsx` | `src/app/(traveler)/bookings/[id]/page.tsx` | Complete |
| `ReservationDetail` | `src/app/(app)/reservations/[id].tsx` | `src/app/(traveler)/reservations/[id]/page.tsx` | Complete |
| `CommunityPlans` | `src/app/(app)/community/index.tsx` | `src/app/(traveler)/community/page.tsx` | Complete |
| `CommunityBlueprintDetail` | `src/app/(app)/community/[slug].tsx` | `src/app/(traveler)/community/[slug]/page.tsx` | Complete |
| `VendorHub` | `src/app/(app)/vendor/index.tsx` | `src/app/(vendor)/vendor/page.tsx` | Complete |
| `VendorBookings` | `src/app/(app)/vendor/bookings.tsx` | `src/app/(vendor)/vendor/bookings/page.tsx` | Complete |
| `VendorBusinessCreate` | `src/app/(app)/vendor/business/create.tsx` | `src/app/(vendor)/vendor/businesses/create/page.tsx` | Complete |
| `VendorBusinessManage` | `src/app/(app)/vendor/business/[id].tsx` | `src/app/(vendor)/vendor/businesses/[id]/page.tsx` | Complete |
| `VendorPayouts` | `src/app/(app)/vendor/payouts.tsx` | `src/app/(vendor)/vendor/payouts/page.tsx` | Complete |
| `VendorOrganization` | `src/app/(app)/vendor/organization.tsx` | `src/app/(vendor)/vendor/organization/page.tsx` | Complete |
| `BusinessConversationThread` | `src/app/(app)/vendor/inbox/[id].tsx` | `src/app/(vendor)/vendor/inbox/[id]/page.tsx` | Complete |
| `AdminBusinesses` | `src/app/(app)/admin/businesses.tsx` | `src/app/(admin)/admin/businesses/page.tsx` | Complete |
| `AdminPlans` | `src/app/(app)/admin/plans/index.tsx` | `src/app/(admin)/admin/plans/page.tsx` | Complete |
| `AdminPlanDetail` | `src/app/(app)/admin/plans/[id].tsx` | `src/app/(admin)/admin/plans/[id]/page.tsx` | Complete |
| `DevLogs` | `src/app/(app)/dev/logs.tsx` | `src/app/dev/logs/page.tsx` (dev-only) | Complete |

---

## Native API Services (`src/services/api/*`, 30 modules)

| Native Module | Web Module | Status |
|---|---|---|
| `client.ts` | `src/api/client.ts` | Complete |
| `achievements.api.ts` | `src/api/achievements.ts` | Complete |
| `appRelease.api.ts` | `src/api/appRelease.ts` | Complete |
| `auth.api.ts` | `src/api/auth.ts` | Complete |
| `community.api.ts` | `src/api/community.ts` | Complete |
| `config.api.ts` | `src/api/config.ts` | Complete |
| `dashboard.api.ts` | `src/api/dashboard.ts` | Complete |
| `expenses.api.ts` | `src/api/expenses.ts` | Complete |
| `feedback.api.ts` | `src/api/feedback.ts` | Complete |
| `finance.api.ts` | `src/api/finance.ts` | Complete |
| `friends.api.ts` | `src/api/friends.ts` | Complete |
| `insights.api.ts` | `src/api/insights.ts` | Complete |
| `invitations.api.ts` | `src/api/invitations.ts` | Complete |
| `joinRequests.api.ts` | `src/api/joinRequests.ts` | Complete |
| `ledger.api.ts` | `src/api/ledger.ts` | Complete |
| `location.api.ts` | `src/api/location.ts` | Complete |
| `notifications.api.ts` | `src/api/notifications.ts` | Complete |
| `person.api.ts` | `src/api/person.ts` | Complete |
| `reminders.api.ts` | `src/api/reminders.ts` | Complete |
| `settlements.api.ts` | `src/api/settlements.ts` | Complete |
| `subscription.api.ts` | `src/api/subscription.ts` | Complete |
| `trips.api.ts` | `src/api/trips.ts` | Complete |
| `upload.api.ts` | `src/api/receipts.ts` | Complete |
| `users.api.ts` | `src/api/users.ts` | Complete |
| `local/admin.api.ts` | `src/api/admin.ts` | Complete |
| `local/discover.api.ts` | `src/api/discover.ts` | Complete |
| `local/master.api.ts` | `src/api/master.ts` | Complete |
| `local/vendor.api.ts` | `src/api/vendor.ts` | Complete |

---

## Native Hooks (`src/hooks/*` & `src/features/*/presentation/hooks/*`)

| Native Hook | Web Hook | Status |
|---|---|---|
| `queryKeys.ts` | `src/hooks/queryKeys.ts` | Complete |
| `useAuth.ts` | `src/hooks/useAuth.ts` | Complete |
| `useTrips.ts` | `src/hooks/useTrips.ts` | Complete |
| `useTravelPlan.ts` | `src/hooks/useTravelPlan.ts` | Complete |
| `useExpenses.ts` | `src/hooks/useExpenses.ts` | Complete |
| `useSettlements.ts` | `src/hooks/useSettlements.ts` | Complete |
| `useFinance.ts` | `src/hooks/useFinance.ts` | Complete |
| `useFriends.ts` | `src/hooks/useFriends.ts` | Complete |
| `useInvitations.ts` | `src/hooks/useInvitations.ts` | Complete |
| `useJoinRequests.ts` | `src/hooks/useJoinRequests.ts` | Complete |
| `useNotifications.ts` | `src/hooks/useNotifications.ts` | Complete |
| `usePerson.ts` | `src/hooks/usePerson.ts` | Complete |
| `useReceipts.ts` | `src/hooks/useReceipts.ts` | Complete |
| `useReminders.ts` | `src/hooks/useReminders.ts` | Complete |
| `useUsers.ts` | `src/hooks/useUsers.ts` | Complete |
| `useAnalytics.ts` | `src/hooks/useAnalytics.ts` | Complete |
| `useDashboard.ts` | `src/hooks/useDashboard.ts` | Complete |
| `useInsights.ts` | `src/hooks/useInsights.ts` | Complete |
| `useCommunity.ts` | `src/hooks/useCommunity.ts` | Complete |
| `useLocal.ts` | `src/hooks/useLocal.ts` | Complete |
| `useEntitlements.ts` | `src/hooks/useEntitlements.ts` | Complete |
| `usePlatformFlags.ts` | `src/hooks/usePlatformFlags.ts` | Complete |
| `useLocationService.ts` | `src/hooks/useLocationService.ts` | Complete |
| `useNetworkState.ts` | `src/hooks/useNetworkState.ts` | Complete |
| `useDebounce.ts` / `useDebouncedValue.ts` | `src/hooks/useDebounce.ts` | Complete |
| `useResponsive.ts` | `src/hooks/useResponsive.ts` | Complete |
| `useUserJourneyState.ts` | `src/hooks/useUserJourneyState.ts` | Complete |
| `useSocket.ts` | `src/hooks/useSocket.ts` | Complete |
| `useBiometricLock.ts` | N/A | Intentionally Omitted |
| `usePushNotifications.ts` | N/A | Intentionally Omitted |
| `useAds.ts` / `useAdPlacement.ts` / `useAppRelease.ts` | `src/hooks/useAds.ts`, `src/hooks/useAppRelease.ts` | Complete (web entitlement/release adapters; native AdMob SDK omitted) |

---

## Native Design System & Shared UI Components

| Native Module | Web Module | Status |
|---|---|---|
| `GlassCard`, `GlassPanel` | `src/design-system/components/GlassCard.tsx` | Complete |
| `GlobalBackground`, `GradientBackground` | `src/design-system/components/GlobalBackground.tsx` | Complete |
| `Card`, `cardSurface` | `src/design-system/components/Card.tsx` | Complete |
| `Button`, `PrimaryButton`, `IconButton` | `src/design-system/components/Button.tsx` | Complete |
| `Input`, `FormField`, `SearchBar` | `src/design-system/components/Input.tsx` | Complete |
| `Modal`, `Dialog`, `CenterDialog`, `BottomSheet`, `ActionSheet`, `AppDialogHost` | `src/design-system/components/Modal.tsx`, `src/design-system/components/AppDialogHost.tsx` | Complete |
| `SegmentedControl`, `SegmentedTabs`, `ScrollableTabs`, `TabBar` | `src/design-system/components/SegmentedControl.tsx` | Complete |
| `Section`, `SectionHeader`, `Grid`, `Row`, `Container`, `Screen` | `src/design-system/components/Layout.tsx` | Complete |
| `Typography`, `AmountDisplay`, `AmountText` | `src/design-system/components/Typography.tsx` | Complete |
| `Avatar`, `AvatarGroup`, `Badge`, `Chip`, `StatusChip` | `src/design-system/components/Primitives.tsx` | Complete |
| `Skeleton`, `ProgressBar`, `BudgetRing`, `EmptyState`, `RetryErrorState`, `GlobalLoader`, `SyncStatusIndicator` | `src/design-system/components/Feedback.tsx` | Complete |
| `AppSidebar`, `CustomBottomTabBar` (`GlobalFloatingTabBar`), `GlobalHeader`, `ModeSwitch` | `src/design-system/components/Navigation.tsx` | Complete |
| `TripCard`, `ExpenseCard`, `SettlementCard`, `TransactionCard`, `StatCard`, `MetricTile`, `ExecutiveBalanceCard` | `src/design-system/components/DomainCards.tsx` | Complete |
| `LeafletMap`, `TripMap`, `LeafletMapView`, `MiniMapCard`, `VenueLocationMapCard` | `src/components/map/LeafletMap.tsx`, `src/components/map/TripMap.tsx`, `src/design-system/components/VenueLocationMapCard.tsx` | Complete |
| `SimpleBarChart`, `SimpleDonut` | `src/components/charts/Charts.tsx` | Complete |
| `ToastConfig` / `toast` | `src/design-system/components/ToastHost.tsx` | Complete |

---

## Native-Only Modules & Adapters (`src/native/*`, `src/services/*`)

| Native Module | Web Action | Status |
|---|---|---|
| `src/native/biometrics/*`, `src/services/biometrics/*` | Biometric hardware lock | Intentionally Omitted |
| `src/utils/haptics.ts` | Mobile haptics | Intentionally Omitted |
| `src/widgets/*`, `src/native/widgets/*` | Native OS widgets | Intentionally Omitted |
| `src/native/share/*` | Web Share API + Clipboard fallback (`src/lib/share.ts`) | Complete |
| `src/native/camera/*`, `src/services/image/*` | HTML `<input type="file">` + validation (`src/app/(traveler)/receipts/upload/ReceiptUploadClient.tsx`) | Complete |
| `src/native/location/*` | Browser `navigator.geolocation` + Photon geocoder (`src/components/map/TripMap.tsx`, `src/app/(traveler)/discover/client-page.tsx`) | Complete |
| `src/services/logger/appLogger.ts` | Web dev ring-buffer logger (`src/lib/appLogger.ts`) | Complete |
| `src/services/report/tripReport.service.ts`, `src/services/backup/dataExport.ts` | Web CSV/JSON/Print export (`src/lib/exportUtils.ts`) | Complete |
| `src/services/ocr/ocr.web.ts` | Receipt upload + backend OCR (`src/app/(traveler)/receipts/upload/ReceiptUploadClient.tsx`, `src/app/(traveler)/receipts/confirm/ReceiptConfirmClient.tsx`) | Complete |

---

## Parity Remediation, Regionalization, Admin & Master Data (Steps 1–5)

| Step | Scope | Key Web Files | Verification | Status |
|---|---|---|---|---|
| Step 1 | Full Native vs Web vs Backend Parity Audit + Live Probe | `docs/porting/PARITY-AUDIT.md` | Verified against `TripSplitNative`, `wakeru`, and live staging probes | Complete |
| Step 2 | API Contract Normalization, BFF Sub-routes, Zod Envelope Validation | `docs/porting/api-contract.md`, `src/api/schemas.ts`, `src/api/{admin,discover,expenses,friends,location,master,settlements,subscription,trips,vendor,devLogs}.ts`, `src/app/api/v1/trips/[id]/{expenses,settlements}/route.ts`, `tests/unit/api-contracts.test.ts` | 9/9 contract unit tests | Complete |
| Step 3 | Regional Shards, i18n, Intl Currency/Date/Timezone Formatters, E.164 Phone, Multi-Currency Plans & Payout Rails | `docs/porting/REGIONAL.md`, `src/stores/region.store.ts`, `src/lib/{i18n,formatters,phone}.ts`, `src/design-system/components/PhoneInput.tsx`, `src/components/regional/RegionalSettingsCard.tsx`, `src/app/(traveler)/{discover,compare,plans,profile}/`, `src/app/(vendor)/vendor/{account,payouts}/page.tsx` | Offline unit suite + typecheck/lint | Complete |
| Step 4 | Server Admin Guards, Admin Mock Removal, Full Plan Editor, Generic Reusable Master-Data Manager (`/admin/master`), Master Consumer Wiring | `docs/porting/ADMIN.md`, `src/server/adminGuard.ts`, `src/app/api/v1/{admin,master}/**`, `src/app/(admin)/admin/{layout,page,demand,plans,plans/[id],master}/`, `src/features/admin/master/*`, `src/app/(vendor)/vendor/businesses/create/page.tsx`, `src/app/(traveler)/discover/client-page.tsx`, `tests/unit/master-and-regional.test.ts` | Unit tests + tokens + stylelint + tsc + eslint | Complete |
| Step 5 | Mock Removal & UI/Behavior Parity across Traveler, Finance, Settlements, Discover, Bookings, Community, Vendor & Navigation Chrome | `src/app/(traveler)/{expenses,insights,trips/[id]/insights,trips/[id]/summary,trips/[id]/analytics,trips/[id]/stops/[stopId],settlements,settlements/[tripId],finance,finance/transactions,finance/transaction/[id],reminders,notifications,discover,discover/business/[id],discover/org/[slug],bookings/[id],reservations/[id],community/[slug],profile/dashboard,profile/feedback}/`, `src/app/(vendor)/vendor/{businesses,businesses/[id],bookings,inbox}/`, `src/app/dev/logs/`, `src/design-system/components/{AppSidebar,GlobalHeader,CustomBottomTabBar}.tsx`, `src/components/{trips/StopFormClient,security/PasswordForm}.tsx` | Full build, tokens, stylelint, tsc, eslint & tests | Complete |

---

## Admin & Vendor Responsive Redesign + LIST/DETAIL API Re-Architecture (Parts A–E)

| Part | Scope | Key Files | Verification | Status |
|---|---|---|---|---|
| Part A | `360–1440px` Playwright Visual Audit (`41` views) + Backend Security/Query/Index Audit | `docs/porting/ADMIN-VENDOR-AUDIT.md`, `docs/porting/screens/before/` | Playwright `41` before screenshots & JSON metrics | Complete |
| Part B | Compact/Comfortable Density Tokens, WCAG AA Shell Contrast Fixes, Shared Responsive Primitives & Rebuilt Admin/Vendor Shells | `src/design-system/tokens/tokens.json`, `scripts/generate-design-tokens.mjs`, `src/app/globals.css`, `src/design-system/components/{CompactShellPrimitives,Feedback,StatCard,SegmentedControl,Input,PhoneInput,Modal}.tsx`, `src/features/admin/AdminShell.tsx`, `src/features/vendor/{VendorShell,BusinessNavTabs}.tsx` | `check:tokens`, `stylelint`, `tsc`, `eslint --max-warnings=0` | Complete |
| Part C | Backend `view=summary`/`limit<=50`/ETag/304 Projections, Route/Ownership/PII/Seed Fixes, Postgres/Mongo Indexes, BFF & Query Hooks | `d:\Split\New\wakeru\src\shared\utils\listQuery.utils.ts`, `src/advertisement/**`, `prisma/local.schema.prisma`, `wakeru-web/src/server/wakeruApiClient.ts`, `src/api/**`, `src/hooks/useLocal.ts`, `tests/unit/payload-budgets.test.ts`, `docs/porting/api-contract.md` | Backend `tsc`, unit tests, `payload-budgets.test.ts` | Complete |
| Part D | Compact Android-First Rebuild of ALL Admin (`13` pages) & Vendor (`vendor`, `bookings`, `payouts`, `organization`, `businesses`, `create`, `[id]`, `inbox`, `account`) Pages + Lazy Tab Fetching | `src/app/(admin)/admin/**`, `src/app/(vendor)/vendor/**`, `src/features/admin/master/*`, `src/features/vendor/BusinessDetailDrawer.tsx` | `check:tokens`, `stylelint`, `tsc`, `eslint`, `npm run build` | Complete |
| Part E | After-State Responsive Verification (`55` views, `0` overflow, `0` `<44px` targets, keyboard `Escape`), Final Report | `docs/porting/ADMIN-VENDOR-REPORT.md`, `docs/porting/screens/after/` | Playwright `55` views (`0` failures), `52/52` frontend unit tests | Complete |
