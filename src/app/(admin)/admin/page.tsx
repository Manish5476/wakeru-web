'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminApi } from '@/api/admin';
import { masterAdminApi } from '@/api/master';
import type { RegionLaunchConfig } from '@/types/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/design-system/components/Card';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { AppIcon } from '@/design-system/components/AppIcon';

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

const DASHBOARD_TABS: Array<{ id: DashboardTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'insights', label: 'Insights & audit' },
  { id: 'controls', label: 'Controls' },
];

function extractArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object' && 'data' in value && Array.isArray((value as { data: unknown }).data)) {
    return (value as { data: T[] }).data;
  }
  return [];
}

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [stats, setStats] = useState({
    totalBusinesses: 0,
    pendingMedia: 0,
    recentAudits: 0,
    totalVendors: 0,
    activeCampaigns: 0,
    masterCategories: 0,
    masterItems: 0,
  });
  const [demandInsights, setDemandInsights] = useState<DemandInsightsSummary | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [flags, setFlags] = useState<{ adsEnabled: boolean; marketplaceEnabled: boolean } | null>(null);
  const [regions, setRegions] = useState<RegionLaunchConfig[]>([]);
  const [updatingFlag, setUpdatingFlag] = useState<string | null>(null);
  const [updatingRegionKey, setUpdatingRegionKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        const [
          businessesRes,
          mediaRes,
          auditLogsRes,
          demandRes,
          vendorsRes,
          flagsRes,
          regionsRes,
          campaignsRes,
          masterStatsRes,
          overviewStatsRes,
        ] = await Promise.all([
          adminApi.getBusinesses(1).catch(() => ({ data: [] })),
          adminApi.getMediaQueue().catch(() => ({ data: [] })),
          adminApi.getAuditLogs().catch(() => ({ data: [] })),
          adminApi.getDemandInsights().catch(() => null),
          adminApi.getVendors().catch(() => ({ data: [] })),
          adminApi.getFlags().catch(() => null),
          adminApi.getRegions().catch(() => []),
          adminApi.getCampaigns(1).catch(() => ({ data: [] })),
          masterAdminApi.getStats().catch(() => null),
          adminApi.getStats().catch(() => null),
        ]);

        if (!active) return;

        const bizList = extractArray<unknown>(businessesRes);
        const mediaList = extractArray<unknown>(mediaRes);
        const auditList = extractArray<AdminAuditLog>(auditLogsRes);
        const vendorList = extractArray<unknown>(vendorsRes);
        const campaignList = extractArray<{ status?: string }>(campaignsRes);
        const masterStats =
          masterStatsRes && typeof masterStatsRes === 'object' && 'data' in masterStatsRes
            ? ((masterStatsRes as { data?: Record<string, unknown> }).data ?? {})
            : {};
        const overviewStats =
          overviewStatsRes && typeof overviewStatsRes === 'object' && 'data' in overviewStatsRes
            ? ((overviewStatsRes as { data?: Record<string, unknown> }).data ?? {})
            : {};

        setStats({
          totalBusinesses: Number(overviewStats.totalBusinesses ?? bizList.length),
          pendingMedia: Number(overviewStats.pendingMedia ?? mediaList.length),
          recentAudits: Number(overviewStats.recentAudits ?? auditList.length),
          totalVendors: Number(overviewStats.totalVendors ?? vendorList.length),
          activeCampaigns: campaignList.filter(
            (c) => String(c.status || '').toLowerCase() === 'active',
          ).length,
          masterCategories: Number(
            masterStats.totalCategories ?? masterStats.categoryCount ?? 0,
          ),
          masterItems: Number(masterStats.totalItems ?? masterStats.itemCount ?? 0),
        });
        setAuditLogs(auditList.slice(0, 5));

        const unwrappedDemand =
          demandRes && typeof demandRes === 'object' && 'data' in demandRes
            ? (demandRes as { data: DemandInsightsSummary }).data
            : (demandRes as DemandInsightsSummary | null);
        setDemandInsights(unwrappedDemand);
        if (flagsRes) setFlags(flagsRes);
        if (Array.isArray(regionsRes)) setRegions(regionsRes);
      } catch (err) {
        console.error('Failed to load admin dashboard data', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto flex min-h-full max-w-7xl flex-col gap-4 p-4 sm:p-6">
      <header className="flex flex-col justify-between gap-3 border-b border-default pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1.5 inline-flex items-center rounded-full bg-surface-muted px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-secondary">
            Platform Operations Center
          </div>
          <h1 className="text-2xl font-bold text-primary">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-xs text-secondary">
            Real-time partner moderation, listing compliance, audit traces, and regional demand velocity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/master">
            <Button variant="primary" size="sm">
              Master Lists ({stats.masterCategories}/{stats.masterItems})
            </Button>
          </Link>
        </div>
      </header>

      <div
        role="tablist"
        aria-label="Admin dashboard sections"
        className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-lg border border-default bg-surface-sunken p-1"
      >
        {DASHBOARD_TABS.map(tab => (
          <button
            key={tab.id}
            id={`dashboard-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls="dashboard-content-panel"
            onClick={() => setActiveTab(tab.id)}
            className={`shrink-0 rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-surface-raised text-primary shadow-sm'
                : 'text-secondary hover:text-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        id="dashboard-content-panel"
        role="tabpanel"
        aria-labelledby={`dashboard-tab-${activeTab}`}
        tabIndex={0}
        className="min-w-0"
      >
      {loading ? (
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-24 animate-pulse rounded-card bg-surface-muted" />
          ))}
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
          <section className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Card>
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-secondary">
                  Registered Partners
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold text-primary">
                  {stats.totalBusinesses}
                </div>
                <Link href="/admin/businesses" className="text-xs text-accent hover:underline mt-1 block">
                  Review listings
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-secondary">
                  Pending Media
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold text-warning">
                  {stats.pendingMedia}
                </div>
                <Link href="/admin/media" className="text-xs text-accent hover:underline mt-1 block">
                  Moderate photos
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-secondary">
                  Verified Vendors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold text-success">
                  {stats.totalVendors}
                </div>
                <Link href="/admin/vendors" className="text-xs text-accent hover:underline mt-1 block">
                  Vendor directory
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-secondary">
                  Audit Events
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold text-primary">
                  {stats.recentAudits}
                </div>
                <Link href="/admin/audit-logs" className="text-xs text-accent hover:underline mt-1 block">
                  View full trail
                </Link>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: 'Booking queue', href: '/admin/bookings', icon: 'calendar' },
              { label: 'Reservations', href: '/admin/reservations', icon: 'ticket' },
              { label: 'Master data', href: '/admin/master', icon: 'layers' },
              { label: 'Audit logs', href: '/admin/audit-logs', icon: 'file-text' },
            ].map(item => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-2 rounded-lg border border-default bg-surface-raised px-3 py-2.5 text-xs font-semibold text-primary transition-colors hover:bg-surface-sunken"
              >
                <span className="text-accent"><AppIcon name={item.icon} size={15} /></span>
                {item.label}
              </Link>
            ))}
          </div>
          </section>
          )}

          {activeTab === 'marketplace' && (
            <section aria-label="Marketplace overview" className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                { label: 'Registered partners', value: stats.totalBusinesses, href: '/admin/businesses', action: 'Review businesses' },
                { label: 'Pending media', value: stats.pendingMedia, href: '/admin/media', action: 'Review media' },
                { label: 'Verified vendors', value: stats.totalVendors, href: '/admin/vendors', action: 'Open directory' },
                { label: 'Active campaigns', value: stats.activeCampaigns, href: '/admin/campaigns', action: 'Manage campaigns' },
              ].map(item => (
                <Card key={item.label} className="flex min-h-28 flex-col justify-between p-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-secondary">{item.label}</p>
                    <p className="mt-2 text-2xl font-bold text-primary">{item.value}</p>
                  </div>
                  <Link href={item.href} className="mt-2 text-xs font-semibold text-accent hover:underline">
                    {item.action}
                  </Link>
                </Card>
              ))}
            </section>
          )}

          {activeTab === 'insights' && (
          <section aria-label="Insights and audit" className="grid gap-4 lg:grid-cols-2">
          <div className="grid gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span>Regional Travel Demand Velocity</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {demandInsights?.topSearchedDestinations ? (
                  <div className="space-y-3">
                    {demandInsights.topSearchedDestinations.map(dest => (
                      <div key={dest.city} className="flex items-center justify-between p-3 rounded-control bg-surface-muted">
                        <div>
                          <p className="text-sm font-bold text-primary">{dest.city}</p>
                          <p className="text-xs text-secondary">{dest.searches.toLocaleString()} traveler searches</p>
                        </div>
                        <Badge variant="success" className="font-mono text-xs">
                          {dest.growth}
                        </Badge>
                      </div>
                    ))}
                    <div className="pt-2 text-xs text-secondary space-y-1">
                      <p>• <strong>Peak Booking Window:</strong> {demandInsights.peakBookingWindows}</p>
                      <p>• <strong>Average Expedition Party:</strong> {demandInsights.averageGroupSize} travelers</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted">Aggregating search metrics...</p>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span>Recent Security &amp; Compliance Trail</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {auditLogs.map((log, index) => {
                  const rawTs = log.createdAt || log.timestamp;
                  return (
                    <div key={log.id || `${log.action || 'log'}-${index}`} className="p-3 rounded-control border border-default space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-accent">{log.action}</span>
                        <span className="text-muted">
                          {rawTs ? new Date(rawTs).toLocaleTimeString() : '-'}
                        </span>
                      </div>
                      <p className="text-secondary line-clamp-1">
                        {typeof log.details === 'string' ? log.details : JSON.stringify(log.details || {})}
                      </p>
                      <div className="text-xs text-muted flex items-center justify-between pt-0.5">
                        <span>Actor: {log.actor || log.vendorId || 'admin'}</span>
                        <span className="font-mono">Target: {log.entityId || log.target || '-'}</span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
          </section>
          )}

          {activeTab === 'controls' && (
          <section aria-label="Platform controls" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Runtime Feature Flags (/api/v1/admin/flags)</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(['marketplaceEnabled', 'adsEnabled'] as const).map(flagKey => {
                const enabled = Boolean(flags?.[flagKey]);
                const label =
                  flagKey === 'marketplaceEnabled'
                    ? 'Marketplace Discovery & Booking Live'
                    : 'Promoted Vendor Ad Campaigns';
                return (
                  <div
                    key={flagKey}
                    className="flex items-center justify-between p-4 rounded-lg border border-default"
                  >
                    <div>
                      <p className="text-sm font-bold text-primary">
                        {label}
                      </p>
                      <p className="text-xs text-secondary font-mono">
                        {flagKey}: {enabled ? 'true' : 'false'}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={enabled ? 'primary' : 'outline'}
                      disabled={updatingFlag === flagKey || !flags}
                      onClick={async () => {
                        if (!flags) return;
                        setUpdatingFlag(flagKey);
                        try {
                          const updated = await adminApi.updateFlags({ [flagKey]: !enabled });
                          setFlags(updated);
                        } finally {
                          setUpdatingFlag(null);
                        }
                      }}
                    >
                      {enabled ? 'Disable' : 'Enable'}
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Regional Rollout &amp; Shard Launch Controls (/api/v1/admin/regions)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {regions.length === 0 ? (
                <p className="text-xs text-secondary">
                  No regional shard entries found in control plane yet. Run blueprint/region seeds to initialize IN, EU, US, SEA.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {regions.map(region => (
                    <div
                      key={region.regionCode}
                      className="p-4 rounded-lg border border-default space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-primary">
                            {region.displayName} ({region.regionCode}) · {region.defaultCurrency}
                          </p>
                          <p className="text-xs font-mono text-secondary">
                            {region.dbShardUrlEnvKey}
                          </p>
                        </div>
                        <Badge variant={region.readOnlyMode ? 'default' : region.checkoutEnabled ? 'success' : 'default'}>
                          {region.readOnlyMode ? 'Read-Only' : region.checkoutEnabled ? 'Checkout Live' : 'Staged'}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {(['marketplaceEnabled', 'checkoutEnabled', 'readOnlyMode'] as const).map(field => {
                          const active = Boolean(region[field]);
                          const busyKey = `${region.regionCode}:${field}`;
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
                              disabled={updatingRegionKey === busyKey}
                              onClick={async () => {
                                setUpdatingRegionKey(busyKey);
                                try {
                                  const updated = await adminApi.updateRegionFlags(region.regionCode, {
                                    [field]: !active,
                                  });
                                  setRegions(prev =>
                                    prev.map(r => (r.regionCode === updated.regionCode ? updated : r))
                                  );
                                } finally {
                                  setUpdatingRegionKey(null);
                                }
                              }}
                            >
                              {label}: {active ? 'ON' : 'OFF'}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          </section>
          )}
        </>
      )}
      </div>
    </div>
  );
}
