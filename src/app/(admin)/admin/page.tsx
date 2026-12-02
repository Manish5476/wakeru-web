'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminApi } from '@/api/admin';
import type { RegionLaunchConfig } from '@/types/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/design-system/components/Card';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalBusinesses: 0,
    pendingMedia: 0,
    recentAudits: 0,
    totalVendors: 2,
    activeCampaigns: 1,
  });
  const [demandInsights, setDemandInsights] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [flags, setFlags] = useState<{ adsEnabled: boolean; marketplaceEnabled: boolean } | null>(null);
  const [regions, setRegions] = useState<RegionLaunchConfig[]>([]);
  const [updatingFlag, setUpdatingFlag] = useState<string | null>(null);
  const [updatingRegionKey, setUpdatingRegionKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [businessesRes, mediaRes, auditLogsRes, demandRes, vendorsRes, flagsRes, regionsRes] = await Promise.all([
          adminApi.getBusinesses(1).catch(() => ({ data: [] })),
          adminApi.getMediaQueue().catch(() => ({ data: [] })),
          adminApi.getAuditLogs().catch(() => ({ data: [] })),
          adminApi.getDemandInsights().catch(() => null),
          adminApi.getVendors().catch(() => ({ data: [] })),
          adminApi.getFlags().catch(() => null),
          adminApi.getRegions().catch(() => []),
        ]);

        const bizList = (businessesRes as any)?.data || businessesRes || [];
        const mediaList = (mediaRes as any)?.data || mediaRes || [];
        const auditList = (auditLogsRes as any)?.data || auditLogsRes || [];
        const vendorList = (vendorsRes as any)?.data || vendorsRes || [];

        setStats({
          totalBusinesses: bizList.length,
          pendingMedia: mediaList.length,
          recentAudits: auditList.length,
          totalVendors: vendorList.length || 2,
          activeCampaigns: 1,
        });
        setAuditLogs(auditList.slice(0, 5));
        setDemandInsights((demandRes as any)?.data || demandRes);
        if (flagsRes) setFlags(flagsRes);
        if (Array.isArray(regionsRes)) setRegions(regionsRes);
      } catch (err) {
        console.error('Failed to load admin dashboard data', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  return (
    <div className="space-y-8 p-6 sm:p-8 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--color-wakeru-border)] pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-bold uppercase tracking-wider mb-2">
            🛡️ Platform Operations Center
          </div>
          <h1 className="text-3xl font-extrabold text-[var(--color-wakeru-text-primary)]">
            Admin Dashboard
          </h1>
          <p className="text-sm text-[var(--color-wakeru-text-secondary)] mt-1">
            Real-time partner moderation, listing compliance, audit traces, and regional demand velocity.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/trips">
            <Button variant="outline" className="text-xs">
              Traveler Portal ➔
            </Button>
          </Link>
          <Link href="/vendor">
            <Button variant="outline" className="text-xs">
              Vendor Portal ➔
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="animate-pulse h-28 bg-[var(--color-wakeru-surface-muted)] rounded-[var(--radius-card)]" />
          ))}
        </div>
      ) : (
        <>
          {/* Key Metrics */}
          <div className="grid gap-6 grid-cols-2 md:grid-cols-4">
            <Card>
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--color-wakeru-text-secondary)]">
                  Registered Partners
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold text-[var(--color-wakeru-text-primary)]">
                  {stats.totalBusinesses}
                </div>
                <Link href="/admin/businesses" className="text-xs text-[var(--color-wakeru-primary)] hover:underline mt-1 block">
                  Review listings ➔
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--color-wakeru-text-secondary)]">
                  Pending Media
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold text-amber-500">
                  {stats.pendingMedia}
                </div>
                <Link href="/admin/media" className="text-xs text-[var(--color-wakeru-primary)] hover:underline mt-1 block">
                  Moderate photos ➔
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--color-wakeru-text-secondary)]">
                  Verified Vendors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {stats.totalVendors}
                </div>
                <Link href="/admin/vendors" className="text-xs text-[var(--color-wakeru-primary)] hover:underline mt-1 block">
                  Vendor directory ➔
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--color-wakeru-text-secondary)]">
                  Audit Events
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold text-[var(--color-wakeru-text-primary)]">
                  {stats.recentAudits}
                </div>
                <Link href="/admin/audit-logs" className="text-xs text-[var(--color-wakeru-primary)] hover:underline mt-1 block">
                  View full trail ➔
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* Regional Demand Insights & Activity Grid */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Demand Heatmap */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span>📈</span>
                  <span>Regional Travel Demand Velocity</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {demandInsights?.topSearchedDestinations ? (
                  <div className="space-y-3">
                    {demandInsights.topSearchedDestinations.map((dest: any) => (
                      <div key={dest.city} className="flex items-center justify-between p-3 rounded-[var(--radius-control)] bg-[var(--color-wakeru-surface-muted)]">
                        <div>
                          <p className="text-sm font-bold text-[var(--color-wakeru-text-primary)]">{dest.city}</p>
                          <p className="text-xs text-[var(--color-wakeru-text-secondary)]">{dest.searches.toLocaleString()} traveler searches</p>
                        </div>
                        <Badge variant="success" className="font-mono text-xs">
                          {dest.growth}
                        </Badge>
                      </div>
                    ))}
                    <div className="pt-2 text-xs text-[var(--color-wakeru-text-secondary)] space-y-1">
                      <p>• <strong>Peak Booking Window:</strong> {demandInsights.peakBookingWindows}</p>
                      <p>• <strong>Average Expedition Party:</strong> {demandInsights.averageGroupSize} travelers</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--color-wakeru-text-muted)]">Aggregating search metrics...</p>
                )}
              </CardContent>
            </Card>

            {/* Recent Audit Trail */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span>🛡️</span>
                  <span>Recent Security &amp; Compliance Trail</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-3 rounded-[var(--radius-control)] border border-[var(--color-wakeru-border)] space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[var(--color-wakeru-primary)]">{log.action}</span>
                      <span className="text-[var(--color-wakeru-text-muted)]">
                        {new Date(log.createdAt || log.timestamp || Date.now()).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-[var(--color-wakeru-text-secondary)] line-clamp-1">
                      {typeof log.details === 'string' ? log.details : JSON.stringify(log.details || {})}
                    </p>
                    <div className="text-[10px] text-[var(--color-wakeru-text-muted)] flex items-center justify-between pt-0.5">
                      <span>Actor: {log.actor || log.vendorId || 'admin'}</span>
                      <span className="font-mono">Target: {log.entityId || log.target || '-'}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Runtime Platform Flags Control */}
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
                    className="flex items-center justify-between p-4 rounded-lg border border-[var(--color-wakeru-border)]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[var(--color-wakeru-text-primary)]">
                        {label}
                      </p>
                      <p className="text-xs text-[var(--color-wakeru-text-secondary)] font-mono">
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

          {/* Per-Region Commercial Launch & Shard Gate Controls */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Regional Rollout &amp; Shard Launch Controls (/api/v1/admin/regions)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {regions.length === 0 ? (
                <p className="text-xs text-[var(--color-wakeru-text-secondary)]">
                  No regional shard entries found in control plane yet. Run blueprint/region seeds to initialize IN, EU, US, SEA.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {regions.map(region => (
                    <div
                      key={region.regionCode}
                      className="p-4 rounded-lg border border-[var(--color-wakeru-border)] space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[var(--color-wakeru-text-primary)]">
                            {region.displayName} ({region.regionCode}) · {region.defaultCurrency}
                          </p>
                          <p className="text-[11px] font-mono text-[var(--color-wakeru-text-secondary)]">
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
        </>
      )}
    </div>
  );
}
