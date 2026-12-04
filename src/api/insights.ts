import apiClient, { ApiResponse } from './client';

export const insightsApi = {
  getTripComparison: (
    tripId: string,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get(`/analytics/compare/trip/${tripId}`),

  getGroupComparison: (
    tripId: string,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get(`/analytics/compare/group/${tripId}`),

  getSpendingTrends: (): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get('/analytics/compare/trends'),

  getUserAnalytics: (params?: {
    period?: string;
    startDate?: string;
    endDate?: string;
    groupBy?: string;
  }): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get('/analytics/user', { params }),

  getQuickStats: (): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get('/analytics/quick-stats'),
};
