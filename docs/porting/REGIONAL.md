# Regional, Currency, Locale, Timezone & Localization Discovery

**Sources Audited**:
- Backend (`d:\Split\New\wakeru`): `src/infrastructure/db/regionRouter.ts`, `src/infrastructure/db/idGenerator.ts`, `prisma/control.schema.prisma`, `prisma/local.schema.prisma`, `src/advertisement/master/{master.service.ts,master.constants.ts,geo.constants.ts}`, `src/advertisement/application/services/{FeeRuleEngine.ts,BookingPaymentService.ts}`, `src/modules/location/domain/services/location.service.ts`, `src/modules/auth/infrastructure/persistence/user.schema.ts`, `src/modules/subscription/infrastructure/payment/payment.provider.ts`, `src/shared/utils/piiCrypto.service.ts`
- Native (`d:\Split\New\TripSplitNative`): `apps/mobile/src/stores/region.store.ts`, `src/constants/{masterFallback.ts,countries.ts}`, `src/formatters/currency.ts`, `src/utils/{formatters.ts,upi.ts}`
- Web (`d:\Split\New\wakeru-web`): `src/stores/region.store.ts`, `src/constants/masterFallback.ts`, `src/lib/{money.ts,formatters.ts,seo.ts}`, `src/server/auth.ts`, `src/app/api/v1/region/route.ts`

---

## 1. Shards, Marketplace Regions & Rollout Flags
- **Canonical Regions**: `IN`, `US`, `EU`, `SEA`.
- **Control Plane Table (`RegionRoutingTable`, `control.schema.prisma`)**:
  - `IN`: India (`countryCodes: ['IN']`, `INR`, Razorpay Route & UPI)
  - `US`: United States (`USD`, Stripe Connect)
  - `EU`: Europe (`EUR`, Stripe Connect SEPA)
  - `SEA`: Southeast Asia (`SGD`, Stripe Connect APAC)
  - Per-region operational flags (exposed via `GET /api/v1/config/flags` -> `data.regions` and `GET /api/v1/admin/regions`): `isActive`, `readOnlyMode`, `marketplaceEnabled`, `checkoutEnabled`.
- **Client & Server Propagation**:
  - Client sends `X-Region-Code` header (`region.store.ts` on native; `wakeru_region_code` cookie + `/api/v1/region` BFF on web, plus query param where supported).
  - Backend `regionContextMiddleware` resolves in order: ID prefix (`biz_eu_...`) -> `X-Region-Code` header / query / body -> `country` lookup (`DEFAULT_COUNTRY_TO_REGION`) -> `req.user.homeRegion` -> fallback `'IN'`.

---

## 2. Country / State / City Geo Hierarchy & Travel Destinations
- **Backend Master Tables (`local.schema.prisma` + `master.service.ts` + `geo.constants.ts`)**:
  - Category slugs: `geo_countries`, `geo_states`, `geo_cities`, `destinations`.
  - Hierarchical linking via `MasterItem.metadata`:
    - `geo_countries`: `iso2`, `marketplaceRegion` (`IN|US|EU|SEA`), `currency`, `phoneCode`.
    - `geo_states`: `countryIso2`, `stateCode`.
    - `geo_cities`: `countryIso2`, `stateCode`, `lat`, `lng`.
  - Public endpoints: `GET /master/geo/countries`, `GET /master/geo/countries/:iso2/states`, `GET /master/geo/countries/:iso2/states/:stateCode/cities`, `GET /master/destinations`.
  - Curated 10-country fallback dataset (`DR5HN_CURATED_GEO_DATASET`: `IN`, `US`, `FR`, `PT`, `ES`, `GB`, `TH`, `ID`, `SG`, `VN`), mirrored in offline `OFFLINE_GEO_*` in `masterFallback.ts`.
  - Location search & countries: `location.service.ts` defines `COUNTRY_DATA` (`60+` countries with `currency`, `emoji`, `name`, `phoneCode`), mirrored in Native `countries.ts` (`WORLD_COUNTRIES`).

---

## 3. Currencies & FX
- **Backend (`constants.ts`, `fxSync.service.ts`, `location.service.ts`, `BookingPaymentService.ts`)**:
  - Core supported list: `INR`, `USD`, `EUR`, `GBP`, `JPY`, `AUD`, `CAD`, `SGD`, `AED`, `SAR`, `THB`, `CHF`, `IDR`, `MYR`, `VND`, `PHP`.
  - Public FX endpoint: `GET /master/fx-rates`. Live Frankfurter sync (`api.frankfurter.dev/v1/latest`) + `USD_PIVOT_FALLBACK_RATES` + `BASELINE_EUR_RATES`.
  - `src/lib/money.ts` defines `CURRENCY_CONFIGS` (11 currencies including `0`-decimal `JPY` and `3`-decimal `KWD`).
- **Regional Plan Pricing (`plan.schema.ts` vs UI)**:
  - Backend `Plan.pricing.tiers` supports per-currency overrides (`tiers[currency] = { amount, yearlyAmount }`), used by `MockPaymentProvider` and `StripePaymentProvider` (note `RazorpayPaymentProvider` currently ignores `tiers`).
  - **Gap**: Neither Web `PlansClient.tsx` nor `OnboardingClient.tsx` selects regional currency tiers or uses user `regionCode`/currency cleanly.

---

## 4. Languages & i18n
- **Finding**: Neither `TripSplitNative`, `wakeru`, nor `wakeru-web` uses `i18next` / `next-intl` / `react-intl` yet; no full-app message dictionaries exist in native.
- **What DOES exist in Native & Backend**:
  - `user.schema.ts:254,318`: persists `preferences.language` (default `'en'`).
  - `masterFallback.ts:30-86`: `resolveDeviceLocale()` + `resolveMasterLabel(entry, locale)` resolving localized master item names from `entry.translations` / `entry.metadata.translations` (`hi-IN` -> `hi` -> `en` fallback).
  - `masterFallback.ts:391-414`: `languages` master items (`english`, `hindi`, `spanish`, `french`).
- **Web Gap**:
  - Web has no user language / locale selector persisting `preferences.language` alongside `preferences.currency` and `preferences.timezone` via `PUT /users/preferences` (`PATCH /auth/me`).
  - Web `seo.ts` hardcodes `openGraph.locale: 'en_IN'`.
  - Web `formatters.ts` hardcodes `'en-IN'` for currency formatting and `'en-US'` for date formatting instead of reading the active locale/currency!

---

## 5. Timezone, `Intl` Formatting & Phone Validation
- **Timezone**:
  - `user.schema.ts:256,320`: `preferences.timezone` defaults to `'Asia/Kolkata'`.
  - **Gap**: Web has no timezone preference setting or timezone-aware date/reminder formatting (`formatDate`, `formatTime`, reminders, trip dates use browser default or `'en-US'` without respecting user's `preferences.timezone`).
- **`Intl` Number / Currency / Date Formatting**:
  - Native `formatters/currency.ts:38-50` formats `Cr`/`L` only when `currency === 'INR'`, using `M`/`K` for USD/EUR/etc.; Native `utils/formatters.ts` hardcodes `'en-IN'`.
  - Web `src/lib/formatters.ts` hardcodes `'en-IN'` (`formatCurrency`) vs `'en-US'` (`formatDate`), ignoring locale preference and using `'Cr'`/`'L'` inconsistently.
- **Phone Formatting & Validation**:
  - Backend `piiCrypto.service.ts:26-49` uses `libphonenumber-js` (`parsePhoneNumberFromString`) with `defaultCountry = 'IN'` and prepends `+91` for raw 10-digit numbers.
  - **Gap**: Web forms (`ProfileEdit`, `Register`, `VendorBusinessCreate`, `FinanceAdd`) lack country-code phone selector + country-aware validation matching `defaultCountry` from the user's selected region (`IN` -> `+91`, `US` -> `+1`, `SG` -> `+65`, `GB`/`FR`/`ES`/`PT` etc.).

---

## 6. Regional Filters, Fees/Tax/GST, KYC & Payments
- **Marketplace & Explore Filters**:
  - Backend `regionContextMiddleware` scopes `discover`, `vendor`, and `community` listings by `X-Region-Code`.
  - **Web Gap**: `discover/client-page.tsx` hardcodes `country: 'India'` (`L73`) and fallback `'Goa', 'Manali', 'Jaipur'` (`L83`), breaking EU/US/SEA region switching! `compare/page.tsx` also hardcodes `'INR'` (`L162`) and `'Goa', 'India'`.
  - `VendorAccount` & `ProfileClient`: Web `ProfileClient` renders a Region selector; `VendorAccount` (`vendor/account/page.tsx`) displays `regionCode` badge ONLY without an inline switcher (exists only in desktop `VendorShell` sidebar).
- **Fee & Tax Rules (`FeeRuleEngine.ts`, `constants.ts`)**:
  - Backend applies `FeeRule` by `(regionCode, masterItemId, vendorTier)` with `commissionPct`, `convenienceFeeMinor`, `taxRatePct`, `sacHsnCode` (default `'998552'`), and `TAX_TYPES` (GST 18%, Service Charge 10%, VAT 20%, Sales Tax 8%).
  - Vendor `gst-statements` returns regional tax breakdown (`vendor/payouts/page.tsx` currently ignores GST/SAC statement breakdown).
- **Regional KYC Document Requirements (`masterFallback.ts`)**:
  - `IN`: `gst_certificate`, `fssai_license`; `US`: `ein_tax_id`; `EU`: `vat_registration`; `SEA`: `sea_business_reg`.
- **Regional Payment Providers**:
  - **Settlements**: UPI (`upi://pay?...`) when payee/user uses `IN`/`INR` with banking UPI ID (`BankingClient`).
  - **Booking Checkout**: `IN` + `INR` -> Razorpay; non-`IN` or non-`INR` -> Stripe Connect.
  - **Vendor Payout Settings**: Web `vendor/payouts/page.tsx` only shows UPI + IFSC + Indian bank fields and omits `razorpayLinkedAccountId`, `stripeConnectedAccountId`, `iban`, `swiftCode`, `bankCountry`, `payoutCurrency` required for US/EU/SEA vendors!
