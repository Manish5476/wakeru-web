'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCommunityBlueprints } from '@/hooks/useCommunity';
import { useDebounce } from '@/hooks/useDebounce';
import { formatCurrency } from '@/lib/formatters';
import type { CommunityFeedFilters } from '@/types/community.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type FeedFilterKey = 'all' | 'weekend' | 'mid_trip' | 'budget' | 'verified_stays';

const FEED_FILTERS: Array<{ key: FeedFilterKey; label: string }> = [
  { key: 'all', label: 'All Plans' },
  { key: 'weekend', label: 'Weekend 2-3D' },
  { key: 'mid_trip', label: '4-5 Days' },
  { key: 'budget', label: 'Budget' },
  { key: 'verified_stays', label: 'Verified Stays' },
];

export function CommunityPlansClient() {
  const router = useRouter();
  const [searchText, setSearchText] = useState('');
  const [activeFilter, setActiveFilter] = useState<FeedFilterKey>('all');
  const debouncedSearch = useDebounce(searchText, 300);

  const queryFilters = useMemo<CommunityFeedFilters>(() => {
    const f: CommunityFeedFilters = { sort: 'popular', limit: 24 };
    if (debouncedSearch.trim()) f.q = debouncedSearch.trim();
    if (activeFilter === 'weekend') {
      f.minDays = 2;
      f.maxDays = 3;
    } else if (activeFilter === 'mid_trip') {
      f.minDays = 4;
      f.maxDays = 5;
    } else if (activeFilter === 'budget') {
      f.budgetTier = 'BUDGET';
    } else if (activeFilter === 'verified_stays') {
      f.hasWakeruVendors = true;
    }
    return f;
  }, [debouncedSearch, activeFilter]);

  const { data, isLoading, isError, refetch } = useCommunityBlueprints(queryFilters);
  const blueprints = data?.blueprints || [];

  const hasCached = Boolean(data);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Community Trip Blueprints
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Clone peer-tested itineraries with stop-by-stop schedules and realistic budget benchmarks.
          </Typography>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => router.push('/trips/create')}
          leftIcon={<AppIcon name="plus" size={16} />}
        >
          Plan Custom Trip
        </Button>
      </div>

      <div className="space-y-3">
        <Input
          placeholder="Search destinations, themes, or creators..."
          value={searchText}
          onChangeText={setSearchText}
        />
        <ScrollableTabs<FeedFilterKey>
          tabs={FEED_FILTERS}
          activeKey={activeFilter}
          onChange={setActiveFilter}
        />
      </div>

      {isLoading && !hasCached ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton height={220} />
          <Skeleton height={220} />
          <Skeleton height={220} />
        </div>
      ) : isError && !data ? (
        <RetryErrorState
          title="Unable to Load Community Feed"
          message="Could not load community trip blueprints right now."
          onRetry={() => void refetch()}
        />
      ) : blueprints.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="map"
            title="No Blueprints Found"
            description="No public itineraries match your current search or filter."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {blueprints.map((bp) => {
            const totalMajor =
              ((bp as { estimatedTotalMinor?: number }).estimatedTotalMinor ?? 0) / 100;
            return (
              <Card key={bp.slug} variant="outlined" padding="md" className="flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="info" size="sm">
                      {bp.durationDays}D
                    </Badge>
                    <Badge variant="default" size="sm">
                      {bp.budgetTier}
                    </Badge>
                    <Badge variant="default" size="sm">
                      {bp.recommendedGroupSize} travelers
                    </Badge>
                  </div>

                  <Typography variant="h3" weight="bold" color="textPrimary">
                    {bp.title}
                  </Typography>

                  <Typography variant="caption" color="textSecondary">
                    {bp.destinationCity}, {bp.destinationCountry} · by{' '}
                    {bp.creatorSnapshot?.displayName || 'Traveler'}
                  </Typography>

                  <Typography variant="body" color="textSecondary" className="line-clamp-2">
                    {bp.summary}
                  </Typography>
                </div>

                <div
                  className="flex items-center justify-between border-t pt-3"
                  style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                >
                  <Typography variant="body" weight="bold" color="textPrimary" className="tabular-nums">
                    {totalMajor > 0 ? formatCurrency(totalMajor, bp.currency || 'INR') : 'Custom'}
                  </Typography>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => router.push(`/community/${bp.slug}`)}
                  >
                    Inspect Plan
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
