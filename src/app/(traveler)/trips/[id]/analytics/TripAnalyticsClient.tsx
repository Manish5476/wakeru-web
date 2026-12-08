'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { SimpleBarChart, SimpleDonut } from '@/components/charts/Charts';
import { useTripAnalyticsSummary } from '@/hooks/useAnalytics';
import { useTripAnalytics } from '@/hooks/useExpenses';
import { useTrip } from '@/hooks/useTrips';
import { formatCurrency } from '@/lib/formatters';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import {
  EmptyState,
  RetryErrorState,
  Skeleton,
} from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Typography } from '@/design-system/components/Typography';

const PALETTE = [
  'var(--token-domain-colors-expense-category-food)',
  'var(--token-domain-colors-expense-category-stay)',
  'var(--token-domain-colors-expense-category-transport)',
  'var(--token-domain-colors-expense-category-activity)',
  'var(--token-domain-colors-expense-category-shopping)',
  'var(--token-domain-colors-expense-category-other)',
];

interface TripAnalyticsSummaryShape {
  summary?: {
    totalSpent?: number;
    totalExpenses?: number;
    averagePerExpense?: number;
    averagePerDay?: number;
    averagePerPerson?: number;
  };
  settlement?: {
    settlementRate?: number;
    settledCount?: number;
    unsettledCount?: number;
  };
  highestExpense?: {
    title?: string;
    amountBase?: number;
    paidByName?: string;
  } | null;
  categories?: Array<{
    _id?: string;
    category?: string;
    totalAmount?: number;
    total?: number;
  }>;
  dailySpending?: Array<{
    _id?: string;
    date?: string;
    label?: string;
    totalAmount?: number;
    total?: number;
  }>;
}

export function TripAnalyticsClient({ tripId }: { tripId: string }) {
  const router = useRouter();
  const { data: trip } = useTrip(tripId);
  const {
    data,
    isLoading: expenseLoading,
    isError: expenseError,
    error: expenseErr,
    refetch: refetchExpenses,
  } = useTripAnalytics(tripId);
  const {
    data: summaryRaw,
    isLoading: summaryLoading,
    isError: summaryError,
    error: summaryErr,
    refetch: refetchSummary,
  } = useTripAnalyticsSummary(tripId);

  const baseCurrency = trip?.baseCurrency || 'INR';
  const payload = (data ?? {}) as {
    overall?: { totalSpent?: number; expenseCount?: number };
    byCategory?: Array<{
      _id?: string;
      category?: string;
      totalAmount?: number;
      total?: number;
    }>;
    dailyTrend?: Array<{
      _id?: string;
      date?: string;
      label?: string;
      totalAmount?: number;
      total?: number;
    }>;
  };
  const deepAnalytics = (summaryRaw ?? {}) as TripAnalyticsSummaryShape;

  const categories = payload.byCategory?.length
    ? payload.byCategory
    : (deepAnalytics.categories ?? []);
  const dailyTrend = payload.dailyTrend?.length
    ? payload.dailyTrend
    : (deepAnalytics.dailySpending ?? []);
  const totalSpent =
    deepAnalytics.summary?.totalSpent ?? payload.overall?.totalSpent ?? 0;

  const isLoading = expenseLoading && summaryLoading;
  const isError = expenseError && summaryError;
  const activeError = summaryErr || expenseErr;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(`/trips/${tripId}`)}
            leftIcon={<AppIcon name="arrow-left" size={18} />}
          >
            Back to Trip
          </Button>
          <div>
            <Typography variant="h1" weight="bold" color="textPrimary">
              Trip Analytics
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {trip?.title || 'Group Trip Spend Intelligence'}
            </Typography>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/trips/${tripId}/insights`)}
          leftIcon={<AppIcon name="sparkles" size={15} />}
        >
          AI Insights
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton height={120} />
          <Skeleton height={240} />
        </div>
      ) : isError ? (
        <RetryErrorState
          title="Failed to load analytics"
          message={
            activeError instanceof Error
              ? activeError.message
              : 'Check your connection and retry.'
          }
          onRetry={() => {
            void refetchExpenses();
            void refetchSummary();
          }}
        />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <GlassCard padding="lg">
              <Typography variant="caption" color="textTertiary">
                TOTAL TRIP EXPENSES
              </Typography>
              <Typography variant="display" weight="bold" color="primary">
                {formatCurrency(totalSpent, baseCurrency)}
              </Typography>
            </GlassCard>
            <GlassCard padding="lg">
              <Typography variant="caption" color="textTertiary">
                AVG PER DAY
              </Typography>
              <Typography variant="h2" weight="bold" color="textPrimary">
                {formatCurrency(
                  deepAnalytics.summary?.averagePerDay ?? 0,
                  baseCurrency,
                )}
              </Typography>
            </GlassCard>
            <GlassCard padding="lg">
              <Typography variant="caption" color="textTertiary">
                AVG PER TRAVELER
              </Typography>
              <Typography variant="h2" weight="bold" color="textPrimary">
                {formatCurrency(
                  deepAnalytics.summary?.averagePerPerson ?? 0,
                  baseCurrency,
                )}
              </Typography>
            </GlassCard>
            <GlassCard padding="lg" className="space-y-1">
              <Typography variant="caption" color="textTertiary">
                SETTLEMENT PROGRESS
              </Typography>
              <div className="flex items-center gap-2">
                <Typography variant="h2" weight="bold" color="textPrimary">
                  {deepAnalytics.settlement?.settlementRate ?? 0}%
                </Typography>
                <Badge
                  variant={
                    (deepAnalytics.settlement?.unsettledCount ?? 0) === 0
                      ? 'success'
                      : 'warning'
                  }
                  size="sm"
                  label={`${deepAnalytics.settlement?.settledCount ?? 0} settled`}
                />
              </div>
            </GlassCard>
          </div>

          {deepAnalytics.highestExpense ? (
            <GlassCard padding="md" className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm">
                <AppIcon name="trending-up" size={16} color="var(--token-semantic-colors-interaction-primary-default)" />
                <span style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
                  Highest single expense:
                </span>
                <strong style={{ color: 'var(--token-semantic-colors-text-primary)' }}>
                  {deepAnalytics.highestExpense.title}
                </strong>
                {deepAnalytics.highestExpense.paidByName ? (
                  <span style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}>
                    (paid by {deepAnalytics.highestExpense.paidByName})
                  </span>
                ) : null}
              </div>
              <Badge
                variant="secondary"
                label={formatCurrency(
                  deepAnalytics.highestExpense.amountBase ?? 0,
                  baseCurrency,
                )}
              />
            </GlassCard>
          ) : null}

          {categories.length === 0 ? (
            <EmptyState
              icon="pie-chart"
              title="No expense analytics yet"
              description="Log trip expenses to visualize category breakdowns and trends."
              actionLabel="Add Expense"
              onAction={() => router.push(`/trips/${tripId}/expenses/add`)}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <GlassCard padding="lg" className="space-y-4">
                <Typography variant="subtitle" weight="bold" color="textPrimary">
                  Category Share
                </Typography>
                <SimpleDonut
                  data={categories.slice(0, 6).map((c, idx) => {
                    const val = c.totalAmount ?? c.total ?? 0;
                    return {
                      label: c._id || c.category || 'other',
                      value: val,
                      percentage: totalSpent > 0 ? (val / totalSpent) * 100 : 0,
                      color: PALETTE[idx % PALETTE.length],
                    };
                  })}
                  totalValue={formatCurrency(totalSpent, baseCurrency)}
                  totalLabel="Total"
                />
              </GlassCard>

              <GlassCard padding="lg" className="space-y-4">
                <Typography variant="subtitle" weight="bold" color="textPrimary">
                  Category Comparison
                </Typography>
                <SimpleBarChart
                  data={categories.slice(0, 6).map((c, idx) => ({
                    label: c._id || c.category || 'other',
                    value: c.totalAmount ?? c.total ?? 0,
                    color: PALETTE[idx % PALETTE.length],
                  }))}
                  height={200}
                />
              </GlassCard>

              {dailyTrend.length > 0 && (
                <GlassCard padding="lg" className="space-y-4 lg:col-span-2">
                  <Typography variant="subtitle" weight="bold" color="textPrimary">
                    Daily Spend Trend
                  </Typography>
                  <SimpleBarChart
                    data={dailyTrend.map((d) => ({
                      label: String(d.label || d.date || d._id || '').slice(0, 10),
                      value: d.totalAmount ?? d.total ?? 0,
                    }))}
                    height={180}
                  />
                </GlassCard>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
