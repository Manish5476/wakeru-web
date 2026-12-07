import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/api/auth';
import { useAuth } from '@/features/auth/AuthContext';
import { clearClientSessionData } from '@/lib/sessionCleanup';
import { cancelThemePreferenceSync } from '@/stores/theme.store';
import { useWishlistStore } from '@/stores/wishlist.store';
import type { IUser } from '@/types/user.types';
import { queryKeys } from './queryKeys';

export { useAuth };

export function useProfile() {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: queryKeys.auth.profile,
    queryFn: async () => {
      if (!isAuthenticated) return null;
      const response = await authApi.getProfile();
      return response.data?.user ?? null;
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 10,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { setUser } = useAuth();

  return useMutation({
    mutationFn: async (data: Partial<IUser>) => {
      const response = await authApi.updateProfile(data);
      if (!response.success || !response.data?.user) {
        throw new Error(response.message || 'Could not update your profile.');
      }
      return response.data.user;
    },
    onSuccess: (user) => {
      setUser(user);
      queryClient.setQueryData(queryKeys.auth.profile, user);
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.profile });
    },
  });
}

export function useSetUpiId() {
  const queryClient = useQueryClient();
  const { setUser } = useAuth();

  return useMutation({
    mutationFn: async (upiId: string) => {
      const response = await authApi.setUpiId(upiId);
      if (!response.success || !response.data?.user) {
        throw new Error(response.message || 'Could not update your UPI ID.');
      }
      return response.data.user;
    },
    onSuccess: (user) => {
      setUser(user);
      queryClient.setQueryData(queryKeys.auth.profile, user);
    },
  });
}

export function useVerifyUpi() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await authApi.verifyUpi();
      if (
        !response.success ||
        typeof response.data?.upiVerified !== 'boolean'
      ) {
        throw new Error(response.message || 'Could not verify your UPI ID.');
      }
      return response.data.upiVerified;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.profile });
    },
  });
}

export function useUpdateFcmToken() {
  return useMutation({
    mutationFn: async (fcmToken: string) => {
      return authApi.updateFcmToken(fcmToken);
    },
  });
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();
  const { setUser } = useAuth();

  return useMutation({
    mutationFn: async () => {
      return authApi.deleteAccount();
    },
    onSuccess: () => {
      setUser(null);
      cancelThemePreferenceSync();
      useWishlistStore.getState().clearFavorites();
      clearClientSessionData();
      void queryClient.cancelQueries();
      queryClient.clear();
    },
  });
}
