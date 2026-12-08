'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { usePendingInvitations } from '@/hooks/useInvitations';
import { useAdminJoinRequests } from '@/hooks/useJoinRequests';
import { useLatestTrip, useMyTrips } from '@/hooks/useTrips';
import { formatCurrency, formatDateRange } from '@/lib/formatters';
import { getTripCoverImage } from '@/lib/tripImage';
import { HeroHorizonBackdrop } from '@/components/dashboard/DashboardArtwork';
import { BackgroundPattern } from '@/components/background-patterns';
import { AppIcon, type AppIconName } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import {
  EmptyState,
  ProgressBar,
  RetryErrorState,
  Skeleton,
} from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { TripCard } from '@/design-system/components/TripCard';
import { Typography } from '@/design-system/components/Typography';

type TripStatusFilter = 'all' | 'active' | 'planning' | 'completed' | 'archived';

const FILTERS: Array<{
  key: TripStatusFilter;
  label: string;
}> = [
  { key: 'all', label: 'All Trips' },
  { key: 'active', label: 'Active' },
  { key: 'planning', label: 'Planning' },
  { key: 'completed', label: 'Completed' },
  { key: 'archived', label: 'Archived' },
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

const TRAVEL_VIBES: Array<{
  id: string;
  label: string;
  query: string;
  icon: AppIconName;
}> = [
  { id: 'beach', label: 'Beach & Sunsets', query: 'Goa', icon: 'sun' },
  { id: 'mountain', label: 'Alpine Treks', query: 'Manali', icon: 'compass' },
  { id: 'cafe', label: 'Cozy Cafes', query: 'Cafe', icon: 'utensils' },
  { id: 'adventure', label: 'Wild Waves', query: 'Adventure', icon: 'zap' },
  { id: 'nightlife', label: 'Rooftop Beats', query: 'Nightlife', icon: 'sparkles' },
  { id: 'backpacking', label: 'Backpacking', query: 'Backpacking', icon: 'map-pin' },
];

export function TripsTabClient() {
  const router = useRouter();
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState<TripStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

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

  const spotlightBudget = latestTrip?.totalBudget || latestTrip?.budget || 0;
  const spotlightSpent = latestTrip?.totalSpentBase || latestTrip?.spentBase || 0;
  const spotlightPercent =
    spotlightBudget > 0
      ? Math.min(100, Math.round((spotlightSpent / spotlightBudget) * 100))
      : 0;
  const spotlightDateRange = latestTrip
    ? formatDateRange(latestTrip.startDate, latestTrip.endDate)
    : '';
  const spotlightCover = latestTrip ? getTripCoverImage(latestTrip) : '';
  const spotlightMemberCount =
    latestTrip?.members?.length || 1;

  return (
    <div className="space-y-5">
      {/* Atmospheric Hero Header */}
      <section
        className="relative isolate overflow-hidden border px-4 py-4 sm:px-6 sm:py-5"
        style={{
          borderRadius: 'var(--token-semantic-radii-card)',
          backgroundColor:
            'color-mix(in oklab, var(--token-semantic-colors-surface-raised) 88%, transparent)',
          borderColor: 'var(--token-semantic-colors-border-subtle)',
          boxShadow: 'var(--token-semantic-shadows-card)',
        }}
      >
        <HeroHorizonBackdrop />
        <BackgroundPattern
          variant="hero"
          density="subtle"
          className="absolute inset-0 z-0"
        />

        <div className="relative z-10 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-xl space-y-1">
            <Typography variant="caption" color="textSecondary" weight="semibold">
              Welcome back, {firstName}{' '}
              <span aria-hidden="true" className="inline-block">
                👋
              </span>
            </Typography>
            <h1
              className="font-extrabold tracking-tight"
              style={{
                fontFamily: 'var(--token-semantic-typography-display-family)',
                fontSize: 'clamp(1.65rem, 1.3rem + 1.4vw, 2.35rem)',
                lineHeight: 'var(--token-primitive-line-height-tight)',
                color: 'var(--token-semantic-colors-text-primary)',
              }}
            >
              Your{' '}
              <span
                style={{
                  color: 'var(--token-semantic-colors-interaction-primary-default)',
                }}
              >
                Journeys
              </span>
            </h1>
            <Typography variant="caption" color="textSecondary" weight="medium">
              Explore, plan and manage your trips &amp; expenses
            </Typography>
            <div
              aria-hidden="true"
              className="mt-1.5 h-0.5 w-28 rounded-full"
              style={{
                background:
                  'linear-gradient(90deg, var(--token-semantic-colors-interaction-primary-default) 0%, transparent 100%)',
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {pendingActionTotal > 0 ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  router.push(
                    pendingInvitations.length > 0 ? '/invitations' : '/requests',
                  )
                }
                leftIcon={<AppIcon name="mail" size={15} />}
                style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
              >
                Pending ({pendingActionTotal})
              </Button>
            ) : null}
            <Button
              variant="glass"
              size="sm"
              onClick={() => router.push('/trips/join')}
              leftIcon={<AppIcon name="user-plus" size={15} />}
              style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
            >
              Join Code
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => router.push('/trips/create')}
              leftIcon={<AppIcon name="plus" size={15} />}
              style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
            >
              Create Trip
            </Button>
          </div>
        </div>
      </section>

      {/* Compact 5-Item Quick Actions Strip */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
        {QUICK_ACTIONS.map((action) => (
          <GlassCard
            key={action.label}
            variant="medium"
            padding="xs"
            interactive
            onPress={() => router.push(action.route)}
            className="flex flex-col items-center justify-center gap-1.5 text-center sm:flex-row sm:justify-start sm:gap-2.5 sm:text-left sm:p-3"
          >
            <div
              aria-hidden="true"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border sm:h-9 sm:w-9"
              style={{
                backgroundColor:
                  'color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 16%, transparent)',
                borderColor:
                  'color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 28%, transparent)',
                color: 'var(--token-semantic-colors-interaction-primary-default)',
              }}
            >
              <AppIcon name={action.icon} size={16} />
            </div>
            <div className="min-w-0 w-full sm:flex-1">
              <Typography
                variant="caption"
                weight="bold"
                color="textPrimary"
                truncate
              >
                {action.label}
              </Typography>
              <Typography
                variant="caption"
                color="textTertiary"
                truncate
                className="hidden sm:block"
              >
                {action.sub}
              </Typography>
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Compact 4-Column Trip Summary Metrics */}
      {stats ? (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {[
            {
              icon: 'briefcase' as AppIconName,
              label: 'Active Trips',
              value: String(stats.activeTripsCount ?? 0),
            },
            {
              icon: 'wallet' as AppIconName,
              label: 'Total Spend',
              value: formatCurrency(stats.totalSpentBase ?? 0, 'INR'),
            },
            {
              icon: 'globe' as AppIconName,
              label: 'Countries',
              value: String(stats.totalCountries ?? 0),
            },
            {
              icon: 'users' as AppIconName,
              label: 'Travelers',
              value: String(stats.totalTravelers ?? 0),
            },
          ].map((metric) => (
            <GlassCard
              key={metric.label}
              variant="subtle"
              padding="sm"
              className="flex items-center gap-2.5"
            >
              <div
                aria-hidden="true"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor:
                    'var(--token-semantic-colors-interaction-primary-soft)',
                  borderColor: 'var(--token-semantic-colors-border-subtle)',
                  color:
                    'var(--token-semantic-colors-interaction-primary-default)',
                }}
              >
                <AppIcon name={metric.icon} size={15} />
              </div>
              <div className="min-w-0 flex-1">
                <Typography variant="caption" color="textTertiary" truncate>
                  {metric.label}
                </Typography>
                <Typography
                  variant="subtitle"
                  weight="bold"
                  color="textPrimary"
                  truncate
                >
                  {metric.value}
                </Typography>
              </div>
            </GlassCard>
          ))}
        </div>
      ) : null}

      {/* Featured Continue Journey Spotlight */}
      {latestTrip && statusFilter === 'all' && !searchQuery.trim() ? (
        <GlassCard
          variant="prominent"
          padding="none"
          interactive
          onPress={() => router.push(`/trips/${latestTrip._id || latestTrip.id}`)}
          className="relative overflow-hidden"
          style={{
            borderColor:
              'color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 26%, var(--token-semantic-colors-border-default))',
          }}
        >
          {/* Destination photography blended smoothly from the right */}
          {spotlightCover ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-full sm:w-[68%] overflow-hidden"
              style={{
                maskImage:
                  'linear-gradient(to left, black 28%, rgba(0,0,0,0.45) 62%, transparent 98%)',
                WebkitMaskImage:
                  'linear-gradient(to left, black 28%, rgba(0,0,0,0.45) 62%, transparent 98%)',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={spotlightCover}
                alt=""
                className="h-full w-full object-cover opacity-55 sm:opacity-75"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to right, var(--token-semantic-colors-surface-raised) 0%, color-mix(in oklab, var(--token-semantic-colors-surface-raised) 45%, transparent) 60%, transparent 100%)',
                }}
              />
            </div>
          ) : null}

          <div className="relative z-10 flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-end sm:p-5">
            <div className="min-w-0 flex-1 max-w-lg space-y-2.5">
              <Badge variant="verified" size="sm">
                <AppIcon name="star" size={11} />
                <span>Continue your journey</span>
              </Badge>

              <div className="space-y-1">
                <Typography
                  variant="h2"
                  weight="bold"
                  color="textPrimary"
                  truncate
                >
                  {latestTrip.title}
                </Typography>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {spotlightDateRange ? (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-medium"
                      style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                    >
                      <AppIcon name="calendar" size={13} />
                      <span>{spotlightDateRange}</span>
                    </span>
                  ) : null}
                  <span
                    className="inline-flex items-center gap-1 text-xs font-medium"
                    style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                  >
                    <AppIcon name="users" size={13} />
                    <span>
                      {spotlightMemberCount} member
                      {spotlightMemberCount === 1 ? '' : 's'}
                    </span>
                  </span>
                </div>
              </div>

              <div className="max-w-sm space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <Typography variant="caption" color="textSecondary" weight="medium">
                    Budget Spent
                  </Typography>
                  <Typography variant="caption" weight="bold" color="textPrimary">
                    {spotlightPercent}%
                  </Typography>
                </div>
                <ProgressBar progress={spotlightPercent / 100} variant="accent" />
              </div>
            </div>

            <Button
              variant="primary"
              size="sm"
              rightIcon={<AppIcon name="arrow-right" size={14} />}
              className="self-start sm:self-end shrink-0"
              style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
            >
              Open Trip
            </Button>
          </div>
        </GlassCard>
      ) : null}

      {/* Search, Status Filters & Explore Vibes */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-12">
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
              size="sm"
              compact
              ariaLabel="Filter trips by status"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-hidden">
          <Typography
            variant="caption"
            color="textTertiary"
            weight="semibold"
            className="shrink-0"
          >
            Explore vibes:
          </Typography>
          <div className="chip-scroll-strip flex-1 py-0.5">
            {TRAVEL_VIBES.map((vibe) => (
              <button
                key={vibe.id}
                type="button"
                onClick={() =>
                  router.push(`/discover?q=${encodeURIComponent(vibe.query)}`)
                }
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer hover:opacity-90"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-default)',
                  backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                  color: 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                <AppIcon
                  name={vibe.icon}
                  size={13}
                  color="var(--token-semantic-colors-interaction-primary-default)"
                />
                <span>{vibe.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Trips Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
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
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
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
