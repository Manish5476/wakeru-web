'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { useDeleteAccount, useUpdateFcmToken } from '@/hooks/useAuth';
import { useAppRelease } from '@/hooks/useAppRelease';
import { useSyncPull, useSyncPush, useSyncStatus } from '@/hooks/useSync';
import {
  useDeactivateAccount,
  useDeleteUserAccount,
  useLinkedAccounts,
  useReactivateAccount,
  useRegisterFcmToken,
  useUpdateUserProfile,
  useUserPreferences,
} from '@/hooks/useUsers';
import { getInitials } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { GlassCard } from '@/design-system/components/GlassCard';
import { PageHeroBanner } from '@/design-system/components/PageHeroBanner';
import { Typography } from '@/design-system/components/Typography';

function PrivacySwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <Typography variant="body" color="textPrimary">
        {label}
      </Typography>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors"
        style={{
          backgroundColor: checked
            ? 'var(--token-semantic-colors-interaction-primary-default)'
            : 'var(--token-semantic-colors-surface-muted)',
        }}
        aria-label={label}
      >
        <span
          className="inline-block h-4 w-4 rounded-full transition-transform"
          style={{
            transform: checked ? 'translateX(1.375rem)' : 'translateX(0.25rem)',
            backgroundColor: 'var(--token-semantic-colors-surface)',
          }}
        />
      </button>
    </div>
  );
}

export function PrivacyClient() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { displayLabel: webReleaseLabel } = useAppRelease('web');
  const { data: syncStatus, refetch: refetchSyncStatus } = useSyncStatus();
  const { mutateAsync: pullSync, isPending: isPullingSync } = useSyncPull();
  const { mutateAsync: pushSync, isPending: isPushingSync } = useSyncPush();
  const { data: fetchedPreferences } = useUserPreferences();
  const { data: linkedAccounts } = useLinkedAccounts();
  const { mutate: updatePreferences } = useUpdateUserProfile();
  const { mutate: deactivateAccount, isPending: isDeactivating } =
    useDeactivateAccount();
  const { mutateAsync: deleteAccount, isPending: isDeletingAuth } = useDeleteAccount();
  const { mutateAsync: deleteUserAccount, isPending: isDeletingUser } = useDeleteUserAccount();
  const isDeleting = isDeletingAuth || isDeletingUser;
  const { mutate: reactivateAccount, isPending: isReactivating } =
    useReactivateAccount();
  const { mutateAsync: updateFcmToken, isPending: isUpdatingFcm } =
    useUpdateFcmToken();
  const { mutateAsync: registerUserFcmToken } = useRegisterFcmToken();

  const prefs = (fetchedPreferences ?? user?.preferences) as
    | {
        discoverableByEmail?: boolean;
        analyticsOptIn?: boolean;
        marketingEmails?: boolean;
        notifications?: { push?: boolean; email?: boolean };
      }
    | undefined;

  const [discoverableOverride, setDiscoverableOverride] = useState<boolean | null>(
    null,
  );
  const [analyticsOverride, setAnalyticsOverride] = useState<boolean | null>(
    null,
  );
  const [marketingOverride, setMarketingOverride] = useState<boolean | null>(
    null,
  );
  const [pushOverride, setPushOverride] = useState<boolean | null>(null);

  const discoverableByEmail =
    discoverableOverride ?? prefs?.discoverableByEmail ?? true;
  const analyticsOptIn = analyticsOverride ?? prefs?.analyticsOptIn ?? true;
  const marketingEmails = marketingOverride ?? prefs?.marketingEmails ?? false;
  const pushEnabled = pushOverride ?? prefs?.notifications?.push ?? false;

  const handleToggleBrowserPush = async (next: boolean) => {
    setPushOverride(next);
    if (
      next &&
      typeof window !== 'undefined' &&
      'Notification' in window
    ) {
      try {
        const perm = await Notification.requestPermission();
        if (perm === 'granted' && 'serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          const sub = await reg?.pushManager?.getSubscription();
          if (sub?.endpoint) {
            await Promise.allSettled([
              updateFcmToken(sub.endpoint),
              registerUserFcmToken(sub.endpoint),
            ]);
          }
        }
      } catch {
        // Fallback cleanly to persisting notification preference
      }
    }
    persistToggle('notifications', next, { notifications: { ...(prefs?.notifications ?? {}), push: next } });
  };

  const persistToggle = (
    key: 'discoverableByEmail' | 'analyticsOptIn' | 'marketingEmails' | 'notifications',
    nextValue: boolean,
    customPayload?: Record<string, unknown>,
  ) => {
    updatePreferences(
      customPayload ?? { [key]: nextValue },
      {
        onSuccess: () => {
          showToast.success('Saved', 'Privacy preference updated.');
        },
        onError: (err: unknown) => {
          // Roll back optimistic override on API validation or network error
          if (key === 'discoverableByEmail') setDiscoverableOverride(null);
          else if (key === 'analyticsOptIn') setAnalyticsOverride(null);
          else if (key === 'marketingEmails') setMarketingOverride(null);
          else if (key === 'notifications') setPushOverride(null);

          showToast.error(
            'Update Failed',
            err instanceof Error ? err.message : 'Unable to save privacy setting.',
          );
        },
      },
    );
  };

  const handleDeactivate = () => {
    showConfirmDialog({
      title: 'Deactivate Account?',
      message: 'Your profile will be hidden until you reactivate by signing back in.',
      confirmLabel: 'Deactivate',
      destructive: true,
      onConfirm: () => {
        deactivateAccount('User requested temporary deactivation', {
          onSuccess: async () => {
            showToast.info('Account Deactivated', 'You have been signed out.');
            await logout();
            router.replace('/login');
          },
        });
      },
    });
  };

  const handleDeleteAccount = () => {
    showConfirmDialog({
      title: 'Delete Account Permanently?',
      message:
        'This action permanently deletes your account credentials and personal profile. Outstanding settlements may prevent deletion until cleared.',
      confirmLabel: 'Delete Permanently',
      destructive: true,
      onConfirm: async () => {
        try {
          try {
            await deleteAccount(undefined);
          } catch (authDeleteErr) {
            // Fall back to /users/account deletion path when /auth/me deletion cannot complete directly
            await deleteUserAccount().catch(() => {
              throw authDeleteErr;
            });
          }
          showToast.info('Account Deleted', 'Your account has been permanently removed.');
          await logout();
          router.replace('/login');
        } catch (err: unknown) {
          showToast.error(
            'Cannot Delete Account',
            err instanceof Error ? err.message : 'Please resolve open balances first.',
          );
        }
      },
    });
  };

  return (
    <div className="w-full space-y-5">
      <PageHeroBanner
        eyebrow="ACCOUNT & PRIVACY"
        title="Privacy & Security"
        subtitle="Manage authentication protection, discoverability, and account data controls."
      />

      {/* Active Session Identity Hero */}
      <GlassCard variant="prominent" padding="lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold"
              style={{
                backgroundColor: 'var(--token-semantic-colors-accent-soft)',
                color: 'var(--token-semantic-colors-accent)',
              }}
            >
              {getInitials(user?.displayName || 'Traveler')}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <Typography variant="body" weight="bold" color="textPrimary">
                  {user?.displayName || 'Traveler'}
                </Typography>
                <Badge variant="success" size="sm">
                  ACTIVE SESSION
                </Badge>
                <Badge variant="neutral" size="sm">
                  {webReleaseLabel}
                </Badge>
              </div>
              <Typography variant="caption" color="textSecondary">
                {user?.email || 'No email registered'}
              </Typography>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/profile/sessions')}
          >
            Manage Devices
          </Button>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Authentication & Access */}
      <Card variant="outlined" padding="md" className="space-y-3">
        <Typography variant="h3" weight="bold" color="textPrimary">
          Authentication & Access
        </Typography>

        <div className="divide-y" style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}>
          <button
            type="button"
            onClick={() => router.push('/profile/change-password')}
            className="flex w-full items-center justify-between py-3 text-left"
          >
            <div>
              <Typography variant="body" weight="semibold" color="textPrimary">
                Password & Sign-In Credentials
              </Typography>
              <Typography variant="caption" color="textSecondary">
                {user?.hasPassword ? 'Change your account password' : 'Set a password for email sign-in'}
              </Typography>
            </div>
            <AppIcon name="chevron-right" size={16} color="var(--token-semantic-colors-text-tertiary)" />
          </button>

          <button
            type="button"
            onClick={() => router.push('/profile/two-factor')}
            className="flex w-full items-center justify-between py-3 text-left"
          >
            <div>
              <Typography variant="body" weight="semibold" color="textPrimary">
                Two-Factor Authentication (2FA)
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Configure authenticator TOTP & backup recovery codes
              </Typography>
            </div>
            <AppIcon name="chevron-right" size={16} color="var(--token-semantic-colors-text-tertiary)" />
          </button>

          <button
            type="button"
            onClick={() => router.push('/profile/sessions')}
            className="flex w-full items-center justify-between py-3 text-left"
          >
            <div>
              <Typography variant="body" weight="semibold" color="textPrimary">
                Active Sessions & Trusted Devices
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Inspect or revoke signed-in browsers and phones
              </Typography>
            </div>
            <AppIcon name="chevron-right" size={16} color="var(--token-semantic-colors-text-tertiary)" />
          </button>
        </div>
      </Card>

      {/* Privacy Controls */}
      <Card variant="outlined" padding="md" className="space-y-4">
        <Typography variant="h3" weight="bold" color="textPrimary">
          Privacy Preferences
        </Typography>

        <PrivacySwitchRow
          checked={discoverableByEmail}
          onChange={(next) => {
            setDiscoverableOverride(next);
            persistToggle('discoverableByEmail', next);
          }}
          label="Allow companions to find me by email"
        />

        <PrivacySwitchRow
          checked={analyticsOptIn}
          onChange={(next) => {
            setAnalyticsOverride(next);
            persistToggle('analyticsOptIn', next);
          }}
          label="Enable personalized spending insights"
        />

        <PrivacySwitchRow
          checked={marketingEmails}
          onChange={(next) => {
            setMarketingOverride(next);
            persistToggle('marketingEmails', next);
          }}
          label="Receive product feature updates"
        />

        <PrivacySwitchRow
          checked={pushEnabled}
          onChange={(next) => {
            void handleToggleBrowserPush(next);
          }}
          label={
            isUpdatingFcm
              ? 'Syncing push notification settings...'
              : 'Enable browser & push alerts'
          }
        />

        {linkedAccounts ? (
          <div
            className="flex flex-wrap items-center gap-2 border-t pt-3 text-xs"
            style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
          >
            <span style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
              Linked Providers:
            </span>
            {linkedAccounts.email?.email ? (
              <Badge variant="neutral" size="sm" label={linkedAccounts.email.email} />
            ) : null}
            {linkedAccounts.google?.linked ? (
              <Badge variant="info" size="sm" label="Google" />
            ) : null}
            {linkedAccounts.apple?.linked ? (
              <Badge variant="neutral" size="sm" label="Apple" />
            ) : null}
          </div>
        ) : null}
      </Card>

      {/* Cloud Sync & Diagnostics */}
      <Card variant="outlined" padding="md" className="space-y-3 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Typography variant="h3" weight="bold" color="textPrimary">
              Cloud Sync Status
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {syncStatus
                ? `Status: ${String(syncStatus.status || 'online').toUpperCase()} · Last server ping: ${new Date(syncStatus.serverTime).toLocaleString()}`
                : 'Check delta sync connectivity across trips, expenses, and settlements.'}
            </Typography>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              isLoading={isPullingSync}
              onClick={async () => {
                try {
                  const res = await pullSync({});
                  const count =
                    (res?.trips?.length ?? 0) +
                    (res?.expenses?.length ?? 0) +
                    (res?.settlements?.length ?? 0);
                  showToast.success('Sync Complete', `Pulled ${count} updated records.`);
                } catch (err) {
                  showToast.fromError(err, 'Sync pull failed');
                }
              }}
            >
              Pull Updates
            </Button>
            <Button
              size="sm"
              variant="outline"
              isLoading={isPushingSync}
              onClick={async () => {
                try {
                  await pushSync([]);
                  await refetchSyncStatus();
                  showToast.success('Queue Synced', 'Verified client operation queue with server.');
                } catch (err) {
                  showToast.fromError(err, 'Sync push failed');
                }
              }}
            >
              Sync Queue
            </Button>
          </div>
        </div>
      </Card>

      {/* Account Lifecycle */}
      <Card variant="outlined" padding="md" className="space-y-4 lg:col-span-2">
        <Typography variant="h3" weight="bold" color="textPrimary">
          Account Actions
        </Typography>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="primary"
            onClick={() => router.push('/settings/privacy')}
          >
            Granular Consent &amp; Data Export
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push('/privacy-policy')}
          >
            Read Privacy Policy
          </Button>
          <Button
            variant="outline"
            isLoading={isReactivating}
            onClick={() =>
              reactivateAccount(undefined, {
                onSuccess: () =>
                  showToast.success('Account Active', 'Your account status is active.'),
                onError: (err) =>
                  showToast.fromError(err, 'Could not reactivate account'),
              })
            }
          >
            Reactivate Account
          </Button>
          <Button
            variant="outline"
            isLoading={isDeactivating}
            onClick={handleDeactivate}
          >
            Deactivate Account
          </Button>
          <Button
            variant="danger"
            isLoading={isDeleting}
            onClick={handleDeleteAccount}
          >
            Delete Account Permanently
          </Button>
        </div>
      </Card>
      </div>
    </div>
  );
}
