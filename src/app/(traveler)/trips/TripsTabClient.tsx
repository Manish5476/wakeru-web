'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { useUnreadCount } from '@/hooks/useNotifications';
import { usePendingInvitations } from '@/hooks/useInvitations';
import { useAdminJoinRequests } from '@/hooks/useJoinRequests';
import { useLatestTrip, useMyTrips } from '@/hooks/useTrips';
import { formatCurrency } from '@/lib/formatters';
import { AppIcon, type AppIconName } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import {
  EmptyState,
  RetryErrorState,
  Skeleton,
} from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { ModeSwitch } from '@/design-system/components/ModeSwitch';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { TripCard } from '@/design-system/components/TripCard';
import { Typography } from '@/design-system/components/Typography';

type TripStatusFilter = 'all' | 'active' | 'planning' | 'completed' | 'archived';

const FILTERS: Array<{
  key: TripStatusFilter;
  label: string;
  icon: AppIconName;
}> = [
  { key: 'all', label: 'All Trips', icon: 'globe' },
  { key: 'active', label: 'Active', icon: 'zap' },
  { key: 'planning', label: 'Planning', icon: 'calendar' },
  { key: 'completed', label: 'Completed', icon: 'check-circle' },
  { key: 'archived', label: 'Archived', icon: 'layers' },
];

const QUICK_ACTIONS: Array<{
  icon: AppIconName;
  label: string;
  sub: string;
  route: string;
}> = [
  { icon: 'camera', label: 'Split Bill', sub: 'Receipt OCR', route: '/receipts/upload' },
  { icon: 'plus', label: 'New Trip', sub: 'Plan adventure', route: '/trips/create' },
  { icon: 'map', label: 'Blueprints', sub: 'Clone plans', route: '/community' },
  { icon: 'ticket', label: 'Passes', sub: 'Bookings', route: '/bookings' },
  { icon: 'credit-card', label: 'Settle Up', sub: 'Clear balances', route: '/settlements' },
];

const TRAVEL_VIBES = [
  { id: 'beach', label: 'Beach & Sunsets', query: 'Goa' },
  { id: 'mountain', label: 'Alpine Treks', query: 'Manali' },
  { id: 'cafe', label: 'Cozy Cafes', query: 'Cafe' },
  { id: 'adventure', label: 'Wild Waves', query: 'Adventure' },
  { id: 'nightlife', label: 'Rooftop Beats', query: 'Nightlife' },
  { id: 'backpacking', label: 'Backpacking', query: 'Backpacking' },
];

export function TripsTabClient() {
  const router = useRouter();
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState<TripStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: unreadCount = 0 } = useUnreadCount();
  const { data: pendingInvitations = [] } = usePendingInvitations();
  const { data: pendingRequests = [] } = useAdminJoinRequests();
  const { data: latestTrip } = useLatestTrip();

  const queryFilters = useMemo(() => {
    const trimmed = searchQuery.trim();
    return {
      ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
      includeArchived: statusFilter === 'archived',
      ...(trimmed ? { searchName: trimmed } : {}),
    };
  }, [statusFilter, searchQuery]);

  const {
    data,
    isLoading,
    isError,
    error,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    refetch,
  } = useMyTrips(queryFilters);

  const trips = useMemo(
    () => data?.pages.flatMap((p) => p.trips || []) ?? [],
    [data],
  );
  const stats = data?.pages[0]?.stats;
  const firstName =
    user?.displayName?.split(' ')[0] ||
    user?.name?.split(' ')[0] ||
    'Traveler';

  const pendingActionTotal = pendingInvitations.length + pendingRequests.length;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Typography variant="caption" color="textTertiary" weight="semibold">
            Welcome back, {firstName}
          </Typography>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Trips &amp; Journeys
          </Typography>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ModeSwitch compact />
          {pendingActionTotal > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                router.push(
                  pendingInvitations.length > 0 ? '/invitations' : '/requests',
                )
              }
              leftIcon={<AppIcon name="mail" size={16} />}
            >
              Pending ({pendingActionTotal})
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/notifications')}
            leftIcon={<AppIcon name="bell" size={16} />}
          >
            Alerts {unreadCount > 0 ? `(${unreadCount})` : ''}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/trips/join')}
            leftIcon={<AppIcon name="user-plus" size={16} />}
          >
            Join Code
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => router.push('/trips/create')}
            leftIcon={<AppIcon name="plus" size={16} />}
          >
            Create Trip
          </Button>
        </div>
      </div>

      {/* Quick Actions Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {QUICK_ACTIONS.map((action) => (
          <Card
            key={action.label}
            variant="outlined"
            padding="md"
            interactive
            onPress={() => router.push(action.route)}
            className="flex items-center gap-3"
          >
            <div
              className="inline-flex items-center justify-center rounded-xl p-2 shrink-0"
              style={{
                backgroundColor: 'var(--token-semantic-colors-interaction-primary-default)',
                color: 'var(--token-semantic-colors-interaction-on-primary)',
              }}
            >
              <AppIcon name={action.icon} size={16} />
            </div>
            <div className="min-w-0">
              <Typography variant="bodySm" weight="bold" color="textPrimary" truncate>
                {action.label}
              </Typography>
              <Typography variant="caption" color="textTertiary" truncate>
                {action.sub}
              </Typography>
            </div>
          </Card>
        ))}
      </div>

      {/* Bento Trip Summary Metrics */}
      {stats ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card variant="outlined" padding="md">
            <Typography variant="caption" color="textTertiary">
              ACTIVE TRIPS
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {stats.activeTripsCount ?? 0}
            </Typography>
          </Card>
          <Card variant="outlined" padding="md">
            <Typography variant="caption" color="textTertiary">
              TOTAL SPEND
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {formatCurrency(stats.totalSpentBase ?? 0, 'INR')}
            </Typography>
          </Card>
          <Card variant="outlined" padding="md">
            <Typography variant="caption" color="textTertiary">
              COUNTRIES
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {stats.totalCountries ?? 0}
            </Typography>
          </Card>
          <Card variant="outlined" padding="md">
            <Typography variant="caption" color="textTertiary">
              TRAVELERS
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {stats.totalTravelers ?? 0}
            </Typography>
          </Card>
        </div>
      ) : null}

      {/* Latest / Featured Trip Spotlight */}
      {latestTrip && statusFilter === 'all' && !searchQuery.trim() ? (
        <Card
          variant="outlined"
          padding="lg"
          interactive
          onPress={() => router.push(`/trips/${latestTrip._id || latestTrip.id}`)}
          className="flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <Badge variant="verified" label="CURRENT SPOTLIGHT" />
            <Typography variant="h3" weight="bold" color="textPrimary">
              {latestTrip.title}
            </Typography>
            <Typography variant="bodySm" color="textSecondary">
              {latestTrip.destination || 'Tap to view itinerary, shared expenses & map'}
            </Typography>
          </div>
          <Button
            variant="primary"
            size="sm"
            rightIcon={<AppIcon name="arrow-right" size={14} />}
          >
            Open Trip
          </Button>
        </Card>
      ) : null}

      {/* Search & Status Tabs */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5">
            <Input
              placeholder="Search trips by name or destination..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              leftIcon={<AppIcon name="search" size={16} />}
            />
          </div>
          <div className="md:col-span-7">
            <ScrollableTabs
              tabs={FILTERS}
              activeKey={statusFilter}
              onChange={setStatusFilter}
              variant="pill"
              size="sm"
              ariaLabel="Filter trips by status"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Typography variant="caption" color="textTertiary" weight="semibold">
            Explore vibes:
          </Typography>
          {TRAVEL_VIBES.map((vibe) => (
            <Button
              key={vibe.id}
              variant="outline"
              size="sm"
              onClick={() =>
                router.push(`/discover?q=${encodeURIComponent(vibe.query)}`)
              }
            >
              {vibe.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Trips Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton height={220} />
          <Skeleton height={220} />
          <Skeleton height={220} />
        </div>
      ) : isError ? (
        <RetryErrorState
          title="Unable to load trips"
          message={
            error instanceof Error
              ? error.message
              : 'Check your connection and try again.'
          }
          onRetry={() => void refetch()}
        />
      ) : trips.length === 0 ? (
        <EmptyState
          icon="plane"
          title={
            searchQuery.trim()
              ? 'No matching trips'
              : `No ${statusFilter === 'all' ? '' : `${statusFilter} `}trips yet`
          }
          description="Create your first group trip or join an existing adventure using an invite code."
          actionLabel="Create Trip"
          onAction={() => router.push('/trips/create')}
          secondaryActionLabel="Join Trip"
          onSecondaryAction={() => router.push('/trips/join')}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {trips.map((trip) => (
              <TripCard key={trip._id || trip.id} trip={trip} />
            ))}
          </div>

          {hasNextPage ? (
            <div className="flex justify-center">
              <Button
                variant="outline"
                size="md"
                loading={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
              >
                Load More Trips
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
