# API Contract Specification (`TripSplitNative` + `wakeru` Backend <-> `wakeru-web` BFF)

Verified against:
- `d:\Split\New\wakeru\src\app.ts` and route/controller/validator modules
- `d:\Split\New\TripSplitNative\apps\mobile\src\services\api\*` & `src\core\api\services\*`
- `d:\Split\New\wakeru-web\src\app\api\v1\**` & `src\api\*`

---

## 1. Transport, BFF & Identity Rules

1. **Client-to-BFF Transport (`src/api/client.ts`)**:
   - All browser calls hit same-origin `/api/v1/*` with `credentials: 'include'`.
   - Browser sends `X-Region-Code` (`IN|US|EU|SEA`, synced via cookie `wakeru_region_code`), `X-Request-Id`, and automatic `Idempotency-Key` (`crypto.randomUUID()`) on `POST`, `PUT`, `PATCH`, `DELETE`.
   - `HttpOnly` cookies (`wakeru_access_token`, `wakeru_refresh_token`, `wakeru_vendor_token`, `wakeru_payout_stepup`) never leak into client JSON or `localStorage`.
   - Single-flight refresh on `401` (`POST /api/v1/auth/refresh-token`), with max 1 retry after refresh; transient retries (`502/503/504`, network) apply on idempotent reads or requests with explicit idempotency key.
   - Error normalization: always `{ statusCode, code, message, details?, requestId? }`.
2. **Identity Separation**:
   - `user._id` / `user.id`: Wakeru backend user ID used in API params/bodies and React Query keys.
   - `user.firebaseUid`: Firebase Auth UID only; NEVER mix or substitute into `_id`.

---

## 2. Backend vs Client Discrepancies Fixed in Step 2

| Endpoint / Group | Discrepancy Observed | Authoritative Backend Contract (`d:\Split\New\wakeru`) | Web Action Required |
|---|---|---|---|
| `GET /trips/[id]/expenses` (BFF) | `src/app/api/v1/trips/[id]/expenses/route.ts` called `/trips/${id}/expenses` (`404`) | Mounted at `GET /api/v1/expenses/trip/${tripId}` (`POST /expenses`) | Fix BFF route to forward to `/expenses/trip/${id}` (or use `/expenses/trip/:id`). |
| `GET /trips/[id]/settlements` (BFF) | `src/app/api/v1/trips/[id]/settlements/route.ts` called `/trips/${id}/settlements` (`404`) | Mounted at `GET /api/v1/settlements/trip/${tripId}` | Fix BFF route to forward to `/settlements/trip/${id}`. |
| `POST /friends/trip-invite` | Native & Web sent `{ friendUserId, tripId, message }` (`400`) | `friends.validation.ts:28-32`: `{ tripId: mongoId, friendUids: firebaseUid[], message? }` | Update `friendsApi.inviteToTrip` payload & add backward-compat adapter. |
| `POST /friends/trip-invite/respond` | Native & Web sent `{ inviteId, status }` (`400`) | `friends.validation.ts:34-38`: `{ tripId: mongoId, response: 'interested'\|'going'\|'maybe'\|'declined', inviterUid: firebaseUid }` | Update `friendsApi.respondToTripInvite` payload. |
| `POST /discover/businesses/:id/report` | Native & Web sent `{ reason, details }` | `advertisement.validators.ts:358-363`: `{ issueType: 'fake_info'\|'closed'\|'inappropriate'\|'other', details? }` | Update `discoverApi.reportBusiness` payload to send `issueType` (+ `details`). |
| `GET /location/search` / `nearby` / `reverse` | Native reads `res.data.results`; Web read `Array.isArray(res.data)` | Normalize `{ results: LocationResult[] } \| LocationResult[]` cleanly | Update `locationApi` parser + Zod schema + consumers (`CreateTrip`, `StopForm`). |
| `PATCH /trips/:id/stops/:stopId/exchange-rate` | Native sends `{ currentExchangeRate }`; Web sent `{ rate, exchangeRate }` | Send `{ currentExchangeRate }` (and preserve compatibility) | Align `StopDetailsClient` + `tripsApi.updateStopExchangeRate`. |
| `GET /settlements/mine` | Native reads `{ transactions, summary }`; Web read `{ toReceive, toPay }` vs `settlements` | Support normalizing `{ transactions?, settlements?, toReceive?, toPay?, summary? }` safely | Fix `settlementsApi.getMySettlements` + Zod schema + `SettlementsListClient`. |
| `GET /finance/lending/:id` | Web `useLendingDetails` unwrapped `.record` causing `debt`/`repayments` undefined | Preserve `{ debt, repayments, record }` shape cleanly | Fix `useLendingDetails` + `TransactionDetailsClient`. |
| `GET /insights/*` | Web expected flat string `topCategory` & `{ userShare, groupAverage, percentile }` | Backend returns `{ predictions?, spendingPatterns?, categoryInsights?, memberInsights?, recommendations?, topCategory?, groupComparison? }` | Align `insightsApi` + Zod parser + `InsightsClient` / `TripInsightsClient` + queryKey `['trip-insights', id]`. |
| `GET /vendor/businesses/:id/reservations` | Backend returns `{ data: { reservations, pagination } }` | Typed `{ reservations, pagination }` + unwrap helper | Fix `vendorApi.getReservations` Zod parser. |
| `GET /discover/traveler/bookings` | Backend returns `{ data: { bookings, pagination } }` | Typed `{ bookings, pagination }` + unwrap helper | Fix `discoverApi.getTravelerBookings` Zod parser. |
| `GET /vendor/ledger` | Backend returns `{ data: { items, total, page, limit } }` | Normalize pagination `{ page, limit, total, totalPages }` | Fix `vendorApi.getWalletLedger` Zod parser. |
| `GET /admin/reviews/reports` | Backend defaults `status='PENDING'` while DB saves `'pending'` | Pass `status` lowercase (`'pending'`) or `'all'` explicitly | Fix `adminApi.getReportedReviews` & `/admin/reviews/reports` UI. |
| `GET /admin/plans/audit-logs` | Backend `/plans/:id` shadows `/plans/audit-logs` (`500`) | Handle HTTP error gracefully on client & display clear message instead of crashing | Handle cleanly in `subscriptionApi.adminGetAuditLogs`. |
| `GET /health` vs `GET /dev/logs` | Render health endpoint lives at root `/health` (`API_BASE_URL` without `/api/v1`) whereas `/api/v1/health` is `404` | Web `/api/health` is Next probe; `DevLogsClient` should call `GET /dev/logs` & `DELETE /dev/logs` | Wire `DevLogsClient` to `/dev/logs` + client `appLogger`. |
| `PUT /vendor/payouts` | BFF enforces `wakeru_payout_stepup` cookie (`POST /vendor/payouts/step-up`) | Verify step-up before saving payout settings in UI | Call `vendorApi.verifyPayoutStepUp()` cleanly in `VendorPayouts`. |

---

## 3. Domain API Groups & Money Units

| Domain Group | Web Module | Money Units | Pagination Shape |
|---|---|---|---|
| `auth` | `src/api/auth.ts` | N/A | N/A |
| `trips` | `src/api/trips.ts` | Major units (`totalSpent`, `totalBudget`) | `{ trips \| data, pagination: { total, page, limit, pages, hasMore } }` |
| `expenses` | `src/api/expenses.ts` | Major units (`amountLocal`, `amountBase`, `splits[].amount*`) + integer minor split calc in UI | `{ expenses \| data, totalAmount?, pagination }` |
| `finance` | `src/api/finance.ts` | Major units (`amount`) | `{ items \| transactions \| bills \| goals, summary?, pagination }` |
| `settlements` | `src/api/settlements.ts` | Major units (`amount`, `settledAmount`) + integer paise inside `calculateTripSettlement` / UPI | `{ transactions?, settlements?, summary?, pagination? }` |
| `friends` | `src/api/friends.ts`, `invitations.ts`, `joinRequests.ts`, `person.ts` | Major units (`netBalance`) | `{ friends \| items \| users, pagination }` |
| `notifications` & `reminders` | `src/api/notifications.ts`, `reminders.ts` | N/A | `{ notifications \| reminders, pagination?, unreadCount? }` |
| `analytics`, `insights`, `dashboard`, `ledger` | `src/api/{analytics,insights,dashboard,ledger}.ts` | Major units (`totalBase`, `totalPaidBase`) | Single-report objects / `{ items, pagination }` |
| `community` | `src/api/community.ts` | Minor units (`estimatedTotalMinor`, `estimatedPerPersonMinor`, `currentPriceMinor`) | `{ blueprints, pagination }` |
| `discover` | `src/api/discover.ts` | Minor units (`basePriceMinor`, `priceSnapshotMinor`, `totalAmountMinor`) | `{ data \| businesses \| bookings, pagination?, meta? }` |
| `vendor` | `src/api/vendor.ts` | Minor units + BigInt strings (`walletBalanceMinor`, `escrowBalanceMinor`, `grossVolumeMinor`, `basePriceMinor`) | Endpoint-specific `{ items \| requests \| leads \| reservations, pagination \| total }` normalized cleanly |
| `admin`, `subscription`, `appRelease`, `config` | `src/api/{admin,subscription,appRelease,config}.ts` | Subscriptions in major units (`pricing.amount`, `yearlyAmount`, `tiers`); Marketplace in minor units | `{ data \| plans \| items, pagination? }` |
| `master` & `region` | `src/api/master.ts`, `location.ts` | Rate floats (`fxRates`), minor prices where applicable | Full arrays (`categories`, `items`, `countries`, `states`, `cities`, `destinations`, `blueprints`) |

---

## Admin & Vendor Summary vs. Detail Endpoints (Additive v2 Projections)

All legacy un-projected responses remain intact when `?view=summary` or `/summary` is omitted so **TripSplitNative (`apps/mobile`) is 100% unaffected**. Web Admin & Vendor surfaces consume the compact LIST / SUMMARY / SECTION projections below:

| Domain | New Lightweight Endpoint / Query | Deprecated Full-Load Pattern (Native-Preserved) | Payload Reduction & Caching |
|---|---|---|---|
| Admin Overview | `GET /api/v1/admin/overview` | 10-request waterfall (`getBusinesses`, `getMediaQueue`, `getAuditLogs`, `getVendors`, `getCampaigns`, etc.) | Single parallel DB `count()` aggregate + `ETag` + `private, max-age=15` |
| Admin Businesses List | `GET /api/v1/admin/businesses?view=summary&page=1&limit=20&search=` | Unprojected full `Business` + media rows | Column `select` + `limit<=50` + `hasMore` + validated `fields` allow-list + `ETag/304` |
| Admin Business Detail & Sections | `GET /admin/businesses/:id?view=summary` + `GET /admin/businesses/:id/:section` (`media \| services \| offers \| verifications \| campaigns`) | Monolithic `GET /admin/businesses/:id` with 7 unbounded `include` arrays | Scalar detail summary + lazy per-tab paginated section endpoints (legacy `?view=full` bounded `take: 50`) |
| Admin Queues | `GET /admin/vendors`, `/admin/media`, `/admin/campaigns`, `/admin/reviews/reports`, `/admin/booking-requests`, `/admin/reservations`, `/admin/audit-logs` with `view=summary&limit<=50` | `limit=100`, heavyweight JSON blobs (`blueprintSnapshot`, `statusHistory`, `priceBreakdown`, `customInputs`), PII (`travelerHash`, `travelerUserId`, `ownerMongoUserId`) | Server `limit` capped at `50` (`hasMore`), scalar projections, stripped PII, `vendor/suspend` strips `passwordHash`, `/admin/plans/audit-logs` route ordering fixed |
| Master Items Admin | `GET /api/v1/master/admin/items?view=summary&page=1&limit=20&sort=sortOrder`, `GET /api/v1/master/admin/items/:id`, `POST /api/v1/master/admin/sync-defaults` | Unpaginated `GET /master/admin/items` returning all items + full `metadata` JSON & buggy `activeOnly !== false` filter | `activeOnly` bug fixed (`isActive` omitted now returns both active & inactive), region-scoped cache key, `metadata` excluded from list summary |
| Vendor Dashboard | `GET /api/v1/vendor/dashboard/summary` (and `?view=summary`) | `GET /vendor/dashboard` invoking `getVendorBusinesses()` (`buildVendorBusinessInclude()` with all `media`, `services`, `offers`, `masterItems`) | Pure `count` / `aggregate` query + `ETag/304`; legacy `/vendor/dashboard` kept for mobile callers (marked deprecated for web) |
| Vendor Businesses | `GET /api/v1/vendor/businesses?view=summary&page=1&limit=20&search=&verified=` & `GET /vendor/businesses/:id?view=summary` | Unpaginated `GET /vendor/businesses` with nested `media`, `services`, `offers`, `masterItems` | Scalar + cover thumb + `_count` (`< 2 KB/row gzipped`), `hasMore` |
