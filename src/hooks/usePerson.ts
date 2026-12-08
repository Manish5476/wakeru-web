import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { personApi } from '@/api/person';

interface PaginatedResultShape {
  data?: {
    pagination?: {
      page?: number;
      hasMore?: boolean;
    };
  };
  pagination?: {
    page?: number;
    hasMore?: boolean;
  };
}

export function usePersonProfile(userId: string) {
  return useQuery({
    queryKey: ['person', 'profile', userId],
    queryFn: async () => {
      const response = await personApi.getPersonProfile(userId);
      return response.data;
    },
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
    retry: 1,
  });
}

export function useSharedExpenses(
  userId: string,
  filters?: {
    status?: string;
    category?: string;
    tripId?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  },
) {
  return useInfiniteQuery({
    queryKey: ['person', 'expenses', userId, filters],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await personApi.getSharedExpenses(userId, {
        page: pageParam,
        limit: 50,
        ...filters,
      });
      return response.data;
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const shape = lastPage as PaginatedResultShape | undefined;
      const pagination = shape?.data?.pagination || shape?.pagination;
      if (pagination?.hasMore && typeof pagination.page === 'number') {
        return pagination.page + 1;
      }
      return undefined;
    },
    enabled: Boolean(userId),
    staleTime: 30 * 1000,
    retry: 1,
  });
}

export function useSharedTrips(userId: string) {
  return useInfiniteQuery({
    queryKey: ['person', 'trips', userId],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await personApi.getSharedTrips(userId, {
        page: pageParam,
        limit: 10,
      });
      return response.data;
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const shape = lastPage as PaginatedResultShape | undefined;
      const pagination = shape?.data?.pagination || shape?.pagination;
      if (pagination?.hasMore && typeof pagination.page === 'number') {
        return pagination.page + 1;
      }
      return undefined;
    },
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
    retry: 1,
  });
}

export function usePersonActivity(userId: string, limit = 10) {
  return useQuery({
    queryKey: ['person', 'activity', userId, limit],
    queryFn: async () => {
      const response = await personApi.getRecentActivity(userId, limit);
      return response.data;
    },
    enabled: Boolean(userId),
    staleTime: 30 * 1000,
    retry: 1,
  });
}

export function useSettlementOptions(userId: string) {
  return useQuery({
    queryKey: ['person', 'settlement', userId],
    queryFn: async () => {
      const response = await personApi.getSettlementOptions(userId);
      return response.data;
    },
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
    retry: 1,
  });
}

export function usePersonDetail(userId: string) {
  return useQuery({
    queryKey: ['person', 'detail', userId],
    queryFn: async () => {
      const response = await personApi.getPersonDetail(userId);
      return response.data;
    },
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
    retry: 1,
  });
}

export function usePersonFullDetail(userId: string) {
  return useQuery({
    queryKey: ['person', 'full', userId],
    queryFn: async () => {
      const response = await personApi.getFullDetail(userId);
      return response.data;
    },
    enabled: Boolean(userId),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
