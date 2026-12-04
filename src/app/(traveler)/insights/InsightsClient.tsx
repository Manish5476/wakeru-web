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
}

interface TrendPoint {
  label?: string;
  month?: string;
  amount?: number;
  totalAmount?: number;
}

export function InsightsClient({ initialTripId }: { initialTripId?: string }) {
  const router = useRouter();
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
    };
    quickStats?: { topCategory?: string; savingsRate?: number; streakDays?: number };
  } | undefined)?.analytics;

  const quickStats = (insightsRaw as {
    quickStats?: { topCategory?: string; savingsRate?: number; streakDays?: number };
  } | undefined)?.quickStats;

  const trendPoints = useMemo<TrendPoint[]>(() => {
    const raw = (trendsRaw as { data?: { trends?: TrendPoint[]; monthly?: TrendPoint[] } } | undefined)?.data;
    return raw?.trends || raw?.monthly || [];
  }, [trendsRaw]);

  const categories = useMemo<InsightsCategory[]>(
    () => analytics?.summary ? analytics.categories || [] : [],
    [analytics],
  );

  const barData = useMemo(
    () =>
      trendPoints.map((pt) => ({
        label: String(pt.label || pt.month || '').slice(0, 6),
        value: Number(pt.amount ?? pt.totalAmount ?? 0),
      })),
    [trendPoints],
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
    const sum = slice.reduce((acc, c) => acc + Number(c.totalAmount || 0), 0) || 1;
    return slice.map((cat, idx) => {
      const value = Number(cat.totalAmount || 0);
      return {
        label: String(cat.category || cat._id || 'Other'),
        value,
        color: palette[idx % palette.length],
        percentage: (value / sum) * 100,
      };
    });
  }, [categories]);

  const groupComp = (groupCompRaw as {
    data?: { userShare?: number; groupAverage?: number; percentile?: number };
  } | undefined)?.data;

  const tripComp = (tripCompRaw as {
    data?: { currentTripTotal?: number; historicalAverage?: number };
  } | undefined)?.data;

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
              {formatCurrency(totalSpent, 'INR')}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              TOP CATEGORY
            </Typography>
            <div className="mt-1">
              <Badge variant="info" size="md">
                {(quickStats?.topCategory || categories[0]?.category || 'General').toUpperCase()}
              </Badge>
            </div>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              DAILY AVERAGE
            </Typography>
            <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
              {formatCurrency(analytics?.summary?.averagePerDay ?? 0, 'INR')}
            </Typography>
          </div>
        </div>
      </GlassCard>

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
              totalValue={formatCurrency(totalSpent, 'INR')}
              showLegend
            />
          )}
        </Card>
      </div>

      {/* Group & Trip Benchmarks */}
      {(groupComp || tripComp) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 tabular-nums">
          {groupComp && (
            <Card variant="outlined" padding="md" className="space-y-2">
              <Typography variant="h3" weight="bold" color="textPrimary">
                Group Comparison
              </Typography>
              <Typography variant="body" color="textSecondary">
                Your Share: <strong className="text-text-primary">{formatCurrency(groupComp.userShare ?? 0, 'INR')}</strong> · Group Average: <strong className="text-text-primary">{formatCurrency(groupComp.groupAverage ?? 0, 'INR')}</strong>
              </Typography>
            </Card>
          )}
          {tripComp && (
            <Card variant="outlined" padding="md" className="space-y-2">
              <Typography variant="h3" weight="bold" color="textPrimary">
                Trip Historical Benchmark
              </Typography>
              <Typography variant="body" color="textSecondary">
                Current Trip: <strong className="text-text-primary">{formatCurrency(tripComp.currentTripTotal ?? 0, 'INR')}</strong> · Average: <strong className="text-text-primary">{formatCurrency(tripComp.historicalAverage ?? 0, 'INR')}</strong>
              </Typography>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
