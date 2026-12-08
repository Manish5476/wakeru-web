'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useCommunityBlueprints,
  useDeleteBlueprint,
  useMyCommunityBlueprints,
  useUpdateBlueprintVisibility,
} from '@/hooks/useCommunity';
import { useDebounce } from '@/hooks/useDebounce';
import { formatCurrency } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { CommunityBlueprint, CommunityFeedFilters } from '@/types/community.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { ScrollableTabs, SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type FeedFilterKey = 'all' | 'weekend' | 'mid_trip' | 'budget' | 'verified_stays';

const FEED_FILTERS: Array<{ key: FeedFilterKey; label: string }> = [
  { key: 'all', label: 'All Plans' },
  { key: 'weekend', label: 'Weekend 2-3D' },
  { key: 'mid_trip', label: '4-5 Days' },
  { key: 'budget', label: 'Budget' },
  { key: 'verified_stays', label: 'Verified Stays' },
];

function MyBlueprintCard({
  bp,
  onInspect,
}: {
  bp: CommunityBlueprint;
  onInspect: () => void;
}) {
  const toggleVisibility = useUpdateBlueprintVisibility(bp.slug);
  const deleteBlueprint = useDeleteBlueprint(bp.slug);
  const nextVisibility =
    bp.visibility === 'PUBLIC_COMMUNITY' ? 'PRIVATE_LINK' : 'PUBLIC_COMMUNITY';

  const handleToggleVisibility = () => {
    toggleVisibility.mutate(nextVisibility, {
      onSuccess: () => {
        showToast.success(
          'Visibility Updated',
          nextVisibility === 'PUBLIC_COMMUNITY'
            ? 'Blueprint is now visible in Community Feed.'
            : 'Blueprint switched to Private Link only.',
        );
      },
      onError: (err) => {
        showToast.fromError(err, 'Visibility Update Failed');
      },
    });
  };

  const handleDelete = () => {
    showConfirmDialog({
      title: 'Delete Blueprint?',
      message: `Remove "${bp.title}" from Community Blueprints? Your original trip will remain intact.`,
      confirmLabel: 'Delete Blueprint',
      destructive: true,
      onConfirm: () => {
        deleteBlueprint.mutate(undefined, {
          onSuccess: () => {
            showToast.success('Deleted', 'Community blueprint removed.');
          },
          onError: (err) => {
            showToast.fromError(err, 'Delete Failed');
          },
        });
      },
    });
  };

  return (
    <Card variant="outlined" padding="md" className="flex flex-col justify-between gap-4">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="info" size="sm">
              {bp.durationDays}D
            </Badge>
            <Badge
              variant={bp.visibility === 'PUBLIC_COMMUNITY' ? 'success' : 'neutral'}
              size="sm"
            >
              {bp.visibility === 'PUBLIC_COMMUNITY' ? 'Public' : 'Private Link'}
            </Badge>
          </div>
          <Badge variant="default" size="sm">
            {bp.cloneCount} clones
          </Badge>
        </div>

        <Typography variant="h3" weight="bold" color="textPrimary">
          {bp.title}
        </Typography>

        <Typography variant="caption" color="textSecondary">
          {bp.destinationCity}, {bp.destinationCountry}
        </Typography>

        <Typography variant="body" color="textSecondary" className="line-clamp-2">
          {bp.summary}
        </Typography>
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
        style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            loading={toggleVisibility.isPending}
            onClick={handleToggleVisibility}
          >
            {bp.visibility === 'PUBLIC_COMMUNITY' ? 'Make Private' : 'Publish Publicly'}
          </Button>
          <Button
            variant="danger"
            size="sm"
            loading={deleteBlueprint.isPending}
            onClick={handleDelete}
            leftIcon={<AppIcon name="trash-2" size={14} />}
          >
            Delete
          </Button>
        </div>
        <Button variant="primary" size="sm" onClick={onInspect}>
          Inspect
        </Button>
      </div>
    </Card>
  );
}

export function CommunityPlansClient() {
  const router = useRouter();
  const [scope, setScope] = useState<'explore' | 'mine'>('explore');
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
  const myQuery = useMyCommunityBlueprints();
  const blueprints = data?.blueprints || [];
  const myBlueprints = myQuery.data || [];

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

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedTabs<'explore' | 'mine'>
            tabs={[
              { key: 'explore', label: 'Explore' },
              { key: 'mine', label: `My Blueprints (${myBlueprints.length})` },
            ]}
            activeKey={scope}
            onChange={setScope}
            size="sm"
            compact
          />
          <Button
            variant="primary"
            size="sm"
            onClick={() => router.push('/trips/create')}
            leftIcon={<AppIcon name="plus" size={16} />}
          >
            Plan Custom Trip
          </Button>
        </div>
      </div>

      {scope === 'mine' ? (
        myQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton height={220} />
            <Skeleton height={220} />
          </div>
        ) : myQuery.isError ? (
          <RetryErrorState
            title="Unable to Load Your Blueprints"
            message="Could not fetch blueprints published from your trips."
            onRetry={() => void myQuery.refetch()}
          />
        ) : myBlueprints.length === 0 ? (
          <Card variant="outlined" padding="lg">
            <EmptyState
              icon="map"
              title="No Published Blueprints Yet"
              description="Open any of your trips and publish it from Trip Settings to share with travelers or keep as a private template."
              actionLabel="Go to My Trips"
              onAction={() => router.push('/trips')}
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {myBlueprints.map((bp) => (
              <MyBlueprintCard
                key={bp.slug}
                bp={bp}
                onInspect={() => router.push(`/community/${bp.slug}`)}
              />
            ))}
          </div>
        )
      ) : (
        <>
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
        </>
      )}
    </div>
  );
}
