import { useMemo } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { useEntitlements } from './useEntitlements';
import { usePlatformFlags, getCachedPlatformFlags } from './usePlatformFlags';
import type { IUser } from '@/types/user.types';
import type { IUserEntitlements } from '@/types/subscription.types';

export type UserType = 'paid' | 'free';

function resolveUserType(
  user?: IUser | null,
  entitlements?: IUserEntitlements,
): UserType {
  if (entitlements?.isPaid) return 'paid';
  if (user?.role === 'premium' || user?.role === 'admin') return 'paid';
  if (user?.subscription?.planKey && user.subscription.planKey !== 'free') {
    return 'paid';
  }
  return 'free';
}

export function shouldShowAds(
  user?: IUser | null,
  entitlements?: IUserEntitlements,
): boolean {
  if (!getCachedPlatformFlags().adsEnabled) return false;
  return resolveUserType(user, entitlements) !== 'paid';
}

export function useAds() {
  const { user } = useAuth();
  const { entitlements } = useEntitlements();
  const { adsEnabled } = usePlatformFlags();

  const userType: UserType = useMemo(
    () => resolveUserType(user, entitlements),
    [user, entitlements],
  );

  const showAds = adsEnabled && userType !== 'paid';
  const isAdFree = !showAds;

  return {
    isAdFree,
    showAds,
    userType,
  };
}
