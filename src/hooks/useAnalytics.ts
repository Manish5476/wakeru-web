import { useQuery } from '@tanstack/react-query';
import { analyticsApi, type AnalyticsQueryParams } from '@/api/analytics';

export function useQuickStats() {
  return useQuery({
    queryKey: ['analytics', 'quick-stats'],
    queryFn: async () => {
      const response = await analyticsApi.getQuickStats();
      return response.data;
    },
    staleTime: 30000,
  });
}

export function useUserAnalytics(filters?: AnalyticsQueryParams) {
  return useQuery({
    queryKey: ['analytics', 'user', filters],
    queryFn: async () => {
      const response = await analyticsApi.getUserAnalytics(filters);
      return response.data;
    },
    staleTime: 60000,
  });
}

export function useTripAnalyticsSummary(
  tripId: string,
  filters?: AnalyticsQueryParams,
) {
  return useQuery({
    queryKey: ['analytics', 'trip', tripId, filters],
    queryFn: async () => {
      const response = await analyticsApi.getTripAnalyticsSummary(
        tripId,
        filters,
      );
      return response.data;
    },
    enabled: Boolean(tripId),
    staleTime: 30000,
  });
}

export function useYearlySummary(year: number) {
  return useQuery({
    queryKey: ['analytics', 'yearly', year],
    queryFn: async () => {
      const response = await analyticsApi.getYearlySummary(year);
      return response.data;
    },
    staleTime: 300000,
  });
}
