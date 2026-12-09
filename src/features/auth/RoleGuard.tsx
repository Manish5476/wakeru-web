'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { UserRole } from '@/server/types';
import type { IUser } from '@/types/user.types';
import { useAuth } from './AuthContext';
import { usePlatformFlags } from '@/hooks/usePlatformFlags';
import { Button } from '@/design-system/components/Button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/design-system/components/Card';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
  portalName: string;
}

function normalizeUserRoles(
  user: IUser | null,
  hasVendorAccount: boolean,
): UserRole[] {
  const roles = new Set<UserRole>();
  if (!user) return [];

  const rawList: string[] = [
    ...(Array.isArray(user.roles) ? user.roles : []),
    ...(user.role ? [user.role] : []),
  ].map((r) => String(r).toLowerCase());

  if (rawList.some((r) => r === 'admin' || r === 'superadmin')) {
    roles.add('ADMIN');
    roles.add('VENDOR');
    roles.add('TRAVELER');
  }
  if (
    hasVendorAccount ||
    rawList.some((r) => r === 'business' || r === 'vendor')
  ) {
    roles.add('VENDOR');
  }
  if (
    roles.size === 0 ||
    rawList.some((r) => r === 'user' || r === 'customer' || r === 'traveler')
  ) {
    roles.add('TRAVELER');
  }

  return Array.from(roles);
}

export function RoleGuard({
  children,
  allowedRoles,
  portalName,
}: RoleGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, hasVendorAccount, loading, isInitialized, switchToVendorSession } = useAuth();
  const { vendorRegistrationEnabled } = usePlatformFlags();
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  useEffect(() => {
    if (isInitialized && !loading && !user) {
      const params = new URLSearchParams({ force: '1' });
      if (pathname) {
        params.set('next', pathname);
      }
      router.replace(`/login?${params.toString()}`);
    }
  }, [isInitialized, loading, user, pathname, router]);

  if (loading || !isInitialized) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6 text-sm text-semantic-text-secondary">
        Verifying {portalName} session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6">
        <Card className="max-w-md w-full border border-semantic-border-default">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-xl font-bold">
              Sign in to access {portalName}
            </CardTitle>
            <p className="text-xs text-semantic-text-secondary mt-1">
              Your session is protected by HTTP-only authentication cookies.
            </p>
          </CardHeader>
          <CardContent className="space-y-3 pt-2">
            <Link href="/login" className="block">
              <Button variant="primary" className="w-full text-xs">
                Sign In
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const resolvedRoles = normalizeUserRoles(user, hasVendorAccount);
  const hasAccess = allowedRoles.some((r) => resolvedRoles.includes(r));

  if (!hasAccess) {
    const wantsVendorPortal = allowedRoles.includes('VENDOR');
    const canActivateVendor = wantsVendorPortal && vendorRegistrationEnabled;
    return (
      <div className="min-h-dvh flex items-center justify-center p-6">
        <Card className="max-w-md w-full border border-semantic-status-warning-border bg-semantic-status-warning-surface">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-xl font-bold">
              {wantsVendorPortal && !vendorRegistrationEnabled
                ? 'Vendor Registration Paused'
                : `${portalName} Access Required`}
            </CardTitle>
            <p className="text-xs text-semantic-text-secondary mt-1">
              {wantsVendorPortal && !vendorRegistrationEnabled
                ? `Signed in as ${user.email}. New vendor onboarding is currently disabled by the project administrator.`
                : canActivateVendor
                  ? `Signed in as ${user.email}. Activate your partner profile to open ${portalName}.`
                  : `Signed in as ${user.email}. Required role: ${allowedRoles.join(', ')}.`}
            </p>
          </CardHeader>
          <CardContent className="space-y-3 pt-2">
            {canActivateVendor ? (
              <>
                <Button
                  variant="primary"
                  className="w-full text-xs"
                  disabled={switching}
                  onClick={async () => {
                    setSwitching(true);
                    setSwitchError(null);
                    try {
                      await switchToVendorSession();
                      router.refresh();
                    } catch (err) {
                      setSwitchError(
                        err instanceof Error
                          ? err.message
                          : 'Failed to activate vendor mode',
                      );
                    } finally {
                      setSwitching(false);
                    }
                  }}
                >
                  {switching ? 'Enabling Vendor Mode...' : 'Activate Vendor Partner Mode'}
                </Button>
                {switchError ? (
                  <p className="text-xs text-semantic-status-error-text text-center">
                    {switchError}
                  </p>
                ) : null}
              </>
            ) : null}
            <Link href="/trips" className="block">
              <Button variant="outline" className="w-full text-xs">
                Return to Traveler Hub
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
