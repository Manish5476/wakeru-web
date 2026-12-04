import apiClient, { getApiBaseUrl, getRegionCode } from './client';
import type {
  DiscoverFiltersPayload,
  MasterBootstrapPayload,
  MasterCategory,
  MasterCity,
  MasterCountry,
  MasterDestination,
  MasterFxRates,
  MasterItem,
  MasterState,
  ServiceBlueprint,
} from '@/types/local.types';

export interface BootstrapFetchResult {
  status: number;
  etag?: string | null;
  data?: {
    success: boolean;
    version?: string;
    data: MasterBootstrapPayload;
  };
}

export const localMasterApi = {
  getBootstrap: async (
    region?: string,
    etag?: string,
  ): Promise<BootstrapFetchResult> => {
    const query = region ? `?region=${encodeURIComponent(region)}` : '';
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Region-Code': getRegionCode(),
    };
    if (etag) {
      headers['If-None-Match'] = etag;
    }
    const response = await fetch(
      `${getApiBaseUrl()}/master/bootstrap${query}`,
      {
        method: 'GET',
        headers,
        credentials: 'include',
        cache: 'no-store',
      },
    );
    const responseEtag = response.headers.get('etag');
    if (response.status === 304) {
      return { status: 304, etag: responseEtag || etag };
    }
    const data = (await response.json()) as BootstrapFetchResult['data'];
    return {
      status: response.status,
      etag: responseEtag,
      data,
    };
  },

  getDiscoverFilters: (region?: string) =>
    apiClient.get<{ success: boolean; data: DiscoverFiltersPayload }>(
      '/master/discover-filters',
      {
        params: region ? { region } : undefined,
      },
    ),

  getCategories: () =>
    apiClient.get<{ success: boolean; data: MasterCategory[] }>(
      '/master/categories',
    ),

  getBusinessCategories: () =>
    apiClient.get<{ success: boolean; data: MasterItem[] }>(
      '/master/business-categories',
    ),

  getCategoryItems: (slug: string) =>
    apiClient.get<{ success: boolean; data: MasterItem[] }>(
      `/master/categories/${slug}/items`,
    ),

  getAmenities: (category?: string) =>
    apiClient.get<{ success: boolean; data: MasterItem[] }>(
      '/master/amenities',
      {
        params: { category },
      },
    ),

  getPriceUnits: (serviceType?: string, category?: string) =>
    apiClient.get<{ success: boolean; data: MasterItem[] }>('/master/units', {
      params: { serviceType, category },
    }),

  getDestinations: () =>
    apiClient.get<{ success: boolean; data: MasterDestination[] }>(
      '/master/destinations',
    ),

  getBlueprints: () =>
    apiClient.get<{ success: boolean; data: ServiceBlueprint[] }>(
      '/master/blueprints',
    ),

  getBlueprintBySlug: (slug: string) =>
    apiClient.get<{ success: boolean; data: ServiceBlueprint }>(
      `/master/blueprints/${encodeURIComponent(slug)}`,
    ),

  getGeoCountries: () =>
    apiClient.get<{ success: boolean; data: MasterCountry[] }>(
      '/master/geo/countries',
    ),

  getGeoStates: (iso2: string) =>
    apiClient.get<{ success: boolean; data: MasterState[] }>(
      `/master/geo/countries/${encodeURIComponent(iso2)}/states`,
    ),

  getGeoCities: (iso2: string, stateCode: string) =>
    apiClient.get<{ success: boolean; data: MasterCity[] }>(
      `/master/geo/countries/${encodeURIComponent(iso2)}/states/${encodeURIComponent(stateCode)}/cities`,
    ),

  getFxRates: (base = 'INR', symbols?: string[]) =>
    apiClient.get<{ success: boolean; data: MasterFxRates }>(
      '/master/fx-rates',
      {
        params: {
          base,
          ...(symbols && symbols.length > 0
            ? { symbols: symbols.join(',') }
            : {}),
        },
      },
    ),
};

export const localServicesApi = {
  getServiceTypes: (category: string) =>
    apiClient.get<{ success: boolean; data: string[] }>('/services/types', {
      params: { category },
    }),
};

export const masterApi = localMasterApi;
export const servicesApi = localServicesApi;
