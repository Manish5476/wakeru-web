import apiClient, { ApiResponse } from './client';

export interface SharedExpensesParams {
  page?: number;
  limit?: number;
  status?: string;
  category?: string;
  tripId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  [key: string]: string | number | boolean | undefined;
}

export interface SharedTripsParams {
  page?: number;
  limit?: number;
  [key: string]: string | number | boolean | undefined;
}

export const personApi = {
  getPersonDetail: (
    userId: string,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get(`/person/${userId}`),

  getPersonProfile: (
    userId: string,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get(`/person/${userId}/profile`),

  getSharedExpenses: (
    userId: string,
    params?: SharedExpensesParams,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get(`/person/${userId}/expenses`, { params }),

  getSharedTrips: (
    userId: string,
    params?: SharedTripsParams,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get(`/person/${userId}/trips`, { params }),

  getRecentActivity: (
    userId: string,
    limit = 10,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get(`/person/${userId}/activity`, { params: { limit } }),

  getSettlementOptions: (
    userId: string,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get(`/person/${userId}/settlement`),

  getFullDetail: (
    userId: string,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get(`/person/${userId}/full`),
};
