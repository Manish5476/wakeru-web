# Admin & Master-Data Architecture Specification

**Sources Audited**:
- Native Admin Screens (`d:\Split\New\TripSplitNative\apps\mobile\src\app\(app)\admin\`): `businesses.tsx`, `plans/index.tsx`, `plans/[id].tsx`, `components/admin/AdminBroadcastModal.tsx`
- Backend (`d:\Split\New\wakeru`):
  - Prisma Control & Local Schemas: `prisma/control.schema.prisma`, `prisma/local.schema.prisma`
  - Local Admin: `src/advertisement/admin/{admin.routes.ts,admin.controller.ts,admin.validators.ts}`
  - Master Data: `src/advertisement/master/{master.routes.ts,master.controller.ts,master.validators.ts,master.service.ts,master.repository.ts,master.constants.ts,geo.constants.ts}`
  - Platform Config & Regions: `src/modules/platform-config/platformConfig.routes.ts`
  - Subscription Plans: `src/modules/subscription/presentation/routes/admin-plan.routes.ts`, `infrastructure/persistence/{plan.schema.ts,audit-log.schema.ts}`, `application/use-cases/{CreatePlanUseCase.ts,UpdatePlanUseCase.ts}`
  - Users, Releases, Broadcasts, Dev Logs: `src/modules/user/...`, `src/modules/appRelease/...`, `src/modules/notification/...`, `src/modules/dev-logs/...`

---

## 1. Admin Roles & Permission Enforcement
- **Roles**:
  - `customer` (standard traveler)
  - `vendor` (business partner)
  - `admin` (users listed in backend `ADMIN_EMAILS` or DB role `'admin'`)
  - `superadmin` (platform owner matching `OWNER_EMAIL`)
- **Backend Route Authorization**:
  - Allowed `admin` + `superadmin`: `/api/v1/admin/*` (`adminLocalRoutes`, `adminConfigRoutes`, `adminPlanRoutes`) and `/api/v1/dev/logs` (in production).
  - **Backend Caveat** (`admin`-only on Express right now): `/api/v1/master/admin/*`, `/api/v1/app-release/admin/*`, `/api/v1/notifications/admin/*`, `/api/v1/users/:userId/role` currently guard `authorize('admin')` without `'superadmin'`. Web Admin UI must handle `403` cleanly and check `user.role` (`ADMIN` vs `SUPERADMIN`) server-side in Next.js middleware & BFF handlers.
- **Web Server-Side Enforcement (`wakeru-web`)**:
  - `src/middleware.ts`: enforces valid session cookie (`wakeru_access_token`) on `/admin/*`; enhance to also reject non-admin role claims cleanly on `/admin/*` & verify `/api/v1/admin/*` + `/api/v1/master/admin/*` BFF requests via server-side `/auth/me` role verification!

---

## 2. Complete Backend Admin Endpoints

### 2.1 Marketplace Moderation & Operations (`/api/v1/admin`)
| Endpoint | Method | Purpose & Validator / Notes |
|---|---|---|
| `/admin/businesses` | `GET` | List paginated (`page`, `limit <= 100`, `status`) -> `{ data, pagination: { page, limit, total, totalPages } }` |
| `/admin/businesses/:id` | `GET` | Single business detail for inspection (`BusinessInspectModal`) |
| `/admin/businesses/:id/verify`, `/approve` | `PATCH` / `POST` | `verifyBusinessSchema`: `action` (`approve\|reject`), `status` (`approved\|rejected`), `verificationStatus` (`VERIFIED\|REJECTED\|REVOKED`), `reason` / `rejectionReason` |
| `/admin/verifications/:id/review` | `POST` | `reviewVerificationSchema` KYC verification decision |
| `/admin/media` | `GET` | Paginated media moderation queue (`page`, `limit`, `total`) |
| `/admin/media/:id/review` | `POST` | `reviewMediaSchema`: `action` (`approve\|reject\|hide`), `moderationStatus`, `reason` |
| `/admin/reviews/reports` | `GET` | **Backend quirk**: defaults `status='PENDING'` while DB stores `'pending'`! Web BFF/client should pass `?status=pending` explicitly (or normalize filter values). |
| `/admin/reviews/reports/:id/dismiss` | `PATCH` | Marks report `dismissed` + writes `VendorAuditLog` |
| `/admin/reviews/:id` | `GET` / `DELETE` | Inspect or hard-delete review |
| `/admin/campaigns` | `GET` | List campaigns (`status`, `page`, `limit`) |
| `/admin/campaigns/:id/review` | `PATCH` / `POST` | `reviewCampaignSchema`: approve/reject campaign with reason |
| `/admin/vendors` | `GET` | Paginated vendor accounts |
| `/admin/vendors/:id/suspend` | `PATCH` | Toggle suspend/reactivate vendor |
| `/admin/stats` | `GET` | Aggregate marketplace overview stats |
| `/admin/demand-insights` | `GET` | Search/booking demand telemetry |
| `/admin/audit-logs`, `/admin/local/audit-logs` | `GET` | Paginated `VendorAuditLog` (captures admin business/vendor/review/master mutations!) |
| `/admin/booking-requests`, `/:id` | `GET` | Global booking inquiries queue & detail |
| `/admin/reservations`, `/:id` | `GET` | Global confirmed reservations & detail |

### 2.2 Platform Flags & Regional Rollout (`/api/v1/admin`)
| Endpoint | Method | Body / Response |
|---|---|---|
| `/admin/flags` | `GET` / `PATCH` | `{ adsEnabled?: boolean, marketplaceEnabled?: boolean }` |
| `/admin/regions` | `GET` | List `RegionRoutingTable` records (`regionCode`, `displayName`, `defaultCurrency`, `countryCodes`, `isActive`, `readOnlyMode`, `marketplaceEnabled`, `checkoutEnabled`) |
| `/admin/regions/:regionCode` | `PATCH` | `{ marketplaceEnabled?, checkoutEnabled?, isActive?, readOnlyMode? }` |

### 2.3 Subscription Plans (`/api/v1/admin`)
| Endpoint | Method | Schema / Notes |
|---|---|---|
| `/admin/plans` | `GET` / `POST` | Create/list `IPlan` (`key`, `name`, `description`, `pricing: { amount, yearlyAmount?, currency, billingInterval: 'month'\|'year'\|'lifetime'\|'free', tiers? }`, `limits`, `features`, `status`, `displayOrder`, `isDefault`, `isPublic`) |
| `/admin/plans/:id` | `GET` / `PATCH` | Update plan metadata/limits/features (`UpdatePlanUseCase` drops `yearlyAmount`/`tiers` unless submitted inside `pricing`!) |
| `/admin/plans/:id/archive` | `POST` | Soft-archives plan (`status: 'archived'`; blocked if `isDefault` or active check) |
| `/admin/plans/audit-logs` | `GET` | Express route currently shadowed by `/plans/:id` — handle cleanly and document in `api-contract.md` & UI error banner |

### 2.4 Master Data Admin (`/api/v1/master/admin`) + Public Master Reads (`/api/v1/master`)
- **Public Reads**:
  - `GET /master/bootstrap` (`?region=&locale=`)
  - `GET /master/categories` (ordered by `sortOrder asc`)
  - `GET /master/categories/:slug/items`
  - `GET /master/business-categories`, `/amenities`, `/units`, `/destinations`, `/discover-filters`, `/fx-rates`
  - `GET /master/geo/countries`, `/geo/countries/:iso2/states`, `/geo/countries/:iso2/states/:stateCode/cities`
  - `GET /master/blueprints`, `/blueprints/:slug`
  - `GET /master/business-categories/:slug/config`
- **Admin Writes (`/master/admin/*`)**:
  - `POST /master/admin/categories`, `PUT /master/admin/categories/:id` (`slug` lowercase `^[a-z0-9_-]+$`, `name`, `description`, `icon`, `sortOrder`, `isActive`)
  - `GET /master/admin/items` (`categorySlug?`, `masterCategoryId?`, `isActive?`: `'true'|'false'`, `search?`), `POST /master/admin/items`, `PUT /master/admin/items/:id`, `PATCH /master/admin/items/:id/status` (`{ isActive: boolean }`)
  - `POST /master/admin/category-mappings` (`{ businessCategoryId, masterItemId, isRequired, isDefault, sortOrder, isActive }`), `DELETE /master/admin/category-mappings/:id`
  - `GET /master/admin/stats`
  - `PUT /master/admin/blueprints/:slug` (`schedulingMode`, `pricingModel`, `fulfillmentMode`, `bookingFlowMode`, `requiredKycDocs`, `vendorFormSchema`, `travelerFormSchema`, `cancellationDefault`, `version`, `isActive`)
  - `PUT /master/admin/cancellation-policies/:policyKey` (`displayName`, `tiersJson[]`, `hostCancelPenaltyScore`, `isActive`)

### 2.5 System Admin Operations
- `GET /api/v1/app-release/admin/all`, `POST /api/v1/app-release/admin/publish`
- `GET /api/v1/notifications/admin/check-permission`, `POST /api/v1/notifications/admin/broadcast-update` (`{ version?, title?, message?, link, forceUpdate? }`)
- `PUT /api/v1/users/:userId/role` (`{ role }`)
- `GET /api/v1/dev/logs`

---

## 3. Master-Data Entities & Taxonomy (`StandardMasterCategory` — 19 Official Slugs)
`MasterCategory` classifies **19 official master lists** via `MasterItem` (`metadata` holds domain-specific fields like `iso2`, `countryIso2`, `stateCode`, `currency`, `phoneCode`, `marketplaceRegion`, `lat`, `lng`, `translations`, `rateToINR`):
1. `business_categories` (Stays, Dining, Tours, Rentals, Wellness, Transport)
2. `service_types`
3. `price_units` (`per_night`, `per_person`, `per_day`, `per_hour`, `per_trip`, `flat`)
4. `amenities` (Stay & venue amenities)
5. `facilities`
6. `cuisines`
7. `vehicle_types`
8. `languages` (`english`, `hindi`, `spanish`, `french`, etc.)
9. `payment_methods`
10. `property_types`
11. `activity_types`
12. `features`
13. `quick_filters`
14. `kyc_document_types` (with regional applicability in `metadata.regions`)
15. `time_windows`
16. `destinations` (featured destinations with `city`, `country`, `state`, `lat`, `lng`, `marketplaceRegion`)
17. `geo_countries` (`iso2`, `marketplaceRegion`, `currency`, `phoneCode`, `emoji`)
18. `geo_states` (parent `metadata.countryIso2`, `stateCode`)
19. `geo_cities` (parent `metadata.countryIso2` & `metadata.stateCode`, `lat`, `lng`)

Plus Control-Plane Master Rules:
- **Region Shards**: `RegionRoutingTable` (`IN`, `US`, `EU`, `SEA`, defaultCurrency, countryCodes, launch flags)
- **Service Blueprints**: `ServiceBlueprint` (5 scheduling modes, 5 pricing models, 4 fulfillment modes, 3 booking flows, dynamic vendor/traveler schemas)
- **Cancellation Policies**: `CancellationPolicyRule` (`flexible_24h`, `moderate_72h`, `strict` + custom tiered refund schedules)
- **Subscription Plans**: `Plan` (with regional currency `tiers` and enforced limits/feature flags)

---

## 4. Sort Order, Soft Delete, Usage Guards & Hardcoded Lists to Replace
- **Ordering**: Every `MasterCategory` and `MasterItem` sorts by `sortOrder ASC` (tie-breaker `name ASC`).
- **Activation / Soft Delete**: Backend exposes `PATCH /master/admin/items/:id/status` (`isActive`) and `POST /admin/plans/:id/archive` rather than hard delete on items/plans (preserving trip/business FK references). Only `category-mappings` supports `DELETE`. Deleting or deactivating items checks downstream usage (`BusinessMasterItem`, active category mappings, `Subscription.countDocuments`).
- **Audit Trail**: Master admin mutations log to `VendorAuditLog` (`GET /admin/audit-logs`), visible in Admin Audit Logs and Master Data drawer/panel.
- **Hardcoded App Lists to Wire to Master APIs**:
  1. `vendor/businesses/create/page.tsx`: 11 hardcoded `CATEGORIES` -> wire to `useMasterBusinessCategories()` (`/master/business-categories`).
  2. `discover/client-page.tsx`: hardcoded `'Goa', 'Manali', 'Jaipur'` fallback + coarse `CATEGORY_TABS` + hardcoded `'India'` -> wire cleanly to `/master/destinations`, `/master/bootstrap` (`businessCategories`, `discoverFilters`), and active `regionCode`.
  3. Expense/Trip/Budget categories (`food`, `stay`, `transport`, `activity`, `shopping`, `health`, `bills`, `other`): align with `Expenses`/`Trips`/`Finance` native enums and document in `REGIONAL.md`/`ADMIN.md` (backend does not expose a separate ExpenseCategory master table — those 7-10 categories live as app domain enums synced with native).
  4. Currencies (`CURRENCY_CONFIGS` / `/master/fx-rates`) and Countries/States/Cities (`/master/geo/*`) & Regions (`/admin/regions` / `/config/flags`): drive region/currency/country dropdowns from live APIs with curated fallback.
