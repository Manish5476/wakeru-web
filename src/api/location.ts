import apiClient, { ApiResponse } from './client';
import { normalizeLocationResults } from './schemas';

export type LocationSearchItem = ReturnType<typeof normalizeLocationResults>[number];

export const locationApi = {
  getLocationInfo: (
    lat: number,
    lng: number,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get('/location/reverse-geocode', { params: { lat, lng } }),

  searchLocations: async (
    query: string,
  ): Promise<ApiResponse<LocationSearchItem[]>> => {
    const res = await apiClient.get<
      ApiResponse<
        LocationSearchItem[] | { results?: LocationSearchItem[]; items?: LocationSearchItem[] }
      >
    >('/location/search', { params: { q: query } });
    return {
      ...res,
      data: normalizeLocationResults(res.data),
    };
  },

  checkNearbyStops: async (
    tripId: string,
    lat: number,
    lng: number,
  ): Promise<ApiResponse<LocationSearchItem[]>> => {
    const res = await apiClient.get<
      ApiResponse<
        LocationSearchItem[] | { results?: LocationSearchItem[]; items?: LocationSearchItem[] }
      >
    >(`/location/nearby-stops/${tripId}`, { params: { lat, lng } });
    return {
      ...res,
      data: normalizeLocationResults(res.data),
    };
  },

  suggestStop: (
    tripId: string,
    lat: number,
    lng: number,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get(`/location/suggest-stop/${tripId}`, { params: { lat, lng } }),

  getSupportedCountries: (): Promise<ApiResponse<Array<Record<string, unknown>>>> =>
    apiClient.get('/location/countries'),

  getCurrencyInfo: (
    countryCode: string,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get(`/location/currency/${encodeURIComponent(countryCode)}`),
};
