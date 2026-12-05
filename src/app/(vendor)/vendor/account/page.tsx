'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { useVendorOrganization, useVendorSession } from '@/hooks/useLocal';
import { useRegionStore } from '@/stores/region.store';
import { RegionalSettingsCard } from '@/components/regional/RegionalSettingsCard';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Typography } from '@/design-system/components/Typography';

export default function VendorAccountPage() {
  const router = useRouter();
  const { user, logout, switchActiveMode } = useAuth();
  const regionCode = useRegionStore((s) => s.regionCode);
  const { data: sessionData } = useVendorSession();
  const { data: org } = useVendorOrganization();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Typography variant="h1" weight="bold" color="textPrimary">
          Partner Account
        </Typography>
        <Typography variant="caption" color="textSecondary">
          Manage partner portal links, region settings, and switch back to traveler workspace.
        </Typography>
      </div>

      <GlassCard variant="prominent" padding="lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="success" size="sm">
              PARTNER · {regionCode}
            </Badge>
            <Typography variant="h2" weight="bold" color="textPrimary" className="mt-2">
              {user?.displayName || 'Verified Partner'}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {user?.email || ''} {org?.displayName ? `· ${org.displayName}` : ''}
              {sessionData?.vendor?.status ? ` · ${sessionData.vendor.status}` : ''}
            </Typography>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              router.push('/dashboard');
              void switchActiveMode('customer').catch(() => {});
            }}
          >
            Switch to Traveler Mode
          </Button>
        </div>
      </GlassCard>

      <RegionalSettingsCard compact />

      <Card variant="outlined" padding="md" className="space-y-3">
        <button
          type="button"
          onClick={() => router.push('/vendor/organization')}
          className="flex w-full items-center justify-between py-2 text-left"
        >
          <Typography variant="body" weight="semibold" color="textPrimary">
            Organization Portfolio &amp; Legal Profile
          </Typography>
          <AppIcon name="chevron-right" size={16} />
        </button>

        <button
          type="button"
          onClick={() => router.push('/vendor/payouts')}
          className="flex w-full items-center justify-between py-2 text-left"
        >
          <Typography variant="body" weight="semibold" color="textPrimary">
            Bank Account, UPI &amp; GST Statements
          </Typography>
          <AppIcon name="chevron-right" size={16} />
        </button>

        <button
          type="button"
          onClick={() => router.push('/appearance')}
          className="flex w-full items-center justify-between py-2 text-left"
        >
          <Typography variant="body" weight="semibold" color="textPrimary">
            Theme &amp; Appearance Studio
          </Typography>
          <AppIcon name="chevron-right" size={16} />
        </button>
      </Card>

      <div className="flex justify-end">
        <Button
          variant="danger"
          onClick={async () => {
            await logout();
            router.replace('/login');
          }}
        >
          Sign Out
        </Button>
      </div>
    </div>
  );
}
