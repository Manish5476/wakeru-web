import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/api/dashboard';

export function useDashboard(
  filters?: Record<string, string | number | boolean | undefined>,
) {
  return useQuery({
    queryKey: ['dashboard', filters],
    queryFn: async () => {
      const response = await dashboardApi.getDashboard(filters);
      return response.data;
    },
    staleTime: 30000,
  });
}
