import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { syncApi, type SyncPushOperation } from '@/api/sync';
import { useAuth } from '@/features/auth/AuthContext';

export function useSyncStatus(enabled = true) {
  const { isAuthenticated, isInitialized } = useAuth();

  return useQuery({
    queryKey: ['sync', 'status'],
    enabled: enabled && isInitialized && isAuthenticated,
    staleTime: 30_000,
    queryFn: async () => {
      const response = await syncApi.getStatus();
      return response.data ?? null;
    },
  });
}

export function useSyncPull() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload?: {
      sinceTimestamp?: string;
      tripId?: string;
    }) => {
      const response = await syncApi.pull(payload);
      return response.data ?? null;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sync', 'status'] });
      void queryClient.invalidateQueries({ queryKey: ['trips'] });
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
      void queryClient.invalidateQueries({ queryKey: ['settlements'] });
    },
  });
}

export function useSyncPush() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (operations: SyncPushOperation[] = []) => {
      const response = await syncApi.push(operations);
      return response.data ?? null;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sync', 'status'] });
      void queryClient.invalidateQueries({ queryKey: ['trips'] });
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
      void queryClient.invalidateQueries({ queryKey: ['settlements'] });
    },
  });
}
