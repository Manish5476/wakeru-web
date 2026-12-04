'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { subscriptionApi } from '@/api/subscription';
import {
  useAdminRegions,
  useAdminUpdatePlatformFlags,
  useAdminUpdateRegionFlags,
  usePlatformFlags,
} from '@/hooks/usePlatformFlags';
import { formatCurrency } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { IPlan } from '@/types/subscription.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Typography } from '@/design-system/components/Typography';

export const ADMIN_PLANS_QUERY_KEY = ['admin', 'plans'];

function FlagSwitch({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: (next: boolean) => void;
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
        onClick={() => onToggle(!checked)}
        className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors"
        style={{
          backgroundColor: checked
            ? 'var(--token-semantic-colors-accent)'
            : 'var(--token-semantic-colors-surface-muted)',
        }}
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

export default function AdminPlansPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { adsEnabled, marketplaceEnabled } = usePlatformFlags();
  const updateFlags = useAdminUpdatePlatformFlags();
  const { data: regions = [] } = useAdminRegions();
  const updateRegion = useAdminUpdateRegionFlags();

  const { data: plans = [], isLoading, refetch } = useQuery<IPlan[]>({
    queryKey: ADMIN_PLANS_QUERY_KEY,
    queryFn: async () => {
      const res = await subscriptionApi.adminListPlans();
      return res.data || [];
    },
  });

  const archiveMutation = useMutation({
    mutationFn: (planId: string) =>
      subscriptionApi.adminArchivePlan(
        planId,
        'Archived by administrator from admin portal',
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_PLANS_QUERY_KEY });
      showToast.info('Plan Archived', 'Plan removed from public storefront.');
    },
    onError: (err: unknown) => {
      showToast.error(
        'Archive Failed',
        err instanceof Error ? err.message : 'Could not archive plan.',
      );
    },
  });

  const handleArchive = (plan: IPlan) => {
    if (plan.isDefault) {
      showToast.warning('Action Prohibited', 'The default plan cannot be archived.');
      return;
    }

    showConfirmDialog({
      title: 'Archive Plan',
      message: `Archive "${plan.name}"? Existing subscribers retain access, while new signups stop.`,
      confirmLabel: 'Archive',
      destructive: true,
      onConfirm: () => archiveMutation.mutate(plan.id || plan._id || ''),
    });
  };

  const totalSubscribers = plans.reduce((acc, p) => acc + (p.activeSubscribers || 0), 0);
  const activePlansCount = plans.filter((p) => p.status === 'active').length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Plans, Entitlements & Feature Flags
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Configure subscription tiers, capability limits, and regional marketplace flags.
          </Typography>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            leftIcon={<AppIcon name="refresh-cw" size={14} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => router.push('/admin/plans/new')}
            leftIcon={<AppIcon name="plus" size={16} />}
          >
            Create Plan
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <GlassCard variant="prominent" padding="md">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 tabular-nums">
          <div>
            <Typography variant="caption" color="textSecondary">
              TOTAL PLANS
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {plans.length} ({activePlansCount} active)
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              ACTIVE SUBSCRIBERS
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {totalSubscribers}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              REGION ROLLOUTS
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {regions.length} Shards
            </Typography>
          </div>
        </div>
      </GlassCard>

      {/* Platform Flags */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card variant="outlined" padding="md" className="space-y-3">
          <Typography variant="h3" weight="bold" color="textPrimary">
            Global Feature Flags
          </Typography>
          <FlagSwitch
            label="Marketplace & Local Discovery Enabled"
            checked={marketplaceEnabled}
            onToggle={(next) => updateFlags.mutate({ marketplaceEnabled: next })}
          />
          <FlagSwitch
            label="Sponsor Placements / Ads Enabled"
            checked={adsEnabled}
            onToggle={(next) => updateFlags.mutate({ adsEnabled: next })}
          />
        </Card>

        <Card variant="outlined" padding="md" className="space-y-3">
          <Typography variant="h3" weight="bold" color="textPrimary">
            Regional Launch Toggles
          </Typography>
          {regions.length === 0 ? (
            <Typography variant="caption" color="textSecondary">
              No region launch overrides configured.
            </Typography>
          ) : (
            <div className="space-y-2">
              {regions.map((reg) => (
                <FlagSwitch
                  key={reg.regionCode}
                  label={`${reg.regionCode} · Marketplace Live`}
                  checked={Boolean(reg.marketplaceEnabled)}
                  onToggle={(next) =>
                    updateRegion.mutate({
                      regionCode: reg.regionCode,
                      updates: { marketplaceEnabled: next },
                    })
                  }
                />
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Plans List */}
      {isLoading && plans.length === 0 ? (
        <Skeleton height={240} />
      ) : plans.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="award"
            title="No Plans Configured"
            description="Create a subscription tier to manage entitlements."
            actionLabel="Create Plan"
            onAction={() => router.push('/admin/plans/new')}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => {
            const pid = plan.id || plan._id || plan.key;
            return (
              <Card key={pid} variant="outlined" padding="md" className="flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant={
                        plan.status === 'active'
                          ? 'success'
                          : plan.status === 'archived'
                            ? 'danger'
                            : 'warning'
                      }
                      size="sm"
                    >
                      {plan.status.toUpperCase()}
                    </Badge>
                    {plan.isDefault && (
                      <Badge variant="info" size="sm">
                        DEFAULT
                      </Badge>
                    )}
                  </div>

                  <Typography variant="h3" weight="bold" color="textPrimary">
                    {plan.name}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Key: {plan.key} · {plan.activeSubscribers ?? 0} subscribers
                  </Typography>
                  <Typography variant="body" weight="bold" color="textPrimary" className="tabular-nums">
                    {formatCurrency(plan.pricing?.amount ?? 0, plan.pricing?.currency || 'INR')} /{' '}
                    {plan.pricing?.billingInterval || 'month'}
                  </Typography>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    onClick={() => router.push(`/admin/plans/${encodeURIComponent(pid)}`)}
                  >
                    Configure
                  </Button>
                  {!plan.isDefault && plan.status !== 'archived' && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleArchive(plan)}
                    >
                      Archive
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
