import { MASTER_PRICE_UNITS } from './serviceCatalog';
import type {
  CancellationPolicyRuleDTO,
  DiscoverFilterOption,
  DiscoverFiltersPayload,
  MasterBootstrapPayload,
  MasterCity,
  MasterCountry,
  MasterDestination,
  MasterItem,
  MasterLookupEntry,
  MasterState,
  MasterTranslationMap,
  RegionalKycDocType,
} from '@/types/local.types';
import {
  MARKETPLACE_REGIONS,
  type MarketplaceRegionCode,
} from '@/stores/region.store';

export interface TranslatableMasterEntry {
  label?: string | null;
  name?: string | null;
  slug?: string | null;
  translations?: MasterTranslationMap | null;
  metadata?:
    | { translations?: MasterTranslationMap }
    | Record<string, unknown>
    | null;
}

export function resolveDeviceLocale(): string {
  try {
    const resolved = Intl?.DateTimeFormat?.().resolvedOptions?.().locale;
    if (typeof resolved === 'string' && resolved.trim()) {
      return resolved.trim().toLowerCase();
    }
  } catch {
    // Fallback below when Intl is unavailable in lightweight runtime
  }
  return 'en';
}

/**
 * Upgrade 4: Translation-Ready Label Resolution.
 * Checks full locale (e.g. "hi-IN"), base language ("hi"), then default English label/name.
 */
export function resolveMasterLabel(
  entry?: TranslatableMasterEntry | null,
  activeLocale?: string,
  fallbackLabel?: string,
): string {
  if (!entry) return fallbackLabel || '';
  const locale = (activeLocale || resolveDeviceLocale()).toLowerCase();
  const baseLang = locale.split('-')[0];
  const translations =
    entry.translations ||
    (entry.metadata?.translations &&
    typeof entry.metadata.translations === 'object'
      ? (entry.metadata.translations as MasterTranslationMap)
      : undefined);

  if (translations) {
    if (
      typeof translations[locale] === 'string' &&
      translations[locale].trim()
    ) {
      return translations[locale].trim();
    }
    if (
      baseLang &&
      typeof translations[baseLang] === 'string' &&
      translations[baseLang].trim()
    ) {
      return translations[baseLang].trim();
    }
  }

  return (
    entry.label?.trim() ||
    entry.name?.trim() ||
    fallbackLabel ||
    entry.slug ||
    ''
  );
}

/**
 * Upgrade 2: Filters active picker entries sorted by backend sortOrder while
 * leaving deprecated entries safely resolvable in `allOptionsById`.
 */
export function filterActiveSorted<
  T extends { isActive?: boolean; sortOrder?: number },
>(items?: T[] | null): T[] {
  if (!Array.isArray(items)) return [];
  return [...items]
    .filter(item => item && item.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

const OFFLINE_PRICE_BUCKETS_BY_REGION: Record<string, DiscoverFilterOption[]> =
  {
    IN: [
      {
        id: 'all',
        slug: 'all',
        label: 'Any',
        sub: 'All budgets',
        isActive: true,
        sortOrder: 1,
      },
      {
        id: 'budget',
        slug: 'budget',
        label: 'Budget',
        sub: '< ₹2,000',
        minMinor: 0,
        maxMinor: 200000,
        isActive: true,
        sortOrder: 2,
      },
      {
        id: 'mid',
        slug: 'mid',
        label: 'Mid-Range',
        sub: '₹2,000 – ₹6,000',
        minMinor: 200000,
        maxMinor: 600000,
        isActive: true,
        sortOrder: 3,
      },
      {
        id: 'luxury',
        slug: 'luxury',
        label: 'Luxury',
        sub: '₹6,000+',
        minMinor: 600000,
        isActive: true,
        sortOrder: 4,
      },
    ],
    US: [
      {
        id: 'all',
        slug: 'all',
        label: 'Any',
        sub: 'All budgets',
        isActive: true,
        sortOrder: 1,
      },
      {
        id: 'budget',
        slug: 'budget',
        label: 'Budget',
        sub: '< $75',
        minMinor: 0,
        maxMinor: 7500,
        isActive: true,
        sortOrder: 2,
      },
      {
        id: 'mid',
        slug: 'mid',
        label: 'Mid-Range',
        sub: '$75 – $200',
        minMinor: 7500,
        maxMinor: 20000,
        isActive: true,
        sortOrder: 3,
      },
      {
        id: 'luxury',
        slug: 'luxury',
        label: 'Luxury',
        sub: '$200+',
        minMinor: 20000,
        isActive: true,
        sortOrder: 4,
      },
    ],
    EU: [
      {
        id: 'all',
        slug: 'all',
        label: 'Any',
        sub: 'All budgets',
        isActive: true,
        sortOrder: 1,
      },
      {
        id: 'budget',
        slug: 'budget',
        label: 'Budget',
        sub: '< €70',
        minMinor: 0,
        maxMinor: 7000,
        isActive: true,
        sortOrder: 2,
      },
      {
        id: 'mid',
        slug: 'mid',
        label: 'Mid-Range',
        sub: '€70 – €180',
        minMinor: 7000,
        maxMinor: 18000,
        isActive: true,
        sortOrder: 3,
      },
      {
        id: 'luxury',
        slug: 'luxury',
        label: 'Luxury',
        sub: '€180+',
        minMinor: 18000,
        isActive: true,
        sortOrder: 4,
      },
    ],
    SEA: [
      {
        id: 'all',
        slug: 'all',
        label: 'Any',
        sub: 'All budgets',
        isActive: true,
        sortOrder: 1,
      },
      {
        id: 'budget',
        slug: 'budget',
        label: 'Budget',
        sub: '< $45',
        minMinor: 0,
        maxMinor: 4500,
        isActive: true,
        sortOrder: 2,
      },
      {
        id: 'mid',
        slug: 'mid',
        label: 'Mid-Range',
        sub: '$45 – $140',
        minMinor: 4500,
        maxMinor: 14000,
        isActive: true,
        sortOrder: 3,
      },
      {
        id: 'luxury',
        slug: 'luxury',
        label: 'Luxury',
        sub: '$140+',
        minMinor: 14000,
        isActive: true,
        sortOrder: 4,
      },
    ],
  };

const OFFLINE_DATE_RANGE_AMENITIES: DiscoverFilterOption[] = [
  {
    id: 'wifi',
    slug: 'wifi',
    label: 'WiFi',
    icon: 'wifi',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'breakfast',
    slug: 'breakfast',
    label: 'Breakfast',
    icon: 'utensils',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'swimming_pool',
    slug: 'swimming_pool',
    label: 'Pool',
    icon: 'waves',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'air_conditioning',
    slug: 'air_conditioning',
    label: 'AC',
    icon: 'wind',
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'pet_friendly',
    slug: 'pet_friendly',
    label: 'Pet-Friendly',
    icon: 'heart',
    isActive: true,
    sortOrder: 5,
  },
  {
    id: 'parking',
    slug: 'parking',
    label: 'Parking',
    icon: 'car',
    isActive: true,
    sortOrder: 6,
  },
];

const OFFLINE_VEHICLE_CLASSES: DiscoverFilterOption[] = [
  {
    id: 'hatchback',
    slug: 'hatchback',
    label: 'Hatchback',
    icon: 'car',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'sedan',
    slug: 'sedan',
    label: 'Sedan',
    icon: 'car',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'suv',
    slug: 'suv',
    label: 'SUV',
    icon: 'truck',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'scooter',
    slug: 'scooter',
    label: 'Scooter',
    icon: 'navigation',
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'bike',
    slug: 'bike',
    label: 'Motorcycle / Bike',
    icon: 'navigation',
    isActive: true,
    sortOrder: 5,
  },
  {
    id: 'electric_vehicle',
    slug: 'electric_vehicle',
    label: 'EV',
    icon: 'zap',
    isActive: true,
    sortOrder: 6,
  },
];

const OFFLINE_TIME_WINDOWS: DiscoverFilterOption[] = [
  {
    id: 'morning',
    slug: 'tw_morning',
    label: 'Morning',
    sub: '6 AM – 12 PM',
    icon: 'sun',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'afternoon',
    slug: 'tw_afternoon',
    label: 'Afternoon',
    sub: '12 PM – 5 PM',
    icon: 'sun',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'evening',
    slug: 'tw_evening',
    label: 'Evening',
    sub: '5 PM – 11 PM',
    icon: 'moon',
    isActive: true,
    sortOrder: 3,
  },
];

const OFFLINE_GUIDE_LANGUAGES: DiscoverFilterOption[] = [
  {
    id: 'english',
    slug: 'english',
    label: 'English',
    isActive: true,
    sortOrder: 1,
  },
  { id: 'hindi', slug: 'hindi', label: 'Hindi', isActive: true, sortOrder: 2 },
  {
    id: 'spanish',
    slug: 'spanish',
    label: 'Spanish',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'french',
    slug: 'french',
    label: 'French',
    isActive: true,
    sortOrder: 4,
  },
];

const OFFLINE_QUICK_FILTERS: DiscoverFilterOption[] = [
  {
    id: 'zero_fee',
    slug: 'zero_fee',
    label: '0% Platform Fee',
    icon: 'sparkles',
    emoji: '✨',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'free_cancel',
    slug: 'free_cancel',
    label: 'Free Cancel',
    icon: 'shield-check',
    emoji: '🛡️',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'top_rated',
    slug: 'top_rated',
    label: 'Top Rated 4.5+',
    icon: 'star',
    emoji: '⭐',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'instant',
    slug: 'instant',
    label: 'Instant Confirm',
    icon: 'zap',
    emoji: '⚡',
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'verified',
    slug: 'verified',
    label: 'Verified Portfolio',
    icon: 'check-circle',
    emoji: '✅',
    isActive: true,
    sortOrder: 5,
  },
];

const OFFLINE_RATING_THRESHOLDS: DiscoverFilterOption[] = [
  { id: 'all', slug: 'all', label: 'Any Rating', isActive: true, sortOrder: 1 },
  { id: '4.0', slug: '4.0', label: '4.0 ★ & up', isActive: true, sortOrder: 2 },
  { id: '4.5', slug: '4.5', label: '4.5 ★ & up', isActive: true, sortOrder: 3 },
];

const OFFLINE_SORT_OPTIONS: DiscoverFilterOption[] = [
  {
    id: 'recommended',
    slug: 'recommended',
    label: 'Recommended',
    icon: 'sparkles',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'rating',
    slug: 'rating',
    label: 'Highest Rated',
    icon: 'star',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'distance',
    slug: 'distance',
    label: 'Nearest First',
    icon: 'navigation',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'price_asc',
    slug: 'price_asc',
    label: 'Price: Low to High',
    icon: 'arrow-down',
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'price_desc',
    slug: 'price_desc',
    label: 'Price: High to Low',
    icon: 'arrow-up',
    isActive: true,
    sortOrder: 5,
  },
];

const OFFLINE_KYC_DOCS: RegionalKycDocType[] = [
  {
    key: 'id_proof',
    label: 'Government Photo ID',
    hint: 'Passport / National ID / Aadhaar / PAN',
    regionCodes: ['IN', 'US', 'EU', 'SEA'],
    isActive: true,
    sortOrder: 1,
  },
  {
    key: 'payout_kyc',
    label: 'Bank / Payout KYC',
    hint: 'Cancelled cheque, bank statement or Tax/PAN verification',
    regionCodes: ['IN', 'US', 'EU', 'SEA'],
    isActive: true,
    sortOrder: 2,
  },
  {
    key: 'trade_license',
    label: 'Trade / Business License',
    hint: 'Municipal trade registration, Gumasta or LLC Certificate',
    regionCodes: ['IN', 'US', 'EU', 'SEA'],
    isActive: true,
    sortOrder: 3,
  },
  {
    key: 'gst_certificate',
    label: 'GSTIN Certificate',
    hint: 'Indian Goods & Services Tax registration certificate',
    regionCodes: ['IN'],
    isActive: true,
    sortOrder: 4,
  },
  {
    key: 'fssai_license',
    label: 'FSSAI Food License',
    hint: 'Mandatory 14-digit FSSAI registration for dining & cafes',
    regionCodes: ['IN'],
    isActive: true,
    sortOrder: 5,
  },
  {
    key: 'ein_tax_id',
    label: 'EIN / State Seller Permit',
    hint: 'IRS EIN or State Business Permit',
    regionCodes: ['US'],
    isActive: true,
    sortOrder: 6,
  },
  {
    key: 'vat_registration',
    label: 'EU VAT / Chamber Registration',
    hint: 'National Chamber & EU VAT ID',
    regionCodes: ['EU'],
    isActive: true,
    sortOrder: 7,
  },
  {
    key: 'sea_business_reg',
    label: 'SSM / ACRA / TAT Registration',
    hint: 'Regional business or tourism registration',
    regionCodes: ['SEA'],
    isActive: true,
    sortOrder: 8,
  },
  {
    key: 'vehicle_rc',
    label: 'Vehicle RC & Insurance',
    hint: 'Commercial vehicle registration & active policy',
    regionCodes: ['IN', 'US', 'EU', 'SEA'],
    isActive: true,
    sortOrder: 9,
  },
  {
    key: 'driving_license',
    label: 'Commercial Driving License',
    hint: 'Valid driver license for cab & chauffeur operators',
    regionCodes: ['IN', 'US', 'EU', 'SEA'],
    isActive: true,
    sortOrder: 10,
  },
  {
    key: 'commercial_permit',
    label: 'Commercial Transport Permit',
    hint: 'State or regional passenger carriage authorization',
    regionCodes: ['IN', 'US', 'EU', 'SEA'],
    isActive: true,
    sortOrder: 11,
  },
  {
    key: 'tourism_permit',
    label: 'Guide / Tourism Permit',
    hint: 'Official Ministry of Tourism or Heritage Guide ID',
    regionCodes: ['IN', 'US', 'EU', 'SEA'],
    isActive: true,
    sortOrder: 12,
  },
];

const OFFLINE_CANCELLATION_POLICIES: CancellationPolicyRuleDTO[] = [
  {
    id: 'cpol_flexible_24h',
    policyKey: 'flexible_24h',
    displayName: 'Flexible (Full refund ≥ 24h)',
    tiersJson: [
      { minHoursBeforeStart: 24, refundPct: 100 },
      { minHoursBeforeStart: 0, refundPct: 0 },
    ],
    summary: 'Free cancellation up to 24h before start',
    hostCancelPenaltyScore: 10,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'cpol_moderate_72h',
    policyKey: 'moderate_72h',
    displayName: 'Moderate (100% ≥ 72h, 50% ≥ 24h)',
    tiersJson: [
      { minHoursBeforeStart: 72, refundPct: 100 },
      { minHoursBeforeStart: 24, refundPct: 50 },
      { minHoursBeforeStart: 0, refundPct: 0 },
    ],
    summary: 'Free cancellation up to 72h before start',
    hostCancelPenaltyScore: 15,
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'cpol_strict',
    policyKey: 'strict',
    displayName: 'Strict (50% ≥ 7 days)',
    tiersJson: [
      { minHoursBeforeStart: 168, refundPct: 50 },
      { minHoursBeforeStart: 0, refundPct: 0 },
    ],
    summary: '50% refund up to 168h before start',
    hostCancelPenaltyScore: 20,
    isActive: true,
    sortOrder: 3,
  },
];

const OFFLINE_BUSINESS_CATEGORIES: MasterItem[] = [
  {
    id: 'cat_hotel',
    masterCategorySlug: 'business_categories',
    slug: 'hotel',
    name: 'Hotel',
    icon: 'hotel',
    description: 'Rooms, suites & boutique stays',
    metadata: {
      emoji: '🏨',
      categoryTagline: 'Rooms, suites & boutique stays',
    },
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'cat_resort',
    masterCategorySlug: 'business_categories',
    slug: 'resort',
    name: 'Resort',
    icon: 'sun',
    description: 'Retreats, villas & leisure',
    metadata: { emoji: '🌴', categoryTagline: 'Retreats, villas & leisure' },
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'cat_homestay',
    masterCategorySlug: 'business_categories',
    slug: 'homestay',
    name: 'Homestay',
    icon: 'home',
    description: 'Hosted local stays',
    metadata: { emoji: '🏡', categoryTagline: 'Hosted local stays' },
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'cat_hostel',
    masterCategorySlug: 'business_categories',
    slug: 'hostel',
    name: 'Hostel',
    icon: 'bed',
    description: 'Shared dorms & social beds',
    metadata: { emoji: '🛏️', categoryTagline: 'Shared dorms & social beds' },
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'cat_restaurant',
    masterCategorySlug: 'business_categories',
    slug: 'restaurant',
    name: 'Restaurant',
    icon: 'utensils',
    description: 'Dine-in tables & tasting menus',
    metadata: {
      emoji: '🍽️',
      categoryTagline: 'Dine-in tables & tasting menus',
    },
    isActive: true,
    sortOrder: 5,
  },
  {
    id: 'cat_cafe',
    masterCategorySlug: 'business_categories',
    slug: 'cafe',
    name: 'Cafe',
    icon: 'coffee',
    description: 'Coffee, brunch & hangouts',
    metadata: { emoji: '☕', categoryTagline: 'Coffee, brunch & hangouts' },
    isActive: true,
    sortOrder: 6,
  },
  {
    id: 'cat_cab',
    masterCategorySlug: 'business_categories',
    slug: 'cab',
    name: 'Cab / Taxi',
    icon: 'car',
    description: 'Airport & intercity transfers',
    metadata: { emoji: '🚕', categoryTagline: 'Airport & intercity transfers' },
    isActive: true,
    sortOrder: 7,
  },
  {
    id: 'cat_bike_rental',
    masterCategorySlug: 'business_categories',
    slug: 'bike_rental',
    name: 'Bike Rental',
    icon: 'navigation',
    description: 'Scooters & motorcycles',
    metadata: { emoji: '🛵', categoryTagline: 'Scooters & motorcycles' },
    isActive: true,
    sortOrder: 8,
  },
  {
    id: 'cat_car_rental',
    masterCategorySlug: 'business_categories',
    slug: 'car_rental',
    name: 'Car Rental',
    icon: 'car',
    description: 'Self-drive & chauffeur fleet',
    metadata: { emoji: '🚙', categoryTagline: 'Self-drive & chauffeur fleet' },
    isActive: true,
    sortOrder: 9,
  },
  {
    id: 'cat_tour_guide',
    masterCategorySlug: 'business_categories',
    slug: 'tour_guide',
    name: 'Tour Guide',
    icon: 'compass',
    description: 'Guided walks & local experts',
    metadata: { emoji: '🗺️', categoryTagline: 'Guided walks & local experts' },
    isActive: true,
    sortOrder: 10,
  },
  {
    id: 'cat_tour_operator',
    masterCategorySlug: 'business_categories',
    slug: 'tour_operator',
    name: 'Tour Operator',
    icon: 'map',
    description: 'Multi-day curated packages',
    metadata: { emoji: '🧭', categoryTagline: 'Multi-day curated packages' },
    isActive: true,
    sortOrder: 11,
  },
  {
    id: 'cat_activity_provider',
    masterCategorySlug: 'business_categories',
    slug: 'activity_provider',
    name: 'Activity Provider',
    icon: 'compass',
    description: 'Workshops & outdoor thrills',
    metadata: { emoji: '🏄', categoryTagline: 'Workshops & outdoor thrills' },
    isActive: true,
    sortOrder: 12,
  },
  {
    id: 'cat_shop',
    masterCategorySlug: 'business_categories',
    slug: 'shop',
    name: 'Retail & Craft',
    icon: 'shopping-bag',
    description: 'Local crafts & essentials',
    metadata: { emoji: '🛍️', categoryTagline: 'Local crafts & essentials' },
    isActive: true,
    sortOrder: 13,
  },
  {
    id: 'cat_photographer',
    masterCategorySlug: 'business_categories',
    slug: 'photographer',
    name: 'Photographer',
    icon: 'camera',
    description: 'Vacation shoots & reels',
    metadata: { emoji: '📸', categoryTagline: 'Vacation shoots & reels' },
    isActive: true,
    sortOrder: 14,
  },
];

const OFFLINE_DESTINATIONS: Record<string, MasterDestination[]> = {
  IN: [
    {
      slug: 'dest_goa',
      city: 'Goa',
      state: 'Goa',
      country: 'India',
      popular: true,
      businessCount: 42,
      isActive: true,
      sortOrder: 1,
    },
    {
      slug: 'dest_manali',
      city: 'Manali',
      state: 'Himachal Pradesh',
      country: 'India',
      popular: true,
      businessCount: 28,
      isActive: true,
      sortOrder: 2,
    },
    {
      slug: 'dest_jaipur',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      popular: true,
      businessCount: 35,
      isActive: true,
      sortOrder: 3,
    },
  ],
  US: [
    {
      slug: 'dest_nyc',
      city: 'New York',
      state: 'NY',
      country: 'United States',
      popular: true,
      businessCount: 38,
      isActive: true,
      sortOrder: 1,
    },
    {
      slug: 'dest_sf',
      city: 'San Francisco',
      state: 'CA',
      country: 'United States',
      popular: true,
      businessCount: 27,
      isActive: true,
      sortOrder: 2,
    },
  ],
  EU: [
    {
      slug: 'dest_lisbon',
      city: 'Lisbon',
      state: 'Lisbon',
      country: 'Portugal',
      popular: true,
      businessCount: 30,
      isActive: true,
      sortOrder: 1,
    },
    {
      slug: 'dest_barcelona',
      city: 'Barcelona',
      state: 'Catalonia',
      country: 'Spain',
      popular: true,
      businessCount: 34,
      isActive: true,
      sortOrder: 2,
    },
  ],
  SEA: [
    {
      slug: 'dest_bali',
      city: 'Ubud & Canggu',
      state: 'Bali',
      country: 'Indonesia',
      popular: true,
      businessCount: 39,
      isActive: true,
      sortOrder: 1,
    },
    {
      slug: 'dest_bangkok',
      city: 'Bangkok',
      state: 'Bangkok',
      country: 'Thailand',
      popular: true,
      businessCount: 36,
      isActive: true,
      sortOrder: 2,
    },
  ],
};

export function getOfflineDiscoverFiltersFallback(
  regionCode: string = 'IN',
): DiscoverFiltersPayload {
  const region = (regionCode || 'IN').toUpperCase() as MarketplaceRegionCode;
  const meta =
    MARKETPLACE_REGIONS.find(r => r.code === region) || MARKETPLACE_REGIONS[0];
  const priceBuckets =
    OFFLINE_PRICE_BUCKETS_BY_REGION[meta.code] ||
    OFFLINE_PRICE_BUCKETS_BY_REGION.US;

  const allOptionsById: Record<string, DiscoverFilterOption> = {};
  for (const opt of [
    ...OFFLINE_DATE_RANGE_AMENITIES,
    ...OFFLINE_VEHICLE_CLASSES,
    ...OFFLINE_TIME_WINDOWS,
    ...OFFLINE_GUIDE_LANGUAGES,
    ...OFFLINE_QUICK_FILTERS,
    ...priceBuckets,
    ...OFFLINE_RATING_THRESHOLDS,
    ...OFFLINE_SORT_OPTIONS,
  ]) {
    allOptionsById[opt.id] = opt;
    if (opt.slug) allOptionsById[opt.slug] = opt;
  }

  return {
    regionCode: meta.code,
    currency: meta.currency,
    priceBuckets,
    categoryFilters: {
      DATE_RANGE: OFFLINE_DATE_RANGE_AMENITIES,
      ROUTE_DISPATCH: OFFLINE_VEHICLE_CLASSES,
      TIME_SLOT: {
        timeWindows: OFFLINE_TIME_WINDOWS,
        guideLanguages: OFFLINE_GUIDE_LANGUAGES,
      },
      bySchedulingMode: {
        DATE_RANGE: OFFLINE_DATE_RANGE_AMENITIES,
        ROUTE_DISPATCH: OFFLINE_VEHICLE_CLASSES,
        TIME_SLOT: [...OFFLINE_TIME_WINDOWS, ...OFFLINE_GUIDE_LANGUAGES],
      },
    },
    ratingThresholds: OFFLINE_RATING_THRESHOLDS,
    sortOptions: OFFLINE_SORT_OPTIONS,
    quickFilters: OFFLINE_QUICK_FILTERS,
    radiusOptionsKm: [5, 15, 25, 50, 100],
    allOptionsById,
  };
}

export function buildMasterLookupIndex(
  payload?: Partial<MasterBootstrapPayload> | null,
): Record<string, MasterLookupEntry> {
  const index: Record<string, MasterLookupEntry> = {
    ...(payload?.allOptionsById || {}),
  };
  const register = (kind: string, entry: MasterLookupEntry) => {
    index[`${kind}:${entry.slug}`] = entry;
    if (entry.id && entry.id !== entry.slug) {
      index[`${kind}:${entry.id}`] = entry;
    }
    if (!index[entry.slug]) {
      index[entry.slug] = entry;
    }
  };

  const categoryBuckets: Array<[string, MasterItem[] | undefined]> = [
    ['business_categories', payload?.businessCategories],
    ['service_types', payload?.serviceTypes],
    ['price_units', payload?.priceUnits],
    ['amenities', payload?.amenities],
    ['vehicle_types', payload?.vehicleTypes],
    ['languages', payload?.languages],
    ['cuisines', payload?.cuisines],
  ];

  for (const [bucketKind, list] of categoryBuckets) {
    for (const item of list || []) {
      const kind = item.masterCategorySlug || item.categorySlug || bucketKind;
      register(kind, {
        id: item.id,
        kind,
        slug: item.slug,
        label: item.name,
        sub: item.description || undefined,
        icon: item.icon || undefined,
        emoji:
          typeof item.metadata?.emoji === 'string'
            ? item.metadata.emoji
            : undefined,
        isActive: item.isActive !== false,
        sortOrder: item.sortOrder ?? 0,
        translations: item.translations,
        metadata: item.metadata ?? null,
      });
    }
  }

  for (const doc of payload?.kycDocumentTypes || []) {
    register('kyc', {
      id: doc.key,
      kind: 'kyc',
      slug: doc.key,
      label: doc.label,
      sub: doc.hint,
      icon: 'shield-check',
      isActive: doc.isActive !== false,
      sortOrder: doc.sortOrder ?? 0,
      translations: doc.translations,
    });
  }

  for (const pol of payload?.cancellationPolicies || []) {
    register('policy', {
      id: pol.id,
      kind: 'policy',
      slug: pol.policyKey,
      label: pol.displayName,
      sub: pol.summary,
      icon: 'shield-check',
      isActive: pol.isActive !== false,
      sortOrder: pol.sortOrder ?? 0,
      translations: pol.translations,
      metadata: {
        tiersJson: pol.tiersJson,
        hostCancelPenaltyScore: pol.hostCancelPenaltyScore,
      },
    });
  }

  for (const [key, opt] of Object.entries(
    payload?.discoverFilters?.allOptionsById || {},
  )) {
    register('filter', {
      id: opt.id || key,
      kind: 'filter',
      slug: opt.slug || key,
      label: opt.label,
      sub: opt.sub,
      icon: opt.icon,
      emoji: opt.emoji,
      isActive: opt.isActive !== false,
      sortOrder: opt.sortOrder ?? 0,
      translations: opt.translations,
      metadata: opt.metadata ?? null,
    });
  }

  return index;
}

export function getOfflineMasterBootstrapFallback(
  regionCode: string = 'IN',
): MasterBootstrapPayload {
  const region = (regionCode || 'IN').toUpperCase() as MarketplaceRegionCode;
  const meta =
    MARKETPLACE_REGIONS.find(r => r.code === region) || MARKETPLACE_REGIONS[0];
  const discoverFilters = getOfflineDiscoverFiltersFallback(meta.code);
  const priceUnits: MasterItem[] = MASTER_PRICE_UNITS.map(u => ({
    id: `item_${u.slug}`,
    masterCategorySlug: 'price_units',
    slug: u.slug,
    name: u.name,
    description: u.description,
    icon: 'tag',
    metadata: { serviceTypes: u.serviceTypes, categories: u.categories },
    isActive: true,
  }));

  const kycDocumentTypes = OFFLINE_KYC_DOCS.filter(
    d => !d.regionCodes || d.regionCodes.includes(meta.code),
  );

  const partial: MasterBootstrapPayload = {
    version: 'offline-fallback-v1',
    regionCode: meta.code,
    regionMeta: {
      regionCode: meta.code,
      displayName: meta.label,
      defaultCurrency: meta.currency,
      countryCodes: [meta.code],
      marketplaceEnabled: true,
      checkoutEnabled: true,
    },
    generatedAt: new Date(0).toISOString(),
    categories: [],
    businessCategories: OFFLINE_BUSINESS_CATEGORIES,
    serviceTypes: [],
    priceUnits,
    amenities: [],
    vehicleTypes: [],
    languages: [],
    cuisines: [],
    destinations: OFFLINE_DESTINATIONS[meta.code] || OFFLINE_DESTINATIONS.IN,
    blueprints: [],
    cancellationPolicies: OFFLINE_CANCELLATION_POLICIES,
    kycDocumentTypes,
    discoverFilters,
    allOptionsById: {},
  };

  partial.allOptionsById = buildMasterLookupIndex(partial);
  return partial;
}

const OFFLINE_GEO_COUNTRIES: MasterCountry[] = [
  {
    iso2: 'IN',
    iso3: 'IND',
    name: 'India',
    phoneCode: '+91',
    currency: 'INR',
    currencySymbol: '₹',
    region: 'Asia',
    marketplaceRegion: 'IN',
    emoji: '🇮🇳',
  },
  {
    iso2: 'US',
    iso3: 'USA',
    name: 'United States',
    phoneCode: '+1',
    currency: 'USD',
    currencySymbol: '$',
    region: 'Americas',
    marketplaceRegion: 'US',
    emoji: '🇺🇸',
  },
  {
    iso2: 'FR',
    iso3: 'FRA',
    name: 'France',
    phoneCode: '+33',
    currency: 'EUR',
    currencySymbol: '€',
    region: 'Europe',
    marketplaceRegion: 'EU',
    emoji: '🇫🇷',
  },
  {
    iso2: 'PT',
    iso3: 'PRT',
    name: 'Portugal',
    phoneCode: '+351',
    currency: 'EUR',
    currencySymbol: '€',
    region: 'Europe',
    marketplaceRegion: 'EU',
    emoji: '🇵🇹',
  },
  {
    iso2: 'ES',
    iso3: 'ESP',
    name: 'Spain',
    phoneCode: '+34',
    currency: 'EUR',
    currencySymbol: '€',
    region: 'Europe',
    marketplaceRegion: 'EU',
    emoji: '🇪🇸',
  },
  {
    iso2: 'GB',
    iso3: 'GBR',
    name: 'United Kingdom',
    phoneCode: '+44',
    currency: 'GBP',
    currencySymbol: '£',
    region: 'Europe',
    marketplaceRegion: 'EU',
    emoji: '🇬🇧',
  },
  {
    iso2: 'TH',
    iso3: 'THA',
    name: 'Thailand',
    phoneCode: '+66',
    currency: 'THB',
    currencySymbol: '฿',
    region: 'Asia',
    marketplaceRegion: 'SEA',
    emoji: '🇹🇭',
  },
  {
    iso2: 'ID',
    iso3: 'IDN',
    name: 'Indonesia',
    phoneCode: '+62',
    currency: 'IDR',
    currencySymbol: 'Rp',
    region: 'Asia',
    marketplaceRegion: 'SEA',
    emoji: '🇮🇩',
  },
  {
    iso2: 'SG',
    iso3: 'SGP',
    name: 'Singapore',
    phoneCode: '+65',
    currency: 'SGD',
    currencySymbol: 'S$',
    region: 'Asia',
    marketplaceRegion: 'SEA',
    emoji: '🇸🇬',
  },
  {
    iso2: 'VN',
    iso3: 'VNM',
    name: 'Vietnam',
    phoneCode: '+84',
    currency: 'VND',
    currencySymbol: '₫',
    region: 'Asia',
    marketplaceRegion: 'SEA',
    emoji: '🇻🇳',
  },
];

const OFFLINE_GEO_STATES: Record<string, MasterState[]> = {
  IN: [
    { countryIso2: 'IN', stateCode: 'GA', name: 'Goa' },
    { countryIso2: 'IN', stateCode: 'HP', name: 'Himachal Pradesh' },
    { countryIso2: 'IN', stateCode: 'RJ', name: 'Rajasthan' },
    { countryIso2: 'IN', stateCode: 'KL', name: 'Kerala' },
    { countryIso2: 'IN', stateCode: 'UK', name: 'Uttarakhand' },
    { countryIso2: 'IN', stateCode: 'MH', name: 'Maharashtra' },
    { countryIso2: 'IN', stateCode: 'KA', name: 'Karnataka' },
    { countryIso2: 'IN', stateCode: 'DL', name: 'Delhi' },
  ],
  US: [
    { countryIso2: 'US', stateCode: 'CA', name: 'California' },
    { countryIso2: 'US', stateCode: 'NY', name: 'New York' },
    { countryIso2: 'US', stateCode: 'FL', name: 'Florida' },
    { countryIso2: 'US', stateCode: 'TX', name: 'Texas' },
  ],
  FR: [{ countryIso2: 'FR', stateCode: 'IDF', name: 'Île-de-France' }],
  PT: [{ countryIso2: 'PT', stateCode: '11', name: 'Lisbon District' }],
  ES: [{ countryIso2: 'ES', stateCode: 'CT', name: 'Catalonia' }],
  GB: [{ countryIso2: 'GB', stateCode: 'ENG', name: 'England' }],
  TH: [
    { countryIso2: 'TH', stateCode: '10', name: 'Bangkok' },
    { countryIso2: 'TH', stateCode: '83', name: 'Phuket' },
  ],
  ID: [{ countryIso2: 'ID', stateCode: 'BA', name: 'Bali' }],
  SG: [{ countryIso2: 'SG', stateCode: '01', name: 'Central Singapore' }],
  VN: [{ countryIso2: 'VN', stateCode: 'HN', name: 'Hanoi' }],
};

const OFFLINE_GEO_CITIES: Record<string, MasterCity[]> = {
  'IN:GA': [
    {
      countryIso2: 'IN',
      stateCode: 'GA',
      stateName: 'Goa',
      name: 'Panaji',
      lat: 15.49093,
      lng: 73.82785,
    },
    {
      countryIso2: 'IN',
      stateCode: 'GA',
      stateName: 'Goa',
      name: 'Calangute',
      lat: 15.5439,
      lng: 73.7553,
    },
    {
      countryIso2: 'IN',
      stateCode: 'GA',
      stateName: 'Goa',
      name: 'Margao',
      lat: 15.2832,
      lng: 73.9862,
    },
  ],
  'IN:HP': [
    {
      countryIso2: 'IN',
      stateCode: 'HP',
      stateName: 'Himachal Pradesh',
      name: 'Manali',
      lat: 32.2432,
      lng: 77.1892,
    },
    {
      countryIso2: 'IN',
      stateCode: 'HP',
      stateName: 'Himachal Pradesh',
      name: 'Shimla',
      lat: 31.1048,
      lng: 77.1734,
    },
  ],
  'IN:RJ': [
    {
      countryIso2: 'IN',
      stateCode: 'RJ',
      stateName: 'Rajasthan',
      name: 'Jaipur',
      lat: 26.9124,
      lng: 75.7873,
    },
    {
      countryIso2: 'IN',
      stateCode: 'RJ',
      stateName: 'Rajasthan',
      name: 'Udaipur',
      lat: 24.5854,
      lng: 73.7125,
    },
  ],
  'IN:KL': [
    {
      countryIso2: 'IN',
      stateCode: 'KL',
      stateName: 'Kerala',
      name: 'Munnar',
      lat: 10.0889,
      lng: 77.0595,
    },
    {
      countryIso2: 'IN',
      stateCode: 'KL',
      stateName: 'Kerala',
      name: 'Kochi',
      lat: 9.9312,
      lng: 76.2673,
    },
  ],
  'IN:UK': [
    {
      countryIso2: 'IN',
      stateCode: 'UK',
      stateName: 'Uttarakhand',
      name: 'Rishikesh',
      lat: 30.0869,
      lng: 78.2676,
    },
  ],
  'IN:MH': [
    {
      countryIso2: 'IN',
      stateCode: 'MH',
      stateName: 'Maharashtra',
      name: 'Mumbai',
      lat: 19.076,
      lng: 72.8777,
    },
    {
      countryIso2: 'IN',
      stateCode: 'MH',
      stateName: 'Maharashtra',
      name: 'Pune',
      lat: 18.5204,
      lng: 73.8567,
    },
  ],
  'IN:KA': [
    {
      countryIso2: 'IN',
      stateCode: 'KA',
      stateName: 'Karnataka',
      name: 'Bengaluru',
      lat: 12.9716,
      lng: 77.5946,
    },
  ],
  'IN:DL': [
    {
      countryIso2: 'IN',
      stateCode: 'DL',
      stateName: 'Delhi',
      name: 'New Delhi',
      lat: 28.6139,
      lng: 77.209,
    },
  ],
  'US:CA': [
    {
      countryIso2: 'US',
      stateCode: 'CA',
      stateName: 'California',
      name: 'San Francisco',
      lat: 37.77493,
      lng: -122.41942,
    },
    {
      countryIso2: 'US',
      stateCode: 'CA',
      stateName: 'California',
      name: 'Los Angeles',
      lat: 34.05223,
      lng: -118.24368,
    },
  ],
  'US:NY': [
    {
      countryIso2: 'US',
      stateCode: 'NY',
      stateName: 'New York',
      name: 'New York City',
      lat: 40.71278,
      lng: -74.00597,
    },
  ],
  'US:FL': [
    {
      countryIso2: 'US',
      stateCode: 'FL',
      stateName: 'Florida',
      name: 'Miami',
      lat: 25.76168,
      lng: -80.19179,
    },
  ],
  'US:TX': [
    {
      countryIso2: 'US',
      stateCode: 'TX',
      stateName: 'Texas',
      name: 'Austin',
      lat: 30.26715,
      lng: -97.74306,
    },
  ],
  'FR:IDF': [
    {
      countryIso2: 'FR',
      stateCode: 'IDF',
      stateName: 'Île-de-France',
      name: 'Paris',
      lat: 48.85661,
      lng: 2.35222,
    },
  ],
  'PT:11': [
    {
      countryIso2: 'PT',
      stateCode: '11',
      stateName: 'Lisbon District',
      name: 'Lisbon',
      lat: 38.72225,
      lng: -9.13934,
    },
  ],
  'ES:CT': [
    {
      countryIso2: 'ES',
      stateCode: 'CT',
      stateName: 'Catalonia',
      name: 'Barcelona',
      lat: 41.38506,
      lng: 2.1734,
    },
  ],
  'GB:ENG': [
    {
      countryIso2: 'GB',
      stateCode: 'ENG',
      stateName: 'England',
      name: 'London',
      lat: 51.50735,
      lng: -0.12776,
    },
  ],
  'TH:10': [
    {
      countryIso2: 'TH',
      stateCode: '10',
      stateName: 'Bangkok',
      name: 'Bangkok',
      lat: 13.75633,
      lng: 100.50177,
    },
  ],
  'TH:83': [
    {
      countryIso2: 'TH',
      stateCode: '83',
      stateName: 'Phuket',
      name: 'Patong',
      lat: 7.8961,
      lng: 98.2966,
    },
  ],
  'ID:BA': [
    {
      countryIso2: 'ID',
      stateCode: 'BA',
      stateName: 'Bali',
      name: 'Ubud',
      lat: -8.50685,
      lng: 115.26248,
    },
    {
      countryIso2: 'ID',
      stateCode: 'BA',
      stateName: 'Bali',
      name: 'Canggu',
      lat: -8.64782,
      lng: 115.13852,
    },
  ],
  'SG:01': [
    {
      countryIso2: 'SG',
      stateCode: '01',
      stateName: 'Central Singapore',
      name: 'Singapore',
      lat: 1.35208,
      lng: 103.81984,
    },
  ],
  'VN:HN': [
    {
      countryIso2: 'VN',
      stateCode: 'HN',
      stateName: 'Hanoi',
      name: 'Hanoi',
      lat: 21.02776,
      lng: 105.83416,
    },
  ],
};

export function getOfflineGeoCountries(): MasterCountry[] {
  return OFFLINE_GEO_COUNTRIES;
}

export function getOfflineGeoStates(iso2OrName?: string): MasterState[] {
  const needle = String(iso2OrName || '')
    .trim()
    .toUpperCase();
  const matched = OFFLINE_GEO_COUNTRIES.find(
    c => c.iso2 === needle || c.name.toUpperCase() === needle,
  );
  return OFFLINE_GEO_STATES[matched?.iso2 || needle] || [];
}

export function getOfflineGeoCities(
  iso2OrName?: string,
  stateCodeOrName?: string,
): MasterCity[] {
  const cNeedle = String(iso2OrName || '')
    .trim()
    .toUpperCase();
  const sNeedle = String(stateCodeOrName || '')
    .trim()
    .toUpperCase();
  const matchedCountry = OFFLINE_GEO_COUNTRIES.find(
    c => c.iso2 === cNeedle || c.name.toUpperCase() === cNeedle,
  );
  const iso2 = matchedCountry?.iso2 || cNeedle;
  const states = OFFLINE_GEO_STATES[iso2] || [];
  const matchedState = states.find(
    s =>
      s.stateCode.toUpperCase() === sNeedle || s.name.toUpperCase() === sNeedle,
  );
  const stateCode = matchedState?.stateCode || sNeedle;
  return OFFLINE_GEO_CITIES[`${iso2}:${stateCode}`] || [];
}
