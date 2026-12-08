import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '@/api/users';
import { useAuth } from '@/features/auth/AuthContext';
import type { IBankingDetails, IUser } from '@/types/user.types';
import { queryKeys } from './queryKeys';

export function useSearchUsers(query: string) {
  return useQuery({
    queryKey: ['users', 'search', query],
    queryFn: async () => {
      if (!query || query.length < 2) return [];
      const response = await usersApi.searchUsers(query);
      const data = response.data as
        | { users?: IUser[]; items?: IUser[] }
        | undefined;
      return data?.users || data?.items || [];
    },
    enabled: query.length >= 2,
    staleTime: 1000 * 60 * 5,
  });
}

export function useUpdateBankingDetails() {
  const queryClient = useQueryClient();
  const { setUser } = useAuth();

  return useMutation({
    mutationFn: async (data: IBankingDetails) => {
      const response = await usersApi.updateBankingDetails(data);
      if (!response.success || !response.data?.user) {
        throw new Error(
          response.message || 'Could not update banking details.',
        );
      }
      return response.data.user;
    },
    onSuccess: (user) => {
      setUser(user);
      queryClient.setQueryData(queryKeys.auth.profile, user);
    },
  });
}

export function useReactivateAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await usersApi.reactivateAccount();
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.profile });
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.profile });
    },
  });
}

export function useLinkedAccounts() {
  return useQuery({
    queryKey: ['users', 'linked-accounts'],
    queryFn: async () => {
      const response = await usersApi.getLinkedAccounts();
      return response.data?.linkedAccounts ?? null;
    },
  });
}

export function useUserPreferences() {
  return useQuery({
    queryKey: ['users', 'preferences'],
    queryFn: async () => {
      const response = await usersApi.getPreferences();
      return response.data?.preferences ?? null;
    },
  });
}

export function useDeactivateAccount() {
  return useMutation({
    mutationFn: async (reason?: string) => {
      return usersApi.deactivateAccount(reason);
    },
  });
}

export function useDeleteUserAccount() {
  return useMutation({
    mutationFn: async () => {
      return usersApi.deleteAccount();
    },
  });
}

export function useRegisterFcmToken() {
  return useMutation({
    mutationFn: async (token: string) => {
      return usersApi.registerFCMToken(token);
    },
  });
}

export function useUserStats() {
  return useQuery({
    queryKey: queryKeys.users.stats,
    queryFn: async () => {
      const response = await usersApi.getStats();
      return response.data?.stats ?? response.data;
    },
  });
}

export function usePublicProfile(userId: string) {
  return useQuery({
    queryKey: queryKeys.users.publicProfile(userId),
    queryFn: async () => {
      if (!userId) return null;
      const response = await usersApi.getPublicProfile(userId);
      const data = response.data as
        | { profile?: IUser; user?: IUser }
        | undefined;
      return data?.profile || data?.user || null;
    },
    enabled: Boolean(userId),
  });
}

export function useUpgradeRole() {
  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const response = await usersApi.upgradeRole(userId, { role });
      return response.data;
    },
  });
}

export function useUserProfile() {
  return useQuery({
    queryKey: queryKeys.users.profile,
    queryFn: async () => {
      const response = await usersApi.getProfile();
      return response.data?.user ?? null;
    },
  });
}

export function useUpdateUserPreferences() {
  const queryClient = useQueryClient();
  const { setUser } = useAuth();

  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const response = await usersApi.updatePreferences(data);
      return response.data?.user ?? null;
    },
    onSuccess: (user) => {
      if (user) {
        setUser(user);
        queryClient.setQueryData(queryKeys.users.profile, user);
        queryClient.setQueryData(queryKeys.auth.profile, user);
      }
      void queryClient.invalidateQueries({ queryKey: ['users', 'preferences'] });
    },
  });
}

export const useUpdateUserProfile = useUpdateUserPreferences;

export function useCreateCustomTheme() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      name: string;
      description?: string;
      tokens: { colors: Record<string, string> };
    }) => {
      const response = await usersApi.createCustomTheme(payload);
      return response.data?.theme;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users', 'preferences'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.profile });
    },
  });
}

export function useUpdateCustomTheme() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      themeId,
      payload,
    }: {
      themeId: string;
      payload: {
        name?: string;
        description?: string;
        tokens?: { colors: Record<string, string> };
      };
    }) => {
      const response = await usersApi.updateCustomTheme(themeId, payload);
      return response.data?.theme;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users', 'preferences'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.profile });
    },
  });
}

export function useDeleteCustomTheme() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (themeId: string) => {
      return usersApi.deleteCustomTheme(themeId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users', 'preferences'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.profile });
    },
  });
}

export function useApplyCustomTheme() {
  const queryClient = useQueryClient();
  const { setUser } = useAuth();

  return useMutation({
    mutationFn: async (themeId: string) => {
      const response = await usersApi.applyCustomTheme(themeId);
      return response.data?.user ?? null;
    },
    onSuccess: (user) => {
      if (user) {
        setUser(user);
        queryClient.setQueryData(queryKeys.users.profile, user);
        queryClient.setQueryData(queryKeys.auth.profile, user);
      }
      void queryClient.invalidateQueries({ queryKey: ['users', 'preferences'] });
    },
  });
}

export function useValidateContrast() {
  return useMutation({
    mutationFn: async ({
      color1,
      color2,
    }: {
      color1: string;
      color2: string;
    }) => {
      const response = await usersApi.validateContrast(color1, color2);
      return response.data ?? null;
    },
  });
}
