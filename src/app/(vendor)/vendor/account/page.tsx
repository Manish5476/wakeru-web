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
import { PageHeader } from '@/design-system/components/CompactShellPrimitives';
import { Typography } from '@/design-system/components/Typography';
import { showToast } from '@/stores/toast.store';

export default function VendorAccountPage() {
  const router = useRouter();
  const { user, logout, switchActiveMode } = useAuth();
  const regionCode = useRegionStore((s) => s.regionCode);
  const { data: sessionData } = useVendorSession();
  const { data: org } = useVendorOrganization();

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader
        eyebrow="Settings"
        title="Partner Account"
        subtitle="Manage partner portal links, region settings, and workspace mode."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                await switchActiveMode('customer');
                router.push('/dashboard');
              } catch (error) {
                showToast.error(
                  'Could not switch modes',
                  error instanceof Error ? error.message : 'Please try again.',
                );
              }
            }}
          >
            Traveler Mode
          </Button>
        }
      />

      <Card variant="outlined" padding="md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge variant="success" size="sm">
              PARTNER · {regionCode}
            </Badge>
            <Typography variant="h2" weight="bold" color="textPrimary" className="mt-1.5">
              {user?.displayName || 'Verified Partner'}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {user?.email || ''} {org?.displayName ? `· ${org.displayName}` : ''}
              {sessionData?.vendor?.status ? ` · ${sessionData.vendor.status}` : ''}
            </Typography>
          </div>
        </div>
      </Card>

      <RegionalSettingsCard compact />

      <Card variant="outlined" padding="sm" className="divide-y">
        {[
          {
            label: 'Organization Portfolio & Legal Profile',
            href: '/vendor/organization',
          },
          {
            label: 'Bank Account, UPI & GST Statements',
            href: '/vendor/payouts',
          },
          {
            label: 'Theme & Appearance Studio',
            href: '/appearance',
          },
        ].map((item) => (
          <button
            key={item.href}
            type="button"
            onClick={() => router.push(item.href)}
            className="flex w-full items-center justify-between px-2 py-2 text-left"
            style={{
              minHeight: 'var(--token-semantic-sizes-touch-target-min)',
              borderColor: 'var(--token-semantic-colors-border-light)',
            }}
          >
            <Typography variant="body" weight="semibold" color="textPrimary">
              {item.label}
            </Typography>
            <AppIcon name="chevron-right" size={16} />
          </button>
        ))}
      </Card>

      <div className="flex justify-end">
        <Button
          variant="danger"
          size="sm"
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
