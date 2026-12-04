import apiClient, { ApiResponse } from './client';

export const locationApi = {
  getLocationInfo: (
    lat: number,
    lng: number,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get('/location/reverse-geocode', { params: { lat, lng } }),

  searchLocations: (
    query: string,
  ): Promise<ApiResponse<Array<Record<string, unknown>>>> =>
    apiClient.get('/location/search', { params: { q: query } }),

  checkNearbyStops: (
    tripId: string,
    lat: number,
    lng: number,
  ): Promise<ApiResponse<Array<Record<string, unknown>>>> =>
    apiClient.get(`/location/nearby-stops/${tripId}`, { params: { lat, lng } }),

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
