'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { formatCurrency, formatDateRange } from '@/lib/formatters';
import { SimpleBarChart } from '@/components/charts/Charts';
import {
  ExploreSkylineArtwork,
  HeroHorizonBackdrop,
} from '@/components/dashboard/DashboardArtwork';
import { JoinedTripBanner } from '@/components/dashboard/JoinedTripBanner';
import { MoneyOverviewWidget } from '@/components/dashboard/MoneyOverviewWidget';
import { NewUserDashboard } from '@/components/dashboard/NewUserDashboard';
import { BalanceBreakdownModal } from '@/components/finance/BalanceBreakdownModal';
import { useAuth } from '@/features/auth/AuthContext';
import { queryKeys } from '@/hooks/queryKeys';
import { useDashboard } from '@/hooks/useDashboard';
import { useUserJourneyState } from '@/hooks/useUserJourneyState';
import { getTripCoverImage } from '@/lib/tripImage';
import { AppIcon, type AppIconName } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { ExecutiveBalanceCard } from '@/design-system/components/ExecutiveBalanceCard';
import {
  EmptyState,
  ProgressBar,
  Skeleton,
} from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { ModeSwitch } from '@/design-system/components/ModeSwitch';
import { Avatar, AvatarGroup } from '@/design-system/components/Primitives';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { TransactionTimeline } from '@/design-system/components/TransactionTimeline';
import { Typography } from '@/design-system/components/Typography';

type DashboardTab = 'spending' | 'activity' | 'travel';

const CATEGORY_CONFIG: Record<string, { icon: AppIconName; label: string }> = {
  food: { icon: 'utensils', label: 'Food & Dining' },
  stay: { icon: 'hotel', label: 'Accommodation' },
  transport: { icon: 'car', label: 'Transport' },
  activity: { icon: 'zap', label: 'Activities' },
  shopping: { icon: 'shopping-bag', label: 'Shopping' },
  health: { icon: 'heart-pulse', label: 'Health' },
  bills: { icon: 'file-text', label: 'Bills' },
  other: { icon: 'tag', label: 'Other' },
};

const QUICK_ACTION_CONFIG: Array<{
  id: string;
  icon: AppIconName;
  label: string;
  sub: string;
  route: string;
}> = [
  {
    id: 'expense',
    icon: 'plus-circle',
    label: 'Add Expense',
    sub: 'Log your expense',
    route: '/expenses/create',
  },
  {
    id: 'trip',
    icon: 'map-pin',
    label: 'New Trip',
    sub: 'Plan your next trip',
    route: '/trips/create',
  },
  {
    id: 'settle',
    icon: 'users',
    label: 'Settle Up',
    sub: 'Split & settle bills',
    route: '/settlements',
  },
  {
    id: 'analytics',
    icon: 'bar-chart-2',
    label: 'Analytics',
    sub: 'View insights',
    route: '/analytics',
  },
];

const emptySubscribe = () => () => {};

function getGreeting(): { text: string } {
  const hour = new Date().getHours();
  if (hour < 6) return { text: 'Good Night' };
  if (hour < 12) return { text: 'Good Morning' };
  if (hour < 17) return { text: 'Good Afternoon' };
  if (hour < 21) return { text: 'Good Evening' };
  return { text: 'Good Night' };
}

export function DashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [refreshing, setRefreshing] = useState(false);
  const [showBreakdownModal, setShowBreakdownModal] = useState(false);
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('spending');

  const firstName =
    user?.displayName?.split(' ')[0] ||
    user?.name?.split(' ')[0] ||
    'Traveler';

  const journey = useUserJourneyState();
  const greeting = isHydrated ? getGreeting() : { text: 'Welcome back' };
  const { data, isPending, isLoading, refetch } = useDashboard();

  const balances = data?.balances;
  const monthlyTrend = data?.monthlyTrend ?? [];
  const categories = data?.categories ?? [];
  const activeTrips = data?.activeTrips ?? [];
  const recentlyCompleted = data?.recentlyCompleted ?? [];
  const recentExpenses = data?.recentExpenses ?? [];
  const pendingActions = data?.pendingActions ?? [];
  const quickStats = data?.quickStats;

  const totalOwed = balances?.totalOwed ?? 0;
  const totalLent = balances?.totalLent ?? 0;
  const netBalance = balances?.netBalance ?? data?.stats?.netBalance ?? 0;
  const baseCurrency = balances?.baseCurrency ?? 'INR';

  const activityItems = recentExpenses.slice(0, 6).map((expense, index) => {
    const isYouPaid = expense.direction === 'you_paid';
    const category = CATEGORY_CONFIG[expense.category] || CATEGORY_CONFIG.other;
    const hasBaseAmount = expense.amountBase !== undefined;

    return {
      id: expense._id || expense.id || `${expense.title}-${expense.date}-${index}`,
      source: expense,
      title: expense.title || 'Expense',
      date: expense.date,
      amount:
        expense.amountBase ??
        expense.amountLocal ??
        expense.amount ??
        0,
      currency: hasBaseAmount
        ? expense.baseCurrency || baseCurrency
        : expense.localCurrency || expense.currency || baseCurrency,
      category: expense.category,
      categoryLabel: category.label,
      detail: `${expense.tripTitle || 'Trip'} · ${
        isYouPaid ? 'You paid' : `${expense.paidByName || 'Other'} paid`
      }`,
      direction: isYouPaid ? ('credit' as const) : ('debit' as const),
    };
  });

  const mostExpensiveTripId =
    quickStats?.mostExpensiveTrip?.tripId ||
    quickStats?.mostExpensiveTrip?._id;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetch(),
        queryClient.invalidateQueries({ queryKey: queryKeys.trips.all }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['finance', 'overview'] }),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const hasCachedSummary = Boolean(data && (data.quickStats || data.balances));
  if ((!isHydrated || isPending || isLoading) && !refreshing && !hasCachedSummary) {
    return (
      <div className="space-y-5">
        <Skeleton height={138} />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Skeleton height={220} className="lg:col-span-7" />
          <div className="grid grid-cols-2 gap-2.5 lg:col-span-5">
            <Skeleton height={86} />
            <Skeleton height={86} />
            <Skeleton height={86} />
            <Skeleton height={86} />
          </div>
        </div>
        <Skeleton height={140} />
        <Skeleton height={100} />
      </div>
    );
  }

  const tripsToDisplay = activeTrips.length > 0 ? activeTrips : recentlyCompleted;
  const featuredTrip = tripsToDisplay[0];
  const secondaryTrips = tripsToDisplay.slice(1, 7);

  return (
    <div className="space-y-5">
      {/* Atmospheric Hero Greeting & Controls */}
      <section
        className="relative overflow-hidden border px-4 py-4 sm:px-6 sm:py-5"
        style={{
          borderRadius: 'var(--token-semantic-radii-card)',
          backgroundColor:
            'color-mix(in oklab, var(--token-semantic-colors-surface-raised) 86%, transparent)',
          borderColor: 'var(--token-semantic-colors-border-subtle)',
          boxShadow: 'var(--token-semantic-shadows-card)',
        }}
      >
        <HeroHorizonBackdrop />

        <div className="relative z-10 space-y-4">
          <div className="max-w-xl space-y-1">
            <Typography
              variant="bodySm"
              color="textSecondary"
              weight="medium"
            >
              {greeting.text},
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
              {firstName}{' '}
              <span aria-hidden="true" className="inline-block">
                👋
              </span>
            </h1>
            <Typography variant="caption" color="textSecondary" weight="medium">
              Plan trips. Split bills. Travel better.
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

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <ModeSwitch compact />

            <div className="flex items-center gap-2">
              <Button
                variant="glass"
                size="sm"
                onClick={() => router.push('/trips')}
                aria-label="Search trips"
                leftIcon={<AppIcon name="search" size={15} />}
                style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
              >
                Search
              </Button>
              <Button
                variant="glass"
                size="sm"
                loading={refreshing}
                onClick={() => void handleRefresh()}
                aria-label="Refresh dashboard"
                leftIcon={<AppIcon name="refresh-cw" size={15} />}
                style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
              >
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </section>

      {journey.isNewUser ? (
        <div className="space-y-5">
          {journey.joinedTrip ? (
            <JoinedTripBanner
              trip={journey.joinedTrip}
              onDismiss={journey.dismissOnboarding}
            />
          ) : null}
          {journey.createdTrip && !journey.joinedTrip ? (
            <JoinedTripBanner
              trip={journey.createdTrip}
              onDismiss={journey.dismissOnboarding}
            />
          ) : null}
          <NewUserDashboard
            firstName={firstName}
            checklist={journey.checklist}
            completedCount={journey.completedCount}
            totalChecklistCount={journey.totalChecklistCount}
            progressPercent={journey.progressPercent}
            hasTrips={journey.hasTrips}
            onDismiss={journey.dismissOnboarding}
          />
        </div>
      ) : (
        <>
          {/* Pending Action Alerts */}
          {pendingActions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {pendingActions.map((action, i) => {
                const isUrgent = action.priority === 'urgent';
                const targetRoute =
                  action.actionType === 'view_analytics'
                    ? '/analytics'
                    : action.actionType === 'view_you_owe'
                      ? '/settlements?tab=payable'
                      : '/settlements';
                return (
                  <button
                    key={`${action.actionType}-${i}`}
                    type="button"
                    onClick={() => router.push(targetRoute)}
                    className="flex w-full max-w-full items-center gap-2.5 border p-2.5 text-left transition-opacity hover:opacity-90 cursor-pointer sm:w-fit sm:max-w-lg focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{
                      borderRadius: 'var(--token-semantic-radii-card)',
                      backgroundColor:
                        'color-mix(in oklab, var(--token-semantic-colors-surface-raised) 88%, transparent)',
                      borderColor: isUrgent
                        ? 'color-mix(in oklab, var(--token-semantic-colors-feedback-danger) 35%, var(--token-semantic-colors-border-default))'
                        : 'var(--token-semantic-colors-border-default)',
                      outlineColor: 'var(--token-semantic-colors-focus-ring)',
                    }}
                  >
                    <div
                      className="inline-flex shrink-0 items-center justify-center rounded-xl p-2"
                      style={{
                        backgroundColor: isUrgent
                          ? 'var(--token-semantic-colors-feedback-error-background)'
                          : 'var(--token-semantic-colors-feedback-warning-background)',
                        color: isUrgent
                          ? 'var(--token-semantic-colors-feedback-danger)'
                          : 'var(--token-semantic-colors-feedback-warning)',
                      }}
                    >
                      <AppIcon
                        name={isUrgent ? 'triangle-alert' : 'bell'}
                        size={16}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Typography variant="bodySm" weight="semibold" color="textPrimary" truncate>
                        {action.title}
                      </Typography>
                      <Typography variant="caption" color="textSecondary" truncate>
                        {action.message}
                      </Typography>
                    </div>
                    {action.count && action.count > 0 ? (
                      <Badge
                        variant={isUrgent ? 'danger' : 'warning'}
                        label={String(action.count)}
                      />
                    ) : null}
                    <AppIcon
                      name="chevron-right"
                      size={15}
                      color="var(--token-semantic-colors-text-tertiary)"
                    />
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Hero Bento: Net Balance Card (7 cols) + Quick Actions 2x2 Grid (5 cols) */}
          <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ExecutiveBalanceCard
                netBalance={netBalance}
                totalOwed={totalOwed}
                totalLent={totalLent}
                currency={baseCurrency}
                onPressExplain={() => setShowBreakdownModal(true)}
                className="h-full"
              />
            </div>

            <section
              aria-labelledby="quick-actions-heading"
              className="flex flex-col gap-3 lg:col-span-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AppIcon
                    name="zap"
                    size={16}
                    color="var(--token-semantic-colors-interaction-primary-default)"
                  />
                  <Typography
                    id="quick-actions-heading"
                    variant="title"
                    weight="bold"
                    color="textPrimary"
                  >
                    Quick Actions
                  </Typography>
                </div>
                <button
                  type="button"
                  onClick={() => router.push('/quick-actions')}
                  className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer rounded-lg px-1.5 py-1 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    color: 'var(--token-semantic-colors-text-link)',
                    outlineColor: 'var(--token-semantic-colors-focus-ring)',
                  }}
                >
                  <span>View All</span>
                  <AppIcon name="arrow-right" size={14} />
                </button>
              </div>

              <div className="grid flex-1 grid-cols-2 gap-2.5">
                {QUICK_ACTION_CONFIG.map((action) => (
                  <GlassCard
                    key={action.id}
                    variant="medium"
                    padding="sm"
                    interactive
                    onPress={() => router.push(action.route)}
                    className="flex items-center justify-between gap-1.5 sm:gap-2"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
                      <div
                        aria-hidden="true"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border sm:h-9 sm:w-9"
                        style={{
                          backgroundColor:
                            'color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 16%, transparent)',
                          borderColor:
                            'color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 28%, transparent)',
                          color:
                            'var(--token-semantic-colors-interaction-primary-default)',
                        }}
                      >
                        <AppIcon name={action.icon} size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <Typography
                          variant="bodySm"
                          weight="bold"
                          color="textPrimary"
                          truncate
                        >
                          {action.label}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="textSecondary"
                          truncate
                        >
                          {action.sub}
                        </Typography>
                      </div>
                    </div>
                    <AppIcon
                      name="chevron-right"
                      size={14}
                      color="var(--token-semantic-colors-text-tertiary)"
                      className="hidden shrink-0 sm:inline-flex"
                    />
                  </GlassCard>
                ))}
              </div>
            </section>
          </div>

          {/* Upcoming / Active Trips Section */}
          <section aria-labelledby="upcoming-trips-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AppIcon
                  name="briefcase"
                  size={16}
                  color="var(--token-semantic-colors-interaction-primary-default)"
                />
                <Typography
                  id="upcoming-trips-heading"
                  variant="title"
                  weight="bold"
                  color="textPrimary"
                >
                  {activeTrips.length > 1
                    ? 'Active Trips'
                    : activeTrips.length === 1
                      ? 'Upcoming Trip'
                      : recentlyCompleted.length > 0
                        ? 'Recent Trip'
                        : 'Upcoming Trip'}
                </Typography>
                {tripsToDisplay.length > 0 ? (
                  <Badge variant="neutral" size="sm" label={String(tripsToDisplay.length)} />
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => router.push('/trips')}
                className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer rounded-lg px-1.5 py-1 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  color: 'var(--token-semantic-colors-text-link)',
                  outlineColor: 'var(--token-semantic-colors-focus-ring)',
                }}
              >
                <span>See All</span>
                <AppIcon name="arrow-right" size={14} />
              </button>
            </div>

            {featuredTrip ? (
              <div className="space-y-3">
                {(() => {
                  const id = featuredTrip.tripId || featuredTrip._id || featuredTrip.id;
                  const coverUrl = getTripCoverImage(featuredTrip);
                  const dateRange = formatDateRange(
                    featuredTrip.startDate,
                    featuredTrip.endDate,
                  );
                  const avatars = (featuredTrip.memberPreviews || [])
                    .map((m) => m.photoURL || m.avatar || '')
                    .filter(Boolean);
                  const isEnded =
                    activeTrips.length === 0 || (featuredTrip.daysLeft ?? 1) <= 0;
                  const statusLabel = isEnded
                    ? 'Completed'
                    : featuredTrip.daysLeft === 0
                      ? 'Last day'
                      : 'Active';
                  const memberSummary = featuredTrip.destination
                    ? featuredTrip.destination
                    : `${featuredTrip.memberCount || 1} traveler${(featuredTrip.memberCount || 1) === 1 ? '' : 's'}`;

                  return (
                    <GlassCard
                      variant="medium"
                      padding="none"
                      pressable
                      onPress={() => id && router.push(`/trips/${id}`)}
                      className="overflow-hidden"
                      style={{
                        borderColor:
                          'color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 22%, var(--token-semantic-colors-border-default))',
                      }}
                    >
                      <div className="flex items-center justify-between gap-3 p-3 sm:gap-4 sm:p-4">
                        <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                          <div
                            className="relative aspect-[16/10] w-24 shrink-0 overflow-hidden rounded-xl border sm:w-32"
                            style={{
                              borderColor: 'var(--token-semantic-colors-border-subtle)',
                            }}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={coverUrl}
                              alt={featuredTrip.title}
                              className="h-full w-full object-cover"
                            />
                          </div>

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <Typography
                                variant="title"
                                weight="bold"
                                color="textPrimary"
                                truncate
                              >
                                {featuredTrip.title}
                              </Typography>
                              <Badge
                                variant={isEnded ? 'neutral' : 'success'}
                                size="sm"
                              >
                                <span>{statusLabel}</span>
                                {!isEnded ? (
                                  <span
                                    aria-hidden="true"
                                    className="inline-block h-1.5 w-1.5 rounded-full"
                                    style={{
                                      backgroundColor:
                                        'var(--token-semantic-colors-feedback-success)',
                                    }}
                                  />
                                ) : null}
                              </Badge>
                            </div>

                            <div className="flex items-center gap-2 min-w-0">
                              <AppIcon
                                name="users"
                                size={14}
                                color="var(--token-semantic-colors-text-tertiary)"
                                className="shrink-0"
                              />
                              <Typography
                                variant="caption"
                                color="textSecondary"
                                truncate
                              >
                                {memberSummary}
                              </Typography>
                              {avatars.length > 0 ? (
                                <AvatarGroup urls={avatars} max={3} size="xs" />
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5 text-right">
                          <div>
                            <Typography
                              variant="caption"
                              color="textTertiary"
                              className="hidden sm:block"
                            >
                              Total Spent
                            </Typography>
                            <p
                              className="text-base font-extrabold sm:text-lg"
                              style={{
                                fontFamily:
                                  'var(--token-semantic-typography-numeric-family)',
                                fontVariantNumeric:
                                  'var(--token-semantic-typography-currency-variant)',
                                color:
                                  'var(--token-semantic-colors-balance-owed-to-me-text)',
                              }}
                            >
                              {formatCurrency(
                                featuredTrip.totalSpent || 0,
                                featuredTrip.baseCurrency || baseCurrency,
                              )}
                            </p>
                          </div>
                          <AppIcon
                            name="chevron-right"
                            size={16}
                            color="var(--token-semantic-colors-text-tertiary)"
                          />
                        </div>
                      </div>

                      <div
                        className="flex flex-wrap items-center justify-between gap-3 border-t px-3 py-2 sm:px-4"
                        style={{
                          borderColor: 'var(--token-semantic-colors-border-subtle)',
                          backgroundColor:
                            'color-mix(in oklab, var(--token-semantic-colors-surface-sunken) 55%, transparent)',
                        }}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <AppIcon
                            name="calendar"
                            size={14}
                            color="var(--token-semantic-colors-text-tertiary)"
                          />
                          <Typography variant="caption" color="textSecondary" truncate>
                            {dateRange || 'Flexible dates'}
                          </Typography>
                        </div>

                        <div className="flex items-center gap-3">
                          {!isEnded && typeof featuredTrip.daysLeft === 'number' ? (
                            <span
                              className="hidden text-xs font-medium sm:inline"
                              style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
                            >
                              {featuredTrip.daysLeft}d remaining
                            </span>
                          ) : null}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push('/finance');
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer rounded-md px-1 py-0.5 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2"
                            style={{
                              color: 'var(--token-semantic-colors-text-link)',
                              outlineColor: 'var(--token-semantic-colors-focus-ring)',
                            }}
                          >
                            <AppIcon name="bar-chart-2" size={14} />
                            <span>Finance Overview</span>
                          </button>
                        </div>
                      </div>
                    </GlassCard>
                  );
                })()}

                {secondaryTrips.length > 0 ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {secondaryTrips.map((trip) => {
                      const id = trip.tripId || trip._id || trip.id;
                      const coverUrl = getTripCoverImage(trip);
                      const dateRange = formatDateRange(trip.startDate, trip.endDate);
                      const avatars = (trip.memberPreviews || [])
                        .map((m) => m.photoURL || m.avatar || '')
                        .filter(Boolean);
                      const isEnded =
                        activeTrips.length === 0 || (trip.daysLeft ?? 1) <= 0;

                      return (
                        <GlassCard
                          key={id || trip.title}
                          padding="none"
                          pressable
                          onPress={() => id && router.push(`/trips/${id}`)}
                          className="overflow-hidden"
                        >
                          <div className="relative aspect-[16/9] w-full overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={coverUrl}
                              alt={trip.title}
                              className="h-full w-full object-cover"
                            />
                            <div className="absolute top-3 right-3">
                              <Badge
                                variant={isEnded ? 'neutral' : 'success'}
                                size="sm"
                                label={
                                  isEnded
                                    ? 'Completed'
                                    : trip.daysLeft === 0
                                      ? 'Last day'
                                      : `${trip.daysLeft ?? 0}d left`
                                }
                              />
                            </div>
                          </div>

                          <div className="space-y-2 p-3">
                            <div>
                              <Typography
                                variant="subtitle"
                                weight="bold"
                                color="textPrimary"
                                truncate
                              >
                                {trip.title}
                              </Typography>
                              {dateRange ? (
                                <Typography variant="caption" color="textSecondary">
                                  {dateRange}
                                </Typography>
                              ) : null}
                            </div>

                            <div
                              className="flex items-center justify-between border-t pt-2"
                              style={{
                                borderColor: 'var(--token-semantic-colors-border-subtle)',
                              }}
                            >
                              <div>
                                <Typography variant="caption" color="textTertiary">
                                  SPENT
                                </Typography>
                                <Typography
                                  variant="bodySm"
                                  weight="bold"
                                  color="textPrimary"
                                >
                                  {formatCurrency(
                                    trip.totalSpent || 0,
                                    trip.baseCurrency || baseCurrency,
                                  )}
                                </Typography>
                              </div>

                              <div className="text-right">
                                <Typography variant="caption" color="textTertiary">
                                  CREW
                                </Typography>
                                {avatars.length > 0 ? (
                                  <AvatarGroup urls={avatars} max={3} size="sm" />
                                ) : (
                                  <Typography
                                    variant="bodySm"
                                    weight="bold"
                                    color="textPrimary"
                                  >
                                    {trip.memberCount || 1}
                                  </Typography>
                                )}
                              </div>
                            </div>
                          </div>
                        </GlassCard>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ) : (
              <GlassCard variant="subtle" padding="md">
                <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="inline-flex shrink-0 items-center justify-center rounded-full"
                      style={{
                        width: 'var(--token-semantic-sizes-avatar-md)',
                        height: 'var(--token-semantic-sizes-avatar-md)',
                        backgroundColor:
                          'var(--token-semantic-colors-interaction-primary-soft)',
                        color:
                          'var(--token-semantic-colors-interaction-primary-default)',
                      }}
                    >
                      <AppIcon name="map" size={18} />
                    </div>
                    <div>
                      <Typography variant="subtitle" weight="bold" color="textPrimary">
                        No active trips yet
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        Plan your next getaway to split expenses and track group balances.
                      </Typography>
                    </div>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => router.push('/trips/create')}
                    leftIcon={<AppIcon name="plus" size={15} />}
                  >
                    New Trip
                  </Button>
                </div>
              </GlassCard>
            )}
          </section>

          {/* Travel More, Spend Smarter Promo Banner */}
          <GlassCard
            variant="medium"
            padding="md"
            pressable
            onPress={() => router.push('/discover')}
            className="relative overflow-hidden"
            style={{
              background:
                'linear-gradient(120deg, var(--token-semantic-colors-surface-raised) 0%, color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 14%, var(--token-semantic-colors-surface-overlay)) 100%)',
              borderColor:
                'color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 24%, var(--token-semantic-colors-border-default))',
            }}
          >
            <ExploreSkylineArtwork />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div
                  aria-hidden="true"
                  className="inline-flex shrink-0 items-center justify-center rounded-full border"
                  style={{
                    width: 'var(--token-semantic-sizes-avatar-md)',
                    height: 'var(--token-semantic-sizes-avatar-md)',
                    backgroundColor:
                      'color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 16%, transparent)',
                    borderColor:
                      'color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 28%, transparent)',
                    color:
                      'var(--token-semantic-colors-interaction-primary-default)',
                  }}
                >
                  <AppIcon name="plane" size={19} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Typography
                      variant="subtitle"
                      weight="bold"
                      color="textPrimary"
                    >
                      Travel More, Spend Smarter
                    </Typography>
                    <Badge variant="verified" size="sm" label="Verified" />
                  </div>
                  <Typography variant="caption" color="textSecondary" truncate>
                    {activeTrips[0]?.destination
                      ? `Curated stays, dining & experiences in ${activeTrips[0].destination}`
                      : 'Your perfect travel companion — stays, dining & local gems'}
                  </Typography>
                </div>
              </div>

              <span
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold shadow-sm"
                style={{
                  backgroundColor:
                    'var(--token-semantic-colors-interaction-primary-default)',
                  color: 'var(--token-semantic-colors-interaction-on-primary)',
                }}
              >
                <span>Explore</span>
                <AppIcon name="arrow-right" size={14} />
              </span>
            </div>
          </GlassCard>

          {/* Monthly Finance Overview */}
          <MoneyOverviewWidget />

          {/* Insights & Spending Analytics Tabs */}
          <section className="space-y-3">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <Typography variant="h3" weight="bold" color="textPrimary">
                  Your dashboard
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  Switch between spending, activity, and travel insights.
                </Typography>
              </div>
              <ScrollableTabs<DashboardTab>
                tabs={[
                  { key: 'spending', label: 'Spending', icon: 'bar-chart-2' },
                  {
                    key: 'activity',
                    label: 'Activity',
                    icon: 'receipt',
                    count: recentExpenses.length,
                  },
                  { key: 'travel', label: 'Travel insights', icon: 'compass' },
                ]}
                activeKey={dashboardTab}
                onChange={setDashboardTab}
                size="sm"
                appearance="primary"
                ariaLabel="Dashboard sections"
              />
            </div>

            {dashboardTab === 'spending' ? (
              <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <GlassCard padding="md" className="h-full space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <Typography variant="subtitle" weight="bold" color="textPrimary">
                        Monthly Spending Trend
                      </Typography>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push('/analytics')}
                        rightIcon={<AppIcon name="arrow-right" size={14} />}
                      >
                        Analytics
                      </Button>
                    </div>
                    {monthlyTrend.length > 0 ? (
                      <SimpleBarChart
                        data={monthlyTrend.slice(-6).map((month) => ({
                          label:
                            month.monthName ||
                            (month.month ? month.month.slice(5) : ''),
                          value: month.total || 0,
                          color:
                            'var(--token-semantic-colors-interaction-primary-default)',
                        }))}
                        height={150}
                      />
                    ) : (
                      <EmptyState
                        icon="bar-chart-2"
                        title="No spending trend yet"
                        description="Shared expenses will build your monthly spending history."
                        actionLabel="Add Expense"
                        onAction={() => router.push('/expenses/create')}
                      />
                    )}
                  </GlassCard>
                </div>

                <div className="space-y-5 lg:col-span-5">
                  <Card variant="soft" padding="md" className="space-y-3">
                    <Typography variant="subtitle" weight="bold" color="textPrimary">
                      Spending Breakdown
                    </Typography>
                    {categories.length > 0 ? (
                      <div className="space-y-3">
                        {categories.slice(0, 6).map((category, index) => {
                          const config =
                            CATEGORY_CONFIG[category.category] ||
                            CATEGORY_CONFIG.other;
                          return (
                            <div key={category.category} className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  <AppIcon
                                    name={config.icon}
                                    size={15}
                                    color="var(--token-semantic-colors-interaction-primary-default)"
                                  />
                                  <Typography
                                    variant="caption"
                                    weight="semibold"
                                    color="textPrimary"
                                    truncate
                                  >
                                    {config.label}
                                  </Typography>
                                </div>
                                <Typography
                                  variant="caption"
                                  weight="bold"
                                  color="textPrimary"
                                >
                                  {formatCurrency(
                                    category.totalAmount || 0,
                                    baseCurrency,
                                  )}
                                </Typography>
                              </div>
                              <ProgressBar
                                progress={(category.percentage || 0) / 100}
                                variant={index === 0 ? 'accent' : 'default'}
                              />
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <EmptyState
                        icon="tag"
                        title="No category data yet"
                        description="Expense categories will appear here as you log costs."
                      />
                    )}
                  </Card>
                </div>
              </div>
            ) : null}

            {dashboardTab === 'activity' ? (
              <GlassCard padding="lg" className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Typography variant="subtitle" weight="bold" color="textPrimary">
                      Recent Activity
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Your latest trip expenses, grouped by date and time.
                    </Typography>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push('/expenses')}
                    rightIcon={<AppIcon name="arrow-right" size={14} />}
                  >
                    View All
                  </Button>
                </div>

                {activityItems.length > 0 ? (
                  <TransactionTimeline
                    items={activityItems}
                    newestFirst
                    onItemClick={(expense) => {
                      const id = expense._id || expense.id;
                      if (id) router.push(`/expenses/${id}`);
                    }}
                  />
                ) : (
                  <EmptyState
                    icon="receipt"
                    title="No recent expenses"
                    description="Log a shared expense inside a trip to see activity here."
                    actionLabel="Log Expense"
                    onAction={() => router.push('/expenses/create')}
                  />
                )}
              </GlassCard>
            ) : null}

            {dashboardTab === 'travel' ? (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {quickStats?.favoriteBuddy ? (
                  <GlassCard padding="lg" className="space-y-4">
                    <Typography variant="subtitle" weight="bold" color="textPrimary">
                      Travel Companion Highlight
                    </Typography>
                    <div className="flex items-center gap-3">
                      <Avatar
                        url={
                          quickStats.favoriteBuddy.photoURL ||
                          quickStats.favoriteBuddy.avatar
                        }
                        fallback={
                          quickStats.favoriteBuddy.displayName?.charAt(0) || '?'
                        }
                        size="md"
                      />
                      <div className="min-w-0">
                        <Typography
                          variant="bodySm"
                          weight="bold"
                          color="textPrimary"
                          truncate
                        >
                          {quickStats.favoriteBuddy.displayName ||
                            'Your travel companion'}
                        </Typography>
                        <Typography variant="caption" color="textTertiary">
                          Most frequent expense collaborator
                        </Typography>
                      </div>
                    </div>
                  </GlassCard>
                ) : null}

                {quickStats?.mostExpensiveTrip ? (
                  <Card variant="outlined" padding="lg" className="space-y-3">
                    <Typography variant="caption" color="textTertiary">
                      HIGHEST EXPENDITURE TRIP
                    </Typography>
                    <Typography variant="subtitle" weight="bold" color="textPrimary">
                      {quickStats.mostExpensiveTrip.title || 'Trip'}
                    </Typography>
                    <Typography variant="h3" weight="bold" color="primary">
                      {formatCurrency(
                        quickStats.mostExpensiveTrip.totalSpent || 0,
                        quickStats.mostExpensiveTrip.baseCurrency || baseCurrency,
                      )}
                    </Typography>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (mostExpensiveTripId) {
                          router.push(`/trips/${mostExpensiveTripId}`);
                        }
                      }}
                      rightIcon={<AppIcon name="arrow-right" size={14} />}
                      disabled={!mostExpensiveTripId}
                    >
                      View Trip
                    </Button>
                  </Card>
                ) : null}

                {!quickStats?.favoriteBuddy &&
                !quickStats?.mostExpensiveTrip ? (
                  <Card variant="outlined" padding="lg">
                    <EmptyState
                      icon="compass"
                      title="Travel insights are on the way"
                      description="Trip and companion highlights will appear after you travel with your crew."
                      actionLabel="Explore Trips"
                      onAction={() => router.push('/trips')}
                    />
                  </Card>
                ) : null}
              </div>
            ) : null}
          </section>
        </>
      )}

      <BalanceBreakdownModal
        visible={showBreakdownModal}
        onClose={() => setShowBreakdownModal(false)}
        currency={baseCurrency}
      />
    </div>
  );
}
