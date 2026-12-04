import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/api/dashboard';
import { useAuth } from '@/features/auth/AuthContext';

export function useDashboard(
  filters?: Record<string, string | number | boolean | undefined>,
) {
  const { isAuthenticated, isInitialized } = useAuth();

  return useQuery({
    queryKey: ['dashboard', filters],
    enabled: isInitialized && isAuthenticated,
    queryFn: async () => {
      const response = await dashboardApi.getDashboard(filters);
      return response.data;
    },
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
}
