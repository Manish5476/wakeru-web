'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { formatCurrency, formatDateRange } from '@/lib/formatters';
import { SimpleBarChart } from '@/components/charts/Charts';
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
    sub: 'Log cost',
    route: '/expenses/create',
  },
  {
    id: 'trip',
    icon: 'map',
    label: 'New Trip',
    sub: 'Plan trip',
    route: '/trips/create',
  },
  {
    id: 'settle',
    icon: 'check-circle',
    label: 'Settle Up',
    sub: 'Balances',
    route: '/settlements',
  },
  {
    id: 'analytics',
    icon: 'bar-chart-2',
    label: 'Analytics',
    sub: 'Reports',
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
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton width={120} height={14} />
            <Skeleton width={180} height={28} />
          </div>
          <Skeleton width={44} height={44} />
        </div>
        <Skeleton height={180} />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Skeleton height={76} />
          <Skeleton height={76} />
          <Skeleton height={76} />
          <Skeleton height={76} />
        </div>
        <Skeleton height={180} />
      </div>
    );
  }

  const tripsToDisplay = activeTrips.length > 0 ? activeTrips : recentlyCompleted;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Typography variant="caption" color="textTertiary" weight="semibold">
            {greeting.text}
          </Typography>
          <Typography variant="h1" weight="bold" color="textPrimary">
            {firstName}
          </Typography>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ModeSwitch compact />
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/trips')}
            aria-label="Search trips"
            leftIcon={<AppIcon name="search" size={16} />}
          >
            Search
          </Button>
          <Button
            variant="outline"
            size="sm"
            loading={refreshing}
            onClick={() => void handleRefresh()}
            aria-label="Refresh dashboard"
            leftIcon={<AppIcon name="refresh-cw" size={16} />}
          >
            Refresh
          </Button>
        </div>
      </div>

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
          {pendingActions.length > 0 ? (
            <GlassCard padding="md">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                      className="flex items-center gap-3 rounded-xl border p-3 text-left transition-opacity hover:opacity-90 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--token-semantic-colors-surface-elevated)',
                        borderColor: 'var(--token-semantic-colors-border-default)',
                      }}
                    >
                      <div
                        className="inline-flex items-center justify-center rounded-lg p-2 shrink-0"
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
                    </button>
                  );
                })}
              </div>
            </GlassCard>
          ) : null}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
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

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {QUICK_ACTION_CONFIG.map((action) => (
                <Card
                  key={action.id}
                  variant="outlined"
                  padding="md"
                  interactive
                  onPress={() => router.push(action.route)}
                  className="flex items-center gap-3"
                >
                  <div
                    className="inline-flex items-center justify-center rounded-xl p-2.5 shrink-0"
                    style={{
                      backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                      color: 'var(--token-semantic-colors-interaction-primary-default)',
                    }}
                  >
                    <AppIcon name={action.icon} size={18} />
                  </div>
                  <div className="min-w-0">
                    <Typography variant="bodySm" weight="bold" color="textPrimary" truncate>
                      {action.label}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" truncate>
                      {action.sub}
                    </Typography>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          <MoneyOverviewWidget />

          {tripsToDisplay.length > 0 ? (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Typography variant="h3" weight="bold" color="textPrimary">
                    {activeTrips.length > 0 ? 'Active Expeditions' : 'Recent Trips'}
                  </Typography>
                  <Badge variant="neutral" label={String(tripsToDisplay.length)} />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push('/trips')}
                  rightIcon={<AppIcon name="arrow-right" size={14} />}
                >
                  View All
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {tripsToDisplay.slice(0, 6).map((trip) => {
                  const id = trip.tripId || trip._id || trip.id;
                  const coverUrl = getTripCoverImage(trip);
                  const dateRange = formatDateRange(trip.startDate, trip.endDate);
                  const avatars = (trip.memberPreviews || [])
                    .map((m) => m.photoURL || m.avatar || '')
                    .filter(Boolean);
                  const isEnded = activeTrips.length === 0 || (trip.daysLeft ?? 1) <= 0;

                  return (
                    <GlassCard
                      key={id || trip.title}
                      padding="none"
                      pressable
                      onPress={() => id && router.push(`/trips/${id}`)}
                      className="overflow-hidden"
                    >
                      <div className="relative h-36 w-full overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={coverUrl}
                          alt={trip.title}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute top-3 right-3">
                          <Badge
                            variant={isEnded ? 'neutral' : 'success'}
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

                      <div className="p-4 space-y-3">
                        <div>
                          <Typography variant="subtitle" weight="bold" color="textPrimary" truncate>
                            {trip.title}
                          </Typography>
                          {dateRange ? (
                            <Typography variant="caption" color="textSecondary">
                              {dateRange}
                            </Typography>
                          ) : null}
                        </div>

                        <div
                          className="flex items-center justify-between pt-2 border-t"
                          style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
                        >
                          <div>
                            <Typography variant="caption" color="textTertiary">
                              SPENT
                            </Typography>
                            <Typography variant="bodySm" weight="bold" color="textPrimary">
                              {formatCurrency(trip.totalSpent || 0, trip.baseCurrency || baseCurrency)}
                            </Typography>
                          </div>

                          <div className="text-right">
                            <Typography variant="caption" color="textTertiary">
                              CREW
                            </Typography>
                            {avatars.length > 0 ? (
                              <AvatarGroup urls={avatars} max={3} size="sm" />
                            ) : (
                              <Typography variant="bodySm" weight="bold" color="textPrimary">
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
            </section>
          ) : null}

          <GlassCard
            padding="md"
            pressable
            onPress={() => router.push('/discover')}
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="inline-flex items-center justify-center rounded-xl p-2.5 shrink-0"
                  style={{
                    backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                    color: 'var(--token-semantic-colors-interaction-primary-default)',
                  }}
                >
                  <AppIcon name="compass" size={20} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Typography variant="subtitle" weight="bold" color="textPrimary">
                      Explore Local
                    </Typography>
                    <Badge variant="verified" label="Verified" />
                  </div>
                  <Typography variant="caption" color="textSecondary" truncate>
                    {activeTrips[0]?.destination
                      ? `Stays, dining & activities in ${activeTrips[0].destination}`
                      : 'Verified stays, cafes & activities around you'}
                  </Typography>
                </div>
              </div>
              <AppIcon
                name="chevron-right"
                size={18}
                color="var(--token-semantic-colors-text-tertiary)"
              />
            </div>
          </GlassCard>

          <section className="space-y-4">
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
                appearance="neutral"
                ariaLabel="Dashboard sections"
              />
            </div>

            {dashboardTab === 'spending' ? (
              <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <GlassCard padding="lg" className="h-full space-y-4">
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
                        height={180}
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
                  <Card variant="outlined" padding="lg" className="space-y-4">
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
