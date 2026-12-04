'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { tripsApi } from '@/api/trips';
import { useTrip } from '@/hooks/useTrips';
import { formatCurrency } from '@/lib/formatters';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import {
  EmptyState,
  ProgressBar,
  RetryErrorState,
  Skeleton,
} from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Typography } from '@/design-system/components/Typography';

interface InsightsResponseShape {
  totalSpent?: number;
  dailyAverage?: number;
  topCategory?: string;
  categories?: Array<{
    category: string;
    amount: number;
    percentage: number;
  }>;
  recommendations?: Array<{ title?: string; description?: string; text?: string }>;
  funFacts?: Array<string | { title?: string; text?: string }>;
}

export function TripInsightsClient({ tripId }: { tripId: string }) {
  const router = useRouter();
  const { data: trip } = useTrip(tripId);
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['trips', tripId, 'insights'],
    queryFn: async () => {
      const res = await tripsApi.getInsights(tripId);
      const raw = res.data as
        | { insights?: InsightsResponseShape }
        | InsightsResponseShape
        | undefined;
      if (raw && 'insights' in raw && raw.insights) {
        return raw.insights;
      }
      return (raw as InsightsResponseShape) || {};
    },
    enabled: Boolean(tripId),
  });

  const baseCurrency = trip?.baseCurrency || 'INR';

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
            Trip Insights
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Smart intelligence &amp; spending highlights for {trip?.title || 'this trip'}
          </Typography>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Skeleton height={96} />
            <Skeleton height={96} />
            <Skeleton height={96} />
          </div>
          <Skeleton height={220} />
        </div>
      ) : isError ? (
        <RetryErrorState
          title="Could not load trip insights"
          message={
            error instanceof Error
              ? error.message
              : 'Check your connection and retry.'
          }
          onRetry={() => void refetch()}
        />
      ) : !data ? (
        <EmptyState
          icon="sparkles"
          title="No insights yet"
          description="Log expenses across your trip days to generate insights."
        />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card variant="outlined" padding="md">
              <Typography variant="caption" color="textTertiary">
                TOTAL SPENT
              </Typography>
              <Typography variant="h2" weight="bold" color="textPrimary">
                {formatCurrency(data.totalSpent ?? trip?.totalSpentBase ?? 0, baseCurrency)}
              </Typography>
            </Card>
            <Card variant="outlined" padding="md">
              <Typography variant="caption" color="textTertiary">
                DAILY AVERAGE
              </Typography>
              <Typography variant="h2" weight="bold" color="primary">
                {formatCurrency(data.dailyAverage ?? 0, baseCurrency)}
              </Typography>
            </Card>
            <Card variant="outlined" padding="md">
              <Typography variant="caption" color="textTertiary">
                TOP CATEGORY
              </Typography>
              <Typography variant="h2" weight="bold" color="textPrimary">
                {data.topCategory || 'Mixed'}
              </Typography>
            </Card>
          </div>

          {Array.isArray(data.categories) && data.categories.length > 0 ? (
            <GlassCard padding="lg" className="space-y-4">
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Category Ranking
              </Typography>
              <div className="space-y-3">
                {data.categories.map((cat, idx) => (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <Typography variant="caption" weight="semibold" color="textPrimary">
                        #{idx + 1} {cat.category}
                      </Typography>
                      <Typography variant="caption" weight="bold" color="textPrimary">
                        {formatCurrency(cat.amount, baseCurrency)} ({Math.round(cat.percentage)}%)
                      </Typography>
                    </div>
                    <ProgressBar progress={cat.percentage / 100} variant="accent" />
                  </div>
                ))}
              </div>
            </GlassCard>
          ) : null}

          {Array.isArray(data.recommendations) && data.recommendations.length > 0 ? (
            <GlassCard padding="lg" className="space-y-3">
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Recommendations
              </Typography>
              <div className="space-y-2.5">
                {data.recommendations.map((rec, i) => (
                  <Card key={i} variant="outlined" padding="sm">
                    <Typography variant="bodySm" weight="semibold" color="textPrimary">
                      {rec.title || 'Budget Tip'}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {rec.description || rec.text || ''}
                    </Typography>
                  </Card>
                ))}
              </div>
            </GlassCard>
          ) : null}

          {Array.isArray(data.funFacts) && data.funFacts.length > 0 ? (
            <GlassCard padding="lg" className="space-y-3">
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Trip Highlights
              </Typography>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.funFacts.map((fact, idx) => (
                  <Card key={idx} variant="outlined" padding="sm">
                    <Typography variant="bodySm" color="textPrimary">
                      {typeof fact === 'string'
                        ? fact
                        : fact.text || fact.title || ''}
                    </Typography>
                  </Card>
                ))}
              </div>
            </GlassCard>
          ) : null}
        </div>
      )}
    </div>
  );
}
