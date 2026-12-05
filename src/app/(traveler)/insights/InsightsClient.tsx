'use client';

import React, { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  useGroupComparison,
  useInsightsData,
  useSpendingTrends,
  useTripComparison,
} from '@/hooks/useInsights';
import { useMyTrips } from '@/hooks/useTrips';
import { formatCurrency } from '@/lib/formatters';
import { useRegionStore } from '@/stores/region.store';
import { SimpleBarChart, SimpleDonut } from '@/components/charts/Charts';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Typography } from '@/design-system/components/Typography';

interface InsightsCategory {
  category?: string;
  _id?: string;
  totalAmount?: number;
  total?: number;
}

interface TrendPoint {
  label?: string;
  month?: string;
  day?: string;
  amount?: number;
  totalAmount?: number;
  total?: number;
}

type TopCategoryValue =
  | string
  | { category?: string; total?: number };

export function InsightsClient({ initialTripId }: { initialTripId?: string }) {
  const router = useRouter();
  const currency = useRegionStore((s) => s.currency) || 'INR';
  const { data: tripsPages } = useMyTrips();
  const firstTripId = tripsPages?.pages[0]?.trips?.[0]?._id || '';
  const activeTripId = initialTripId || firstTripId;

  const { data: insightsRaw, isLoading: insightsLoading } = useInsightsData();
  const { data: trendsRaw, isLoading: trendsLoading } = useSpendingTrends();
  const { data: tripCompRaw } = useTripComparison(activeTripId);
  const { data: groupCompRaw } = useGroupComparison(activeTripId);

  const analytics = (insightsRaw as {
    analytics?: {
      summary?: { totalSpent?: number; averagePerDay?: number; totalExpenses?: number };
      categories?: InsightsCategory[];
      monthlySpending?: TrendPoint[];
      dailySpending?: TrendPoint[];
      dayOfWeekPattern?: TrendPoint[];
    };
  } | undefined)?.analytics;

  const quickStats = (insightsRaw as {
    quickStats?: {
      topCategory?: TopCategoryValue;
      savingsRate?: number;
      streakDays?: number;
      spendingChange?: number;
      pendingSettlements?: number;
    };
  } | undefined)?.quickStats;

  const trendPoints = useMemo<TrendPoint[]>(() => {
    const raw = (trendsRaw as {
      data?: { trends?: TrendPoint[]; monthly?: TrendPoint[] };
    } | undefined)?.data;
    const fromTrends = raw?.trends || raw?.monthly || [];
    if (fromTrends.length > 0) return fromTrends;
    return analytics?.monthlySpending || analytics?.dailySpending || [];
  }, [trendsRaw, analytics]);

  const categories = useMemo<InsightsCategory[]>(
    () => analytics?.categories || [],
    [analytics],
  );

  const barData = useMemo(
    () =>
      trendPoints.map((pt) => ({
        label: String(pt.label || pt.month || pt.day || '').slice(0, 8),
        value: Number(pt.amount ?? pt.totalAmount ?? pt.total ?? 0),
      })),
    [trendPoints],
  );

  const dayPatternData = useMemo(
    () =>
      (analytics?.dayOfWeekPattern || []).map((pt) => ({
        label: String(pt.day || pt.label || '').slice(0, 3),
        value: Number(pt.amount ?? pt.total ?? pt.totalAmount ?? 0),
      })),
    [analytics],
  );

  const donutData = useMemo(() => {
    const palette = [
      'var(--token-semantic-colors-accent)',
      'var(--token-semantic-colors-positive)',
      'var(--token-semantic-colors-warning)',
      'var(--token-semantic-colors-negative)',
      'var(--token-semantic-colors-interaction-primary-default)',
    ];
    const slice = categories.slice(0, 5);
    const sum =
      slice.reduce((acc, c) => acc + Number(c.totalAmount ?? c.total ?? 0), 0) || 1;
    return slice.map((cat, idx) => {
      const value = Number(cat.totalAmount ?? cat.total ?? 0);
      return {
        label: String(cat.category || cat._id || 'Other'),
        value,
        color: palette[idx % palette.length],
        percentage: (value / sum) * 100,
      };
    });
  }, [categories]);

  const topCategoryLabel = useMemo(() => {
    const raw = quickStats?.topCategory;
    if (typeof raw === 'string' && raw.trim()) return raw;
    if (raw && typeof raw === 'object' && raw.category) return raw.category;
    return categories[0]?.category || 'General';
  }, [quickStats?.topCategory, categories]);

  const topCategoryTotal =
    typeof quickStats?.topCategory === 'object' && quickStats.topCategory
      ? quickStats.topCategory.total
      : undefined;

  const groupComp = useMemo(() => {
    const raw = (groupCompRaw as {
      data?: {
        mySpending?: number;
        averageSpending?: number;
        userShare?: number;
        groupAverage?: number;
        percentile?: number;
      };
    } | undefined)?.data;
    if (!raw) return null;
    const mySpend = raw.mySpending ?? raw.userShare ?? 0;
    const avgSpend = raw.averageSpending ?? raw.groupAverage ?? 0;
    return {
      mySpending: mySpend,
      averageSpending: avgSpend,
      difference: mySpend - avgSpend,
    };
  }, [groupCompRaw]);

  const tripComp = (tripCompRaw as {
    data?: { currentTripTotal?: number; historicalAverage?: number };
  } | undefined)?.data;

  const smartInsights = useMemo(() => {
    const list: Array<{ title: string; desc: string; variant: 'info' | 'warning' | 'success' }> =
      [];
    const change = quickStats?.spendingChange ?? 0;
    if (change > 15) {
      list.push({
        title: 'Spending Acceleration',
        desc: `Monthly outflow is up by ${change}% compared to last period.`,
        variant: 'warning',
      });
    } else if (change < -15) {
      list.push({
        title: 'Optimized Outflow',
        desc: `Spending dropped ${Math.abs(change)}% compared to last period.`,
        variant: 'success',
      });
    }
    if (topCategoryLabel !== 'General') {
      list.push({
        title: 'Dominant Category',
        desc: `Top spend category is "${topCategoryLabel}"${
          topCategoryTotal !== undefined
            ? ` totaling ${formatCurrency(topCategoryTotal, currency)}`
            : ''
        }.`,
        variant: 'info',
      });
    }
    if ((quickStats?.pendingSettlements ?? 0) > 0) {
      list.push({
        title: 'Pending Settlements',
        desc: `${quickStats?.pendingSettlements} unsettled expense claims awaiting resolution.`,
        variant: 'warning',
      });
    }
    if (groupComp && Math.abs(groupComp.difference) > 100) {
      list.push({
        title: 'Group Baseline Variance',
        desc:
          groupComp.difference > 0
            ? `Contributions are ${formatCurrency(Math.abs(groupComp.difference), currency)} above group average.`
            : `Contributions are ${formatCurrency(Math.abs(groupComp.difference), currency)} below group average.`,
        variant: groupComp.difference > 0 ? 'info' : 'success',
      });
    }
    return list;
  }, [quickStats, topCategoryLabel, topCategoryTotal, currency, groupComp]);

  const isLoading = (insightsLoading || trendsLoading) && !insightsRaw && !trendsRaw;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={160} />
        <Skeleton height={260} />
      </div>
    );
  }

  const totalSpent = analytics?.summary?.totalSpent ?? 0;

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
              Spending Insights
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Smart trends, top spending categories, and group benchmarks.
            </Typography>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push('/analytics')}
        >
          Full Analytics
        </Button>
      </div>

      {/* KPI Hero */}
      <GlassCard variant="prominent" padding="lg">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 tabular-nums">
          <div>
            <Typography variant="caption" color="textSecondary">
              RECENT SPEND VOLUME
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {formatCurrency(totalSpent, currency)}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              TOP CATEGORY
            </Typography>
            <div className="mt-1">
              <Badge variant="info" size="md">
                {topCategoryLabel.toUpperCase()}
              </Badge>
            </div>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              DAILY AVERAGE
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {formatCurrency(analytics?.summary?.averagePerDay ?? 0, currency)}
            </Typography>
          </div>
        </div>
      </GlassCard>

      {/* Smart Callouts */}
      {smartInsights.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {smartInsights.map((item) => (
            <Card key={item.title} variant="outlined" padding="md" className="space-y-1">
              <Badge variant={item.variant} size="sm">
                {item.title}
              </Badge>
              <Typography variant="bodySm" color="textSecondary">
                {item.desc}
              </Typography>
            </Card>
          ))}
        </div>
      )}

      {/* Visual Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card variant="outlined" padding="md" className="space-y-4">
          <Typography variant="h3" weight="bold" color="textPrimary">
            Spending Velocity
          </Typography>
          {barData.length === 0 ? (
            <EmptyState
              icon="trending-up"
              title="No Trend History"
              description="Spending trends populate once monthly history accumulates."
            />
          ) : (
            <SimpleBarChart data={barData} height={220} showValues />
          )}
        </Card>

        <Card variant="outlined" padding="md" className="space-y-4">
          <Typography variant="h3" weight="bold" color="textPrimary">
            Category Allocation
          </Typography>
          {donutData.length === 0 ? (
            <EmptyState
              icon="pie-chart"
              title="No Category Insights"
              description="Log categorized expenses to inspect spending habits."
            />
          ) : (
            <SimpleDonut
              data={donutData}
              totalLabel="Spent"
              totalValue={formatCurrency(totalSpent, currency)}
              showLegend
            />
          )}
        </Card>
      </div>

      {dayPatternData.length > 0 && (
        <Card variant="outlined" padding="md" className="space-y-4">
          <Typography variant="h3" weight="bold" color="textPrimary">
            Day-of-Week Pattern
          </Typography>
          <SimpleBarChart data={dayPatternData} height={180} showValues />
        </Card>
      )}

      {/* Group & Trip Benchmarks */}
      {(groupComp || tripComp) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 tabular-nums">
          {groupComp && (
            <Card variant="outlined" padding="md" className="space-y-2">
              <Typography variant="h3" weight="bold" color="textPrimary">
                Group Comparison
              </Typography>
              <Typography variant="body" color="textSecondary">
                Your Share:{' '}
                <strong className="text-text-primary">
                  {formatCurrency(groupComp.mySpending, currency)}
                </strong>{' '}
                · Group Average:{' '}
                <strong className="text-text-primary">
                  {formatCurrency(groupComp.averageSpending, currency)}
                </strong>
              </Typography>
            </Card>
          )}
          {tripComp && (
            <Card variant="outlined" padding="md" className="space-y-2">
              <Typography variant="h3" weight="bold" color="textPrimary">
                Trip Historical Benchmark
              </Typography>
              <Typography variant="body" color="textSecondary">
                Current Trip:{' '}
                <strong className="text-text-primary">
                  {formatCurrency(tripComp.currentTripTotal ?? 0, currency)}
                </strong>{' '}
                · Average:{' '}
                <strong className="text-text-primary">
                  {formatCurrency(tripComp.historicalAverage ?? 0, currency)}
                </strong>
              </Typography>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
