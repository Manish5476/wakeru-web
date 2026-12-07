'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi, localAdminApi } from '@/api/admin';
import { useAdminOverview } from '@/hooks/useLocal';
import { showToast } from '@/stores/toast.store';
import type { RegionLaunchConfig } from '@/types/api';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { PageHeader } from '@/design-system/components/CompactShellPrimitives';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { KpiStrip, type KpiStripItem } from '@/design-system/components/StatCard';
import { Typography } from '@/design-system/components/Typography';

interface DemandDestination {
  city: string;
  searches: number;
  growth: string;
}

interface DemandInsightsSummary {
  topSearchedDestinations?: DemandDestination[];
  peakBookingWindows?: string;
  averageGroupSize?: number;
}

interface AdminAuditLog {
  id?: string;
  action?: string;
  createdAt?: string;
  timestamp?: string;
  details?: unknown;
  actor?: string;
  vendorId?: string;
  entityId?: string;
  target?: string;
}

type DashboardTab = 'overview' | 'marketplace' | 'insights' | 'controls';

export default function AdminDashboardPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');

  const overviewQuery = useAdminOverview();
  const stats = overviewQuery.data?.data;

  const insightsQuery = useQuery({
    queryKey: ['admin', 'overview', 'insights'],
    queryFn: async () => {
      const [demandRes, auditRes] = await Promise.all([
        adminApi.getDemandInsights().catch(() => null),
        localAdminApi.getAuditLogs({ page: 1, limit: 5 }).catch(() => ({ data: [] })),
      ]);
      const demand =
        demandRes && typeof demandRes === 'object' && 'data' in demandRes
          ? ((demandRes as { data: DemandInsightsSummary }).data ?? null)
          : ((demandRes as DemandInsightsSummary | null) ?? null);
      const logs = Array.isArray(auditRes?.data) ? (auditRes.data as AdminAuditLog[]) : [];
      return { demand, logs };
    },
    enabled: activeTab === 'insights',
  });

  const controlsQuery = useQuery({
    queryKey: ['admin', 'overview', 'controls'],
    queryFn: async () => {
      const [flags, regions] = await Promise.all([
        adminApi.getFlags().catch(() => null),
        adminApi.getRegions().catch(() => [] as RegionLaunchConfig[]),
      ]);
      return { flags, regions: Array.isArray(regions) ? regions : [] };
    },
    enabled: activeTab === 'controls',
  });

  const toggleFlagMutation = useMutation({
    mutationFn: (payload: { marketplaceEnabled?: boolean; adsEnabled?: boolean }) =>
      adminApi.updateFlags(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'overview', 'controls'] });
      showToast.success('Flag Updated', 'Runtime platform flag saved.');
    },
    onError: (err: unknown) => {
      showToast.error(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to update flag.',
      );
    },
  });

  const toggleRegionMutation = useMutation({
    mutationFn: ({
      regionCode,
      updates,
    }: {
      regionCode: string;
      updates: Partial<
        Pick<RegionLaunchConfig, 'marketplaceEnabled' | 'checkoutEnabled' | 'readOnlyMode'>
      >;
    }) => adminApi.updateRegionFlags(regionCode, updates),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'overview', 'controls'] });
      showToast.success('Region Updated', 'Shard rollout flag saved.');
    },
    onError: (err: unknown) => {
      showToast.error(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to update region shard.',
      );
    },
  });

  const kpis = useMemo<KpiStripItem[]>(
    () => [
      {
        label: 'Businesses',
        value: stats?.totalBusinesses ?? 0,
        hint: `${stats?.pendingBusinesses ?? 0} pending KYC`,
        tone: 'neutral',
      },
      {
        label: 'Pending Media',
        value: stats?.pendingMedia ?? 0,
        tone: (stats?.pendingMedia ?? 0) > 0 ? 'warning' : 'success',
      },
      {
        label: 'Vendors',
        value: stats?.totalVendors ?? 0,
        tone: 'accent',
      },
      {
        label: 'Audit Events',
        value: stats?.recentAudits ?? 0,
        tone: 'neutral',
      },
    ],
    [stats],
  );

  const flags = controlsQuery.data?.flags;
  const regions = controlsQuery.data?.regions ?? [];

  return (
    <div className="w-full min-w-0 space-y-5">
      <PageHeader
        eyebrow="Command Center"
        title="Admin Dashboard"
        subtitle="Real-time partner moderation, listing compliance, audit traces, and regional rollout controls."
        actions={
          <Link href="/admin/master">
            <Button variant="primary" size="sm" leftIcon={<AppIcon name="layers" size={14} />}>
              Master Lists ({stats?.masterCategories ?? 0}/{stats?.masterItems ?? 0})
            </Button>
          </Link>
        }
      />

      <ScrollableTabs<DashboardTab>
        tabs={[
          { key: 'overview', label: 'Overview' },
          { key: 'marketplace', label: 'Marketplace' },
          { key: 'insights', label: 'Insights & Audit' },
          { key: 'controls', label: 'Controls' },
        ]}
        activeKey={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'overview' ? (
        overviewQuery.isLoading && !stats ? (
          <section aria-label="Loading admin overview" className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={`kpi-${index}`} height={88} />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {Array.from({ length: 8 }, (_, index) => (
                <Skeleton key={`action-${index}`} height={56} />
              ))}
            </div>
          </section>
        ) : overviewQuery.isError && !stats ? (
          <Card variant="outlined" padding="md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Typography variant="body" weight="bold" color="textPrimary">
                  Admin overview unavailable
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  Check your connection, then retry loading the platform metrics.
                </Typography>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void overviewQuery.refetch()}
                leftIcon={<AppIcon name="refresh-cw" size={14} />}
              >
                Retry
              </Button>
            </div>
          </Card>
        ) : (
          <section className="space-y-4">
            <KpiStrip items={kpis} ariaLabel="Admin overview KPIs" />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { label: 'Booking Queue', href: '/admin/bookings', icon: 'calendar', count: stats?.pendingBookings ?? 0 },
                { label: 'Businesses & KYC', href: '/admin/businesses', icon: 'briefcase', count: stats?.pendingBusinesses ?? 0 },
                { label: 'Media Queue', href: '/admin/media', icon: 'image', count: stats?.pendingMedia ?? 0 },
                { label: 'Review Reports', href: '/admin/reviews/reports', icon: 'flag', count: stats?.openReviewReports ?? 0 },
                { label: 'Reservations', href: '/admin/reservations', icon: 'check-circle' },
                { label: 'Master Data', href: '/admin/master', icon: 'layers' },
                { label: 'Plans & Flags', href: '/admin/plans', icon: 'award' },
                { label: 'Audit Logs', href: '/admin/audit-logs', icon: 'file-text' },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between gap-2 rounded-xl border border-default bg-surface-raised px-3 py-2.5 text-xs font-semibold text-primary transition-colors hover:bg-surface-sunken"
                  style={{ minHeight: 'var(--token-semantic-sizes-touch-target-min)' }}
                >
                  <span className="flex items-center gap-2">
                    <AppIcon name={item.icon} size={15} color="var(--token-semantic-colors-accent)" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 ? (
                    <Badge variant="warning" size="sm">
                      {item.count}
                    </Badge>
                  ) : (
                    <AppIcon name="chevron-right" size={14} color="var(--token-semantic-colors-text-tertiary)" />
                  )}
                </Link>
              ))}
            </div>
          </section>
        )
      ) : null}

      {activeTab === 'marketplace' ? (
        <section aria-label="Marketplace overview" className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: 'Verified Listings', value: stats?.verifiedBusinesses ?? 0, href: '/admin/businesses', action: 'Review businesses' },
            { label: 'Pending Media', value: stats?.pendingMedia ?? 0, href: '/admin/media', action: 'Review media' },
            { label: 'Pending Campaigns', value: stats?.pendingCampaigns ?? 0, href: '/admin/campaigns', action: 'Moderate ads' },
            { label: 'Active Campaigns', value: stats?.activeCampaigns ?? 0, href: '/admin/campaigns', action: 'View placements' },
          ].map((item) => (
            <Card key={item.label} variant="outlined" padding="sm" className="flex flex-col justify-between gap-2">
              <div>
                <Typography variant="caption" color="textSecondary" weight="semibold">
                  {item.label}
                </Typography>
                <Typography variant="h2" weight="bold" color="textPrimary" className="mt-1 tabular-nums">
                  {item.value}
                </Typography>
              </div>
              <Link href={item.href} className="text-xs font-semibold text-accent hover:underline">
                {item.action}
              </Link>
            </Card>
          ))}
        </section>
      ) : null}

      {activeTab === 'insights' ? (
        insightsQuery.isLoading ? (
          <Skeleton height={200} />
        ) : (
          <section aria-label="Insights and audit" className="grid gap-4 lg:grid-cols-2">
            <Card variant="outlined" padding="md" className="space-y-3">
              <Typography variant="h3" weight="bold" color="textPrimary">
                Travel Demand Velocity
              </Typography>
              {insightsQuery.data?.demand?.topSearchedDestinations?.length ? (
                <div className="space-y-2">
                  {insightsQuery.data.demand.topSearchedDestinations.map((dest) => (
                    <div
                      key={dest.city}
                      className="flex items-center justify-between rounded-lg bg-surface-muted p-2.5"
                    >
                      <div>
                        <p className="text-xs font-bold text-primary">{dest.city}</p>
                        <p className="text-xs text-secondary">
                          {dest.searches.toLocaleString()} searches
                        </p>
                      </div>
                      <Badge variant="success" size="sm">
                        {dest.growth}
                      </Badge>
                    </div>
                  ))}
                  <div className="space-y-0.5 pt-1 text-xs text-secondary">
                    <p>
                      <strong>Peak Window:</strong> {insightsQuery.data.demand.peakBookingWindows || '—'}
                    </p>
                    <p>
                      <strong>Average Party:</strong> {insightsQuery.data.demand.averageGroupSize ?? '—'} travelers
                    </p>
                  </div>
                </div>
              ) : (
                <EmptyState
                  compact
                  contained={false}
                  icon="trending-up"
                  title="No Demand Telemetry"
                  description="Regional search trends will appear here."
                />
              )}
            </Card>

            <Card variant="outlined" padding="md" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Typography variant="h3" weight="bold" color="textPrimary">
                  Recent Audit Events
                </Typography>
                <Link href="/admin/audit-logs" className="text-xs font-semibold text-accent hover:underline">
                  View all
                </Link>
              </div>
              {insightsQuery.data?.logs?.length ? (
                <div className="space-y-2">
                  {insightsQuery.data.logs.map((log, index) => {
                    const rawTs = log.createdAt || log.timestamp;
                    return (
                      <div
                        key={log.id || `${log.action || 'log'}-${index}`}
                        className="space-y-0.5 rounded-lg border border-default p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-accent">{log.action}</span>
                          <span className="text-secondary">
                            {rawTs ? new Date(rawTs).toLocaleTimeString() : '—'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-secondary">
                          <span>Actor: {log.actor || log.vendorId || 'admin'}</span>
                          <span className="font-mono">{log.entityId || log.target || '—'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  compact
                  contained={false}
                  icon="file-text"
                  title="No Recent Audit Logs"
                  description="Admin compliance actions are logged here."
                />
              )}
            </Card>
          </section>
        )
      ) : null}

      {activeTab === 'controls' ? (
        controlsQuery.isLoading ? (
          <Skeleton height={200} />
        ) : (
          <section aria-label="Platform controls" className="space-y-4">
            <Card variant="outlined" padding="md" className="space-y-3">
              <Typography variant="h3" weight="bold" color="textPrimary">
                Runtime Feature Flags
              </Typography>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {(['marketplaceEnabled', 'adsEnabled'] as const).map((flagKey) => {
                  const enabled = Boolean(flags?.[flagKey]);
                  const label =
                    flagKey === 'marketplaceEnabled'
                      ? 'Marketplace Discovery & Booking Live'
                      : 'Promoted Vendor Ad Campaigns';
                  return (
                    <div
                      key={flagKey}
                      className="flex items-center justify-between gap-2 rounded-lg border border-default p-3"
                    >
                      <div>
                        <p className="text-xs font-bold text-primary">{label}</p>
                        <p className="font-mono text-xs text-secondary">
                          {flagKey}: {enabled ? 'true' : 'false'}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant={enabled ? 'primary' : 'outline'}
                        disabled={toggleFlagMutation.isPending || !flags}
                        onClick={() => toggleFlagMutation.mutate({ [flagKey]: !enabled })}
                      >
                        {enabled ? 'Disable' : 'Enable'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card variant="outlined" padding="md" className="space-y-3">
              <Typography variant="h3" weight="bold" color="textPrimary">
                Regional Rollout Shards
              </Typography>
              {regions.length === 0 ? (
                <Typography variant="caption" color="textSecondary">
                  No regional shard entries configured yet.
                </Typography>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {regions.map((region) => (
                    <div
                      key={region.regionCode}
                      className="space-y-2.5 rounded-lg border border-default p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-primary">
                            {region.displayName} ({region.regionCode}) · {region.defaultCurrency}
                          </p>
                          <p className="font-mono text-xs text-secondary">
                            {region.dbShardUrlEnvKey}
                          </p>
                        </div>
                        <Badge
                          variant={
                            region.readOnlyMode
                              ? 'neutral'
                              : region.checkoutEnabled
                                ? 'success'
                                : 'neutral'
                          }
                          size="sm"
                        >
                          {region.readOnlyMode
                            ? 'Read-Only'
                            : region.checkoutEnabled
                              ? 'Checkout Live'
                              : 'Staged'}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(['marketplaceEnabled', 'checkoutEnabled', 'readOnlyMode'] as const).map(
                          (field) => {
                            const active = Boolean(region[field]);
                            const label =
                              field === 'marketplaceEnabled'
                                ? 'Marketplace'
                                : field === 'checkoutEnabled'
                                  ? 'Checkout'
                                  : 'Read-Only';
                            return (
                              <Button
                                key={field}
                                size="sm"
                                variant={active ? 'primary' : 'outline'}
                                disabled={toggleRegionMutation.isPending}
                                onClick={() =>
                                  toggleRegionMutation.mutate({
                                    regionCode: region.regionCode,
                                    updates: { [field]: !active },
                                  })
                                }
                              >
                                {label}: {active ? 'ON' : 'OFF'}
                              </Button>
                            );
                          },
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </section>
        )
      ) : null}
    </div>
  );
}
