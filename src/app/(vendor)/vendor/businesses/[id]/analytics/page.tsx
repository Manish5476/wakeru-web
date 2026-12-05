'use client';

import React, { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { vendorApi } from '@/api/vendor';
import { formatCurrency } from '@/lib/formatters';
import { useRegionStore } from '@/stores/region.store';
import { Card, CardContent, CardHeader, CardTitle } from '@/design-system/components/Card';
import { Button } from '@/design-system/components/Button';
import { Badge } from '@/design-system/components/Badge';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { BusinessNavTabs } from '@/features/vendor/BusinessNavTabs';

type Timeframe = '7d' | '30d' | '90d' | '1y';

interface FeederMarketItem {
  city: string;
  share?: number;
  count?: number;
}

interface AnalyticsPayload {
  views?: number;
  uniqueVisitors?: number;
  inquiries?: number;
  leadsCount?: number;
  confirmedBookings?: number;
  bookingsCount?: number;
  revenueMinor?: number;
  revenue?: number;
  currency?: string;
  avgStayDurationNights?: number;
  growthPct?: number;
  feederCities?: FeederMarketItem[];
  topCities?: FeederMarketItem[];
}

export default function BusinessAnalyticsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();
  const regionCurrency = useRegionStore((s) => s.currency);

  const [timeframe, setTimeframe] = useState<Timeframe>('30d');
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    vendorApi
      .getAnalytics(id, timeframe)
      .then((res) => {
        if (!active) return;
        const payload =
          res && typeof res === 'object' && 'data' in res
            ? (res as { data: AnalyticsPayload }).data
            : (res as AnalyticsPayload | null);
        setData(payload || {});
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load analytics metrics.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, timeframe]);

  const views = Math.max(0, Number(data?.views ?? 0));
  const visitors = Math.max(0, Number(data?.uniqueVisitors ?? 0));
  const inquiries = Math.max(0, Number(data?.inquiries ?? data?.leadsCount ?? 0));
  const bookings = Math.max(
    0,
    Number(data?.confirmedBookings ?? data?.bookingsCount ?? 0),
  );
  const currency = data?.currency || regionCurrency || 'INR';
  const revenueMajor =
    data?.revenueMinor !== undefined
      ? Number(data.revenueMinor) / 100
      : Number(data?.revenue ?? 0);

  const conversionRate =
    views > 0 ? ((bookings / views) * 100).toFixed(1) : '0.0';
  const visitorPct = views > 0 ? Math.min(100, Math.round((visitors / views) * 100)) : 0;
  const inquiryPct = views > 0 ? Math.min(100, Math.round((inquiries / views) * 100)) : 0;
  const bookingPct = views > 0 ? Math.min(100, Math.round((bookings / views) * 100)) : 0;
  const feederList = data?.feederCities || data?.topCities || [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => router.push('/vendor')}>
            &larr; Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-primary sm:text-3xl">
              Performance &amp; Analytics
            </h1>
            <p className="mt-0.5 text-xs text-secondary">
              Discovery impressions, group booking conversions, and live revenue velocity.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-control border border-default bg-surface-muted p-1">
          {(['7d', '30d', '90d', '1y'] as const).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => {
                setLoading(true);
                setTimeframe(tf);
              }}
              className={`rounded px-3 py-1 text-xs font-semibold transition-all ${
                timeframe === tf
                  ? 'bg-primary text-inverse shadow-xs'
                  : 'text-secondary hover:text-primary'
              }`}
            >
              {tf === '7d'
                ? '7 Days'
                : tf === '30d'
                  ? '30 Days'
                  : tf === '90d'
                    ? '3 Months'
                    : '1 Year'}
            </button>
          ))}
        </div>
      </div>

      <BusinessNavTabs businessId={id} activeTab="analytics" />

      {errorMsg ? (
        <Card className="p-6">
          <EmptyState
            icon="bar-chart"
            title="Analytics Unavailable"
            description={errorMsg}
          />
        </Card>
      ) : loading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Skeleton height={110} />
          <Skeleton height={110} />
          <Skeleton height={110} />
          <Skeleton height={110} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
            <Card className="space-y-2 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-secondary">
                Total Views
              </p>
              <div className="text-2xl font-extrabold text-primary sm:text-3xl tabular-nums">
                {views.toLocaleString()}
              </div>
              <p className="text-xs text-secondary">
                {data?.growthPct !== undefined
                  ? `${data.growthPct >= 0 ? '+' : ''}${data.growthPct.toFixed(1)}% vs prior period`
                  : `Period: ${timeframe}`}
              </p>
            </Card>

            <Card className="space-y-2 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-secondary">
                Inquiries &amp; Leads
              </p>
              <div className="text-2xl font-extrabold text-accent sm:text-3xl tabular-nums">
                {inquiries.toLocaleString()}
              </div>
              <p className="text-xs text-secondary tabular-nums">
                {visitors.toLocaleString()} unique visitors
              </p>
            </Card>

            <Card className="space-y-2 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-secondary">
                Confirmed Bookings
              </p>
              <div className="text-2xl font-extrabold text-success sm:text-3xl tabular-nums">
                {bookings.toLocaleString()}
              </div>
              <Badge variant="success" className="text-xs">
                {conversionRate}% conversion
              </Badge>
            </Card>

            <Card className="space-y-2 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-secondary">
                Generated Revenue
              </p>
              <div className="text-2xl font-extrabold text-primary sm:text-3xl tabular-nums">
                {formatCurrency(revenueMajor, currency)}
              </div>
              <p className="text-xs text-muted">
                {data?.avgStayDurationNights
                  ? `Avg ${data.avgStayDurationNights.toFixed(1)} nights / booking`
                  : 'Captured net booking volume'}
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <span>Discovery Conversion Funnel</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {views === 0 && visitors === 0 && inquiries === 0 && bookings === 0 ? (
                  <EmptyState
                    icon="bar-chart"
                    title="No Funnel Traffic Yet"
                    description="Discovery impressions and booking funnel ratios will populate as travelers view this listing."
                  />
                ) : (
                  <div className="space-y-3">
                    <div>
                      <div className="mb-1 flex justify-between text-xs font-medium">
                        <span>1. Discover Impressions</span>
                        <span className="font-bold tabular-nums">{views.toLocaleString()}</span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div className="h-full w-full rounded-full bg-info" />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-xs font-medium">
                        <span>2. Unique Visitors</span>
                        <span className="font-bold tabular-nums">
                          {visitors.toLocaleString()} ({visitorPct}%)
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${visitorPct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-xs font-medium">
                        <span>3. Inquiries &amp; Leads</span>
                        <span className="font-bold tabular-nums">
                          {inquiries.toLocaleString()} ({inquiryPct}%)
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full bg-warning"
                          style={{ width: `${inquiryPct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-xs font-medium">
                        <span>4. Confirmed Bookings</span>
                        <span className="font-bold text-success tabular-nums">
                          {bookings.toLocaleString()} ({conversionRate}%)
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full bg-success"
                          style={{ width: `${bookingPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <span>Top Traveler Feeder Markets</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {feederList.length === 0 ? (
                  <EmptyState
                    icon="map-pin"
                    title="No Origin Data Yet"
                    description="City-level demand origin breakdowns appear once discovery views accumulate."
                  />
                ) : (
                  <div className="space-y-3">
                    {feederList.map((item) => {
                      const pct = Math.min(100, Math.max(0, Number(item.share ?? 0)));
                      return (
                        <div key={item.city} className="space-y-1">
                          <div className="flex justify-between text-xs font-medium">
                            <span className="text-primary">{item.city}</span>
                            <span className="font-mono text-secondary tabular-nums">
                              {pct}%
                              {item.count !== undefined ? ` (${item.count} views)` : ''}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
