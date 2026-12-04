import { create } from 'zustand';
import type { QueryClient } from '@tanstack/react-query';
import {
  getRegionCode as readClientRegionCode,
  setRegionCode as writeClientRegionCode,
  type RegionCode,
} from '@/api/client';

export type MarketplaceRegionCode = RegionCode;

export interface MarketplaceRegionOption {
  code: MarketplaceRegionCode;
  label: string;
  currency: string;
  symbol: string;
  flag: string;
  paymentRail: string;
}

export const MARKETPLACE_REGIONS: MarketplaceRegionOption[] = [
  {
    code: 'IN',
    label: 'India',
    currency: 'INR',
    symbol: '₹',
    flag: '🇮🇳',
    paymentRail: 'Razorpay Route & UPI',
  },
  {
    code: 'US',
    label: 'United States',
    currency: 'USD',
    symbol: '$',
    flag: '🇺🇸',
    paymentRail: 'Stripe Connect',
  },
  {
    code: 'EU',
    label: 'Europe',
    currency: 'EUR',
    symbol: '€',
    flag: '🇪🇺',
    paymentRail: 'Stripe Connect SEPA',
  },
  {
    code: 'SEA',
    label: 'Southeast Asia',
    currency: 'SGD',
    symbol: 'S$',
    flag: '🇸🇬',
    paymentRail: 'Stripe Connect APAC',
  },
];

const REGION_STORAGE_KEY = 'wakeru_active_region_code_v1';

export function isValidRegionCode(val: unknown): val is MarketplaceRegionCode {
  return val === 'IN' || val === 'US' || val === 'EU' || val === 'SEA';
}

export function getRegionMeta(
  code: MarketplaceRegionCode,
): MarketplaceRegionOption {
  return (
    MARKETPLACE_REGIONS.find((r) => r.code === code) || MARKETPLACE_REGIONS[0]
  );
}

function loadInitialRegion(): MarketplaceRegionCode {
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(REGION_STORAGE_KEY);
      if (isValidRegionCode(saved)) {
        void writeClientRegionCode(saved);
        return saved;
      }
    } catch {
      // ignore storage errors
    }
  }
  const cookieRegion = readClientRegionCode();
  return isValidRegionCode(cookieRegion) ? cookieRegion : 'IN';
}

interface RegionStoreState {
  regionCode: MarketplaceRegionCode;
  setRegionCode: (
    next: MarketplaceRegionCode,
    queryClient?: QueryClient,
  ) => void;
}

export const useRegionStore = create<RegionStoreState>((set) => ({
  regionCode: loadInitialRegion(),
  setRegionCode: (next, queryClient) => {
    const normalized = isValidRegionCode(next) ? next : 'IN';
    void writeClientRegionCode(normalized);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(REGION_STORAGE_KEY, normalized);
      } catch {
        // ignore storage errors
      }
    }
    set({ regionCode: normalized });
    if (queryClient) {
      void queryClient.invalidateQueries({ queryKey: ['local'] });
      void queryClient.invalidateQueries({ queryKey: ['discover'] });
      void queryClient.invalidateQueries({ queryKey: ['master'] });
    }
  },
}));
