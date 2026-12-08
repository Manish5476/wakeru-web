import { analyticsApi, type AnalyticsQueryParams } from './analytics';

export const insightsApi = {
  getTripComparison: analyticsApi.getTripComparison,
  getGroupComparison: analyticsApi.getGroupComparison,
  getSpendingTrends: analyticsApi.getSpendingTrends,
  getUserAnalytics: (params?: AnalyticsQueryParams) =>
    analyticsApi.getUserAnalytics(params),
  getQuickStats: analyticsApi.getQuickStats,
};
