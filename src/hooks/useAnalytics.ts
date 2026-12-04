import { useQuery } from '@tanstack/react-query';
import apiClient, { type ApiResponse } from '@/api/client';

export function useQuickStats() {
  return useQuery({
    queryKey: ['analytics', 'quick-stats'],
    queryFn: async () => {
      const response =
        await apiClient.get<ApiResponse<Record<string, unknown>>>(
          '/analytics/quick-stats',
        );
      return response.data;
    },
    staleTime: 30000,
  });
}

export function useUserAnalytics(
  filters?: Record<string, string | number | boolean | undefined>,
) {
  return useQuery({
    queryKey: ['analytics', 'user', filters],
    queryFn: async () => {
      const response = await apiClient.get<
        ApiResponse<Record<string, unknown>>
      >('/analytics/user', { params: filters });
      return response.data;
    },
    staleTime: 60000,
  });
}

export function useTripAnalyticsSummary(
  tripId: string,
  filters?: Record<string, string | number | boolean | undefined>,
) {
  return useQuery({
    queryKey: ['analytics', 'trip', tripId, filters],
    queryFn: async () => {
      const response = await apiClient.get<
        ApiResponse<Record<string, unknown>>
      >(`/analytics/trip/${tripId}`, { params: filters });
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
      const response = await apiClient.get<
        ApiResponse<Record<string, unknown>>
      >(`/analytics/yearly/${year}`);
      return response.data;
    },
    staleTime: 300000,
  });
}
