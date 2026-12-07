'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { usersApi } from '@/api/users';
import { useAuth } from '@/features/auth/AuthContext';
import { useUpdateUserProfile } from '@/hooks/useUsers';
import { getInitials } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { GlassCard } from '@/design-system/components/GlassCard';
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
  const { mutate: updatePreferences } = useUpdateUserProfile();
  const { mutate: deactivateAccount, isPending: isDeactivating } = useMutation({
    mutationFn: (reason?: string) => usersApi.deactivateAccount(reason),
  });
  const { mutate: deleteAccount, isPending: isDeleting } = useMutation({
    mutationFn: () => usersApi.deleteAccount(),
  });

  const prefs = user?.preferences as
    | { discoverableByEmail?: boolean; analyticsOptIn?: boolean; marketingEmails?: boolean }
    | undefined;

  const [discoverableByEmail, setDiscoverableByEmail] = useState<boolean>(
    prefs?.discoverableByEmail ?? true,
  );
  const [analyticsOptIn, setAnalyticsOptIn] = useState<boolean>(
    prefs?.analyticsOptIn ?? true,
  );
  const [marketingEmails, setMarketingEmails] = useState<boolean>(
    prefs?.marketingEmails ?? false,
  );

  const persistToggle = (key: string, nextValue: boolean) => {
    updatePreferences(
      { [key]: nextValue },
      {
        onSuccess: () => {
          showToast.success('Saved', 'Privacy preference updated.');
        },
        onError: (err: unknown) => {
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
      onConfirm: () => {
        deleteAccount(undefined, {
          onSuccess: async () => {
            showToast.info('Account Deleted', 'Your account has been permanently removed.');
            await logout();
            router.replace('/login');
          },
          onError: (err: unknown) => {
            showToast.error(
              'Cannot Delete Account',
              err instanceof Error ? err.message : 'Please resolve open balances first.',
            );
          },
        });
      },
    });
  };

  return (
    <div className="w-full space-y-5">
      <div className="flex items-start gap-2 sm:items-center sm:gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          leftIcon={<AppIcon name="arrow-left" size={18} />}
        >
          Back
        </Button>
        <div className="min-w-0">
          <Typography variant="h1" weight="bold" color="textPrimary">
            Privacy & Security
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Manage authentication protection, discoverability, and account data controls.
          </Typography>
        </div>
      </div>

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
            setDiscoverableByEmail(next);
            persistToggle('discoverableByEmail', next);
          }}
          label="Allow companions to find me by email"
        />

        <PrivacySwitchRow
          checked={analyticsOptIn}
          onChange={(next) => {
            setAnalyticsOptIn(next);
            persistToggle('analyticsOptIn', next);
          }}
          label="Enable personalized spending insights"
        />

        <PrivacySwitchRow
          checked={marketingEmails}
          onChange={(next) => {
            setMarketingEmails(next);
            persistToggle('marketingEmails', next);
          }}
          label="Receive product feature updates"
        />
      </Card>

      {/* Account Lifecycle */}
      <Card variant="outlined" padding="md" className="space-y-4 lg:col-span-2">
        <Typography variant="h3" weight="bold" color="textPrimary">
          Account Actions
        </Typography>
        <div className="flex flex-wrap gap-3">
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
