'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { SimpleBarChart, SimpleDonut } from '@/components/charts/Charts';
import { useTripAnalytics } from '@/hooks/useExpenses';
import { useTrip } from '@/hooks/useTrips';
import { formatCurrency } from '@/lib/formatters';
import { AppIcon } from '@/design-system/components/AppIcon';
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

export function TripAnalyticsClient({ tripId }: { tripId: string }) {
  const router = useRouter();
  const { data: trip } = useTrip(tripId);
  const { data, isLoading, isError, error, refetch } = useTripAnalytics(tripId);

  const baseCurrency = trip?.baseCurrency || 'INR';
  const payload = (data ?? {}) as {
    overall?: { totalSpent?: number; expenseCount?: number };
    byCategory?: Array<{ _id?: string; category?: string; totalAmount?: number; total?: number }>;
    dailyTrend?: Array<{ _id?: string; date?: string; label?: string; totalAmount?: number; total?: number }>;
  };

  const categories = payload.byCategory ?? [];
  const dailyTrend = payload.dailyTrend ?? [];
  const totalSpent = payload.overall?.totalSpent ?? 0;

  return (
    <div className="space-y-6">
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

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton height={120} />
          <Skeleton height={240} />
        </div>
      ) : isError ? (
        <RetryErrorState
          title="Failed to load analytics"
          message={
            error instanceof Error
              ? error.message
              : 'Check your connection and retry.'
          }
          onRetry={() => void refetch()}
        />
      ) : (
        <div className="space-y-5">
          <GlassCard padding="lg">
            <Typography variant="caption" color="textTertiary">
              TOTAL TRIP EXPENSES
            </Typography>
            <Typography variant="display" weight="bold" color="primary">
              {formatCurrency(totalSpent, baseCurrency)}
            </Typography>
          </GlassCard>

          {categories.length === 0 ? (
            <EmptyState
              icon="pie-chart"
              title="No expense analytics yet"
              description="Log trip expenses to visualize category breakdowns and trends."
              actionLabel="Add Expense"
              onAction={() => router.push(`/trips/${tripId}/expenses/add`)}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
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
