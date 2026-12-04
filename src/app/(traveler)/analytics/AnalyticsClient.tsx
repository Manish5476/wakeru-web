'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUserAnalytics, useYearlySummary } from '@/hooks/useAnalytics';
import { useDashboard } from '@/hooks/useDashboard';
import { formatCurrency } from '@/lib/formatters';
import { SimpleBarChart, SimpleDonut } from '@/components/charts/Charts';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type TimeRange = '1M' | '3M' | '6M' | '1Y' | 'ALL';

const RANGE_TABS: Array<{ key: TimeRange; label: string }> = [
  { key: '1M', label: '1M' },
  { key: '3M', label: '3M' },
  { key: '6M', label: '6M' },
  { key: '1Y', label: '1Y' },
  { key: 'ALL', label: 'ALL' },
];

interface CategoryMetric {
  category?: string;
  _id?: string;
  totalAmount?: number;
  count?: number;
}

interface MonthMetric {
  month?: string | number;
  label?: string;
  totalAmount?: number;
}

interface TripMetric {
  tripId?: string;
  title?: string;
  totalAmount?: number;
}

function computeStartDateIso(range: TimeRange, anchorTimestamp: number): string {
  if (range === 'ALL') return '';
  const now = new Date(anchorTimestamp);
  switch (range) {
    case '1M':
      return new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
    case '3M':
      return new Date(now.getFullYear(), now.getMonth() - 3, 1).toISOString();
    case '6M':
      return new Date(now.getFullYear(), now.getMonth() - 6, 1).toISOString();
    case '1Y':
      return new Date(now.getFullYear() - 1, now.getMonth(), 1).toISOString();
  }
}

export function AnalyticsClient() {
  const router = useRouter();
  const [anchorTimestamp] = useState(() => Date.now());
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [timeRange, setTimeRange] = useState<TimeRange>('3M');

  const startDate = useMemo(
    () => computeStartDateIso(timeRange, anchorTimestamp),
    [timeRange, anchorTimestamp],
  );

  const { data: dashboardData } = useDashboard();
  const {
    data: analyticsRaw,
    isLoading: analyticsLoading,
    refetch: refetchAnalytics,
  } = useUserAnalytics({
    groupBy: 'month',
    ...(startDate ? { startDate } : {}),
  });
  const { data: yearlyRaw, refetch: refetchYearly } = useYearlySummary(selectedYear);

  const analytics = (analyticsRaw as {
    data?: Record<string, unknown>;
    summary?: { totalSpent?: number; totalExpenses?: number; averagePerDay?: number };
    categories?: CategoryMetric[];
    monthlySpending?: MonthMetric[];
    tripBreakdown?: TripMetric[];
  } | undefined);
  const analyticsData = (analytics?.data as typeof analytics) || analytics;

  const yearly = (yearlyRaw as {
    data?: Record<string, unknown>;
    totalSpent?: number;
    totalExpenses?: number;
    categories?: CategoryMetric[];
    monthlyBreakdown?: MonthMetric[];
  } | undefined);
  const yearlyData = (yearly?.data as typeof yearly) || yearly;

  const summary = analyticsData?.summary;
  const categories = useMemo<CategoryMetric[]>(
    () => analyticsData?.categories || yearlyData?.categories || [],
    [analyticsData, yearlyData],
  );
  const monthlySpending = useMemo<MonthMetric[]>(
    () => analyticsData?.monthlySpending || yearlyData?.monthlyBreakdown || [],
    [analyticsData, yearlyData],
  );
  const tripBreakdown = useMemo<TripMetric[]>(
    () => analyticsData?.tripBreakdown || [],
    [analyticsData],
  );

  const totalSpent = summary?.totalSpent ?? yearlyData?.totalSpent ?? 0;
  const totalCount = summary?.totalExpenses ?? yearlyData?.totalExpenses ?? 0;
  const avgPerDay = summary?.averagePerDay ?? totalSpent / 30;
  const currency =
    (dashboardData as { baseCurrency?: string } | undefined)?.baseCurrency || 'INR';

  const barData = useMemo(
    () =>
      monthlySpending.map((m) => ({
        label: String(m.label || m.month || 'Month').slice(0, 6),
        value: Number(m.totalAmount || 0),
      })),
    [monthlySpending],
  );

  const donutData = useMemo(() => {
    const palette = [
      'var(--token-semantic-colors-accent)',
      'var(--token-semantic-colors-positive)',
      'var(--token-semantic-colors-warning)',
      'var(--token-semantic-colors-negative)',
      'var(--token-semantic-colors-interaction-primary-default)',
      'var(--token-semantic-colors-text-secondary)',
    ];
    const slice = categories.slice(0, 6);
    const sum = slice.reduce((acc, c) => acc + Number(c.totalAmount || 0), 0) || 1;
    return slice.map((c, idx) => {
      const value = Number(c.totalAmount || 0);
      return {
        label: String(c.category || c._id || 'Other'),
        value,
        color: palette[idx % palette.length],
        percentage: (value / sum) * 100,
      };
    });
  }, [categories]);

  const hasCached = Boolean(analyticsRaw || yearlyRaw);

  if (analyticsLoading && !hasCached) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={160} />
        <Skeleton height={280} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            leftIcon={<AppIcon name="arrow-left" size={18} />}
          >
            Back
          </Button>
          <div>
            <Typography variant="h1" weight="bold" color="textPrimary">
              Spending Analytics
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Analyze category distribution, monthly spend velocity, and trip comparisons.
            </Typography>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedYear((y) => y - 1)}
          >
            {selectedYear - 1}
          </Button>
          <Button variant="primary" size="sm">
            {selectedYear}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void refetchAnalytics();
              void refetchYearly();
            }}
            leftIcon={<AppIcon name="refresh-cw" size={14} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      <SegmentedTabs<TimeRange>
        tabs={RANGE_TABS}
        activeKey={timeRange}
        onChange={setTimeRange}
      />

      {/* KPIs */}
      <GlassCard variant="prominent" padding="lg">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 tabular-nums">
          <div>
            <Typography variant="caption" color="textSecondary">
              TOTAL SPEND ({timeRange})
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {formatCurrency(totalSpent, currency)}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              LOGGED EXPENSES
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {totalCount}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              DAILY AVERAGE
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {formatCurrency(avgPerDay, currency)}
            </Typography>
          </div>
        </div>
      </GlassCard>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card variant="outlined" padding="md" className="space-y-4">
          <Typography variant="h3" weight="bold" color="textPrimary">
            Monthly Spend Trend
          </Typography>
          {barData.length === 0 ? (
            <EmptyState
              icon="bar-chart-2"
              title="No Monthly Data"
              description="Add expenses in this timeframe to visualize monthly velocity."
            />
          ) : (
            <SimpleBarChart data={barData} height={220} showValues />
          )}
        </Card>

        <Card variant="outlined" padding="md" className="space-y-4">
          <Typography variant="h3" weight="bold" color="textPrimary">
            Category Share
          </Typography>
          {donutData.length === 0 ? (
            <EmptyState
              icon="pie-chart"
              title="No Category Breakdown"
              description="Category proportions appear once expenses are categorized."
            />
          ) : (
            <SimpleDonut
              data={donutData}
              totalLabel="Total"
              totalValue={formatCurrency(totalSpent, currency)}
              showLegend
            />
          )}
        </Card>
      </div>

      {/* Trip Spend Breakdown */}
      {tripBreakdown.length > 0 && (
        <Card variant="outlined" padding="md" className="space-y-3">
          <Typography variant="h3" weight="bold" color="textPrimary">
            Spend by Trip
          </Typography>
          <div className="space-y-2">
            {tripBreakdown.map((t, idx) => (
              <div
                key={t.tripId || idx}
                className="flex items-center justify-between rounded-xl border p-3"
                style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
              >
                <Typography variant="body" weight="semibold" color="textPrimary">
                  {t.title || 'Trip'}
                </Typography>
                <Typography variant="body" weight="bold" color="textPrimary" className="tabular-nums">
                  {formatCurrency(t.totalAmount || 0, currency)}
                </Typography>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
