import apiClient, { ApiResponse } from './client';
import type { ExpenseCategory } from '@/types/expense.types';

export interface AnalyticsQueryParams {
  startDate?: string;
  endDate?: string;
  groupBy?: 'day' | 'week' | 'month' | 'year';
  category?: ExpenseCategory;
  tripId?: string;
  stopId?: string;
  currency?: string;
  compareWith?: 'previous_period' | 'previous_year';
  [key: string]: string | number | boolean | undefined;
}

export const analyticsApi = {
  getQuickStats: (): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get('/analytics/quick-stats'),

  getUserAnalytics: (
    params?: AnalyticsQueryParams,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get('/analytics/user', { params }),

  getTripAnalyticsSummary: (
    tripId: string,
    params?: AnalyticsQueryParams,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get(`/analytics/trip/${tripId}`, { params }),

  getYearlySummary: (
    year: number,
  ): Promise<ApiResponse<Record<string, unknown>>> =>
    apiClient.get(`/analytics/yearly/${year}`),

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
};
