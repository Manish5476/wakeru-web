import { create } from 'zustand';
import type { QueryClient } from '@tanstack/react-query';
import {
  getRegionCode as readClientRegionCode,
  setRegionCode as writeClientRegionCode,
  type RegionCode,
} from '@/api/client';

export type MarketplaceRegionCode = RegionCode;
export type SupportedLanguageCode = 'en' | 'hi' | 'es' | 'fr';

export interface MarketplaceRegionOption {
  code: MarketplaceRegionCode;
  label: string;
  currency: string;
  symbol: string;
  flag: string;
  paymentRail: string;
  defaultLocale: string;
  defaultTimezone: string;
  defaultCountryCode: string;
}

export const MARKETPLACE_REGIONS: MarketplaceRegionOption[] = [
  {
    code: 'IN',
    label: 'India',
    currency: 'INR',
    symbol: '₹',
    flag: '🇮🇳',
    paymentRail: 'Razorpay Route & UPI',
    defaultLocale: 'en-IN',
    defaultTimezone: 'Asia/Kolkata',
    defaultCountryCode: 'IN',
  },
  {
    code: 'US',
    label: 'United States',
    currency: 'USD',
    symbol: '$',
    flag: '🇺🇸',
    paymentRail: 'Stripe Connect',
    defaultLocale: 'en-US',
    defaultTimezone: 'America/New_York',
    defaultCountryCode: 'US',
  },
  {
    code: 'EU',
    label: 'Europe',
    currency: 'EUR',
    symbol: '€',
    flag: '🇪🇺',
    paymentRail: 'Stripe Connect SEPA',
    defaultLocale: 'en-GB',
    defaultTimezone: 'Europe/Paris',
    defaultCountryCode: 'FR',
  },
  {
    code: 'SEA',
    label: 'Southeast Asia',
    currency: 'SGD',
    symbol: 'S$',
    flag: '🇸🇬',
    paymentRail: 'Stripe Connect APAC',
    defaultLocale: 'en-SG',
    defaultTimezone: 'Asia/Singapore',
    defaultCountryCode: 'SG',
  },
];

export const COMMON_TIMEZONES = [
  'Asia/Kolkata',
  'America/New_York',
  'America/Los_Angeles',
  'America/Chicago',
  'Europe/London',
  'Europe/Paris',
  'Europe/Madrid',
  'Asia/Singapore',
  'Asia/Dubai',
  'Asia/Bangkok',
  'Asia/Tokyo',
  'Australia/Sydney',
  'UTC',
] as const;

export const SUPPORTED_CURRENCIES = [
  'INR',
  'USD',
  'EUR',
  'GBP',
  'SGD',
  'AED',
  'THB',
  'AUD',
  'CAD',
  'JPY',
  'CHF',
] as const;

const REGION_STORAGE_KEY = 'wakeru_active_region_code_v1';
const LANG_STORAGE_KEY = 'wakeru_active_language_v1';
const CURRENCY_STORAGE_KEY = 'wakeru_active_currency_v1';
const TZ_STORAGE_KEY = 'wakeru_active_timezone_v1';

export function isValidRegionCode(val: unknown): val is MarketplaceRegionCode {
  return val === 'IN' || val === 'US' || val === 'EU' || val === 'SEA';
}

export function isValidLanguageCode(val: unknown): val is SupportedLanguageCode {
  return val === 'en' || val === 'hi' || val === 'es' || val === 'fr';
}

export function normalizeLanguageCode(raw?: string | null): SupportedLanguageCode {
  if (!raw) return 'en';
  const base = raw.toLowerCase().split(/[-_]/)[0];
  return isValidLanguageCode(base) ? base : 'en';
}

export function getRegionMeta(
  code: MarketplaceRegionCode,
): MarketplaceRegionOption {
  return (
    MARKETPLACE_REGIONS.find((r) => r.code === code) || MARKETPLACE_REGIONS[0]
  );
}

export function resolveLocaleTag(
  language: SupportedLanguageCode,
  regionCode: MarketplaceRegionCode,
): string {
  if (language === 'hi') return 'hi-IN';
  if (language === 'es') return 'es-ES';
  if (language === 'fr') return 'fr-FR';
  return getRegionMeta(regionCode).defaultLocale;
}

function readStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
}

function loadInitialRegion(): MarketplaceRegionCode {
  const saved = readStorage(REGION_STORAGE_KEY);
  if (isValidRegionCode(saved)) {
    void writeClientRegionCode(saved);
    return saved;
  }
  const cookieRegion = readClientRegionCode();
  return isValidRegionCode(cookieRegion) ? cookieRegion : 'IN';
}

function loadInitialLanguage(): SupportedLanguageCode {
  const saved = readStorage(LANG_STORAGE_KEY);
  if (saved) return normalizeLanguageCode(saved);
  if (typeof navigator !== 'undefined' && navigator.language) {
    return normalizeLanguageCode(navigator.language);
  }
  return 'en';
}

function loadInitialCurrency(regionCode: MarketplaceRegionCode): string {
  const saved = readStorage(CURRENCY_STORAGE_KEY);
  if (saved && /^[A-Z]{3}$/.test(saved.toUpperCase())) {
    return saved.toUpperCase();
  }
  return getRegionMeta(regionCode).currency;
}

function loadInitialTimezone(regionCode: MarketplaceRegionCode): string {
  const saved = readStorage(TZ_STORAGE_KEY);
  if (saved) return saved;
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (resolved) return resolved;
  } catch {
    // ignore Intl fallback error
  }
  return getRegionMeta(regionCode).defaultTimezone;
}

interface RegionStoreState {
  regionCode: MarketplaceRegionCode;
  language: SupportedLanguageCode;
  locale: string;
  currency: string;
  timezone: string;
  countryCode: string;
  hydrated: boolean;
  rehydrate: () => void;
  setRegionCode: (
    next: MarketplaceRegionCode,
    queryClient?: QueryClient,
  ) => void;
  setLanguage: (next: string, queryClient?: QueryClient) => void;
  setCurrency: (next: string, queryClient?: QueryClient) => void;
  setTimezone: (next: string) => void;
  setCountryCode: (next: string) => void;
  syncFromPreferences: (prefs?: {
    currency?: string;
    language?: string;
    timezone?: string;
    regionCode?: string;
  }) => void;
}

const DEFAULT_REGION: MarketplaceRegionCode = 'IN';
const DEFAULT_LANGUAGE: SupportedLanguageCode = 'en';
const DEFAULT_META = getRegionMeta(DEFAULT_REGION);

export const useRegionStore = create<RegionStoreState>((set, get) => ({
  regionCode: DEFAULT_REGION,
  language: DEFAULT_LANGUAGE,
  locale: resolveLocaleTag(DEFAULT_LANGUAGE, DEFAULT_REGION),
  currency: DEFAULT_META.currency,
  timezone: DEFAULT_META.defaultTimezone,
  countryCode: DEFAULT_META.defaultCountryCode,
  hydrated: false,

  rehydrate: () => {
    const nextRegion = loadInitialRegion();
    const nextLang = loadInitialLanguage();
    const nextCurrency = loadInitialCurrency(nextRegion);
    const nextTimezone = loadInitialTimezone(nextRegion);
    const nextMeta = getRegionMeta(nextRegion);
    set({
      regionCode: nextRegion,
      language: nextLang,
      locale: resolveLocaleTag(nextLang, nextRegion),
      currency: nextCurrency,
      timezone: nextTimezone,
      countryCode: nextMeta.defaultCountryCode,
      hydrated: true,
    });
  },

  setRegionCode: (next, queryClient) => {
    const normalized = isValidRegionCode(next) ? next : 'IN';
    const meta = getRegionMeta(normalized);
    const { language } = get();
    void writeClientRegionCode(normalized);
    writeStorage(REGION_STORAGE_KEY, normalized);
    writeStorage(CURRENCY_STORAGE_KEY, meta.currency);
    set({
      regionCode: normalized,
      currency: meta.currency,
      countryCode: meta.defaultCountryCode,
      locale: resolveLocaleTag(language, normalized),
    });
    if (queryClient) {
      void queryClient.invalidateQueries({ queryKey: ['local'] });
      void queryClient.invalidateQueries({ queryKey: ['discover'] });
      void queryClient.invalidateQueries({ queryKey: ['master'] });
      void queryClient.invalidateQueries({ queryKey: ['subscription'] });
    }
  },

  setLanguage: (next, queryClient) => {
    const lang = normalizeLanguageCode(next);
    const { regionCode } = get();
    writeStorage(LANG_STORAGE_KEY, lang);
    set({
      language: lang,
      locale: resolveLocaleTag(lang, regionCode),
    });
    if (queryClient) {
      void queryClient.invalidateQueries({ queryKey: ['local', 'master'] });
    }
  },

  setCurrency: (next, queryClient) => {
    const upper = String(next || 'INR').trim().toUpperCase();
    const valid = /^[A-Z]{3}$/.test(upper) ? upper : 'INR';
    writeStorage(CURRENCY_STORAGE_KEY, valid);
    set({ currency: valid });
    if (queryClient) {
      void queryClient.invalidateQueries({ queryKey: ['local', 'master', 'fx-rates'] });
    }
  },

  setTimezone: (next) => {
    const clean = String(next || '').trim();
    if (!clean) return;
    writeStorage(TZ_STORAGE_KEY, clean);
    set({ timezone: clean });
  },

  setCountryCode: (next) => {
    const upper = String(next || '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(upper)) {
      set({ countryCode: upper });
    }
  },

  syncFromPreferences: (prefs) => {
    if (!prefs) return;
    set((state) => {
      const nextRegion = isValidRegionCode(prefs.regionCode)
        ? prefs.regionCode
        : state.regionCode;
      const nextLang = prefs.language
        ? normalizeLanguageCode(prefs.language)
        : state.language;
      const nextCurrency =
        prefs.currency && /^[A-Z]{3}$/.test(prefs.currency.toUpperCase())
          ? prefs.currency.toUpperCase()
          : state.currency;
      const nextTimezone = prefs.timezone?.trim() || state.timezone;

      if (isValidRegionCode(prefs.regionCode)) {
        void writeClientRegionCode(nextRegion);
        writeStorage(REGION_STORAGE_KEY, nextRegion);
      }
      if (prefs.language) writeStorage(LANG_STORAGE_KEY, nextLang);
      if (prefs.currency) writeStorage(CURRENCY_STORAGE_KEY, nextCurrency);
      if (prefs.timezone) writeStorage(TZ_STORAGE_KEY, nextTimezone);

      return {
        regionCode: nextRegion,
        language: nextLang,
        currency: nextCurrency,
        timezone: nextTimezone,
        locale: resolveLocaleTag(nextLang, nextRegion),
      };
    });
  },
}));
