'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { useInfiniteTripExpenses } from '@/hooks/useExpenses';
import {
  useApproveJoinRequest,
  usePendingJoinRequests,
  useRejectJoinRequest,
} from '@/hooks/useJoinRequests';
import {
  useCalculateSettlement,
  useSettlement,
} from '@/hooks/useSettlements';
import { useTravelPlan } from '@/hooks/useTravelPlan';
import {
  useAddTripMember,
  useArchiveTrip,
  useGenerateInvite,
  useRevokeInvite,
  useTrip,
  useTripMembers,
  useUnarchiveTrip,
} from '@/hooks/useTrips';
import { useSearchUsers } from '@/hooks/useUsers';
import { useDebounce } from '@/hooks/useDebounce';
import { formatCurrency, formatDateRange, getInitials } from '@/lib/formatters';
import { copyToClipboard, shareContent } from '@/lib/share';
import { getTripCoverImage } from '@/lib/tripImage';
import { isUserTripAdmin, isUserTripEditor } from '@/lib/tripPermissions';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import { BackgroundPattern } from '@/components/background-patterns';
import { TravelPlanWorkspace } from './TravelPlanWorkspace';
import { TripExpenseTimeline } from './TripExpenseTimeline';
import { TripOverviewDashboard } from './TripOverviewDashboard';
import { TripStopCard } from './TripStopCard';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import {
  EmptyState,
  RetryErrorState,
  Skeleton,
} from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { Avatar, AvatarGroup } from '@/design-system/components/Primitives';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type TripTabId =
  | 'Overview'
  | 'Planner'
  | 'Expenses'
  | 'Stops'
  | 'Members'
  | 'Settle'
  | 'Explore';

const TABS: Array<{ key: TripTabId; label: string }> = [
  { key: 'Overview', label: 'Overview' },
  { key: 'Planner', label: 'Planner' },
  { key: 'Expenses', label: 'Expenses' },
  { key: 'Stops', label: 'Stops' },
  { key: 'Members', label: 'Members' },
  { key: 'Settle', label: 'Settle' },
  { key: 'Explore', label: 'Explore' },
];

const OPEN_SETTLEMENT_STATUSES = new Set(['pending', 'initiated', 'disputed']);

function isOpenSettlement(status: unknown): boolean {
  return OPEN_SETTLEMENT_STATUSES.has(String(status || '').toLowerCase());
}

function settlementStatusVariant(
  status: string,
): 'success' | 'warning' | 'danger' | 'neutral' {
  const normalized = status.toLowerCase();
  if (normalized === 'confirmed') return 'success';
  if (normalized === 'pending' || normalized === 'initiated') return 'warning';
  if (normalized === 'disputed' || normalized === 'rejected') return 'danger';
  return 'neutral';
}

export function TripDetailsClient({ tripId }: { tripId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TripTabId>('Overview');
  const [addMemberModal, setAddMemberModal] = useState(false);
  const [memberQuery, setMemberQuery] = useState('');
  const debouncedQuery = useDebounce(memberQuery, 300);

  const {
    data: trip,
    isLoading,
    isError,
    error,
    refetch,
  } = useTrip(tripId);
  const {
    data: expensesData,
    isLoading: expensesLoading,
    isError: expensesError,
    error: expensesErrObj,
    refetch: refetchExpenses,
    hasNextPage: hasMoreExpenses,
    fetchNextPage: fetchMoreExpenses,
    isFetchingNextPage: isFetchingMoreExpenses,
  } = useInfiniteTripExpenses(tripId);
  const {
    data: settlementData,
    isLoading: settlementLoading,
    isError: settlementError,
    error: settlementErrObj,
    refetch: refetchSettlement,
  } = useSettlement(tripId);
  const {
    data: travelPlan,
    isLoading: travelPlanLoading,
    isError: travelPlanError,
    error: travelPlanErrObj,
    refetch: refetchTravelPlan,
  } = useTravelPlan(tripId);
  const {
    data: membersPayload,
    isLoading: membersLoading,
    isError: membersError,
    error: membersErrObj,
    refetch: refetchMembers,
  } = useTripMembers(tripId);
  const { data: searchedUsers = [] } = useSearchUsers(debouncedQuery);

  const isAdmin = useMemo(() => isUserTripAdmin(trip, user), [trip, user]);
  const canEdit = useMemo(() => isUserTripEditor(trip, user), [trip, user]);
  const { data: joinRequests = [] } = usePendingJoinRequests(tripId, isAdmin);

  const archiveMutation = useArchiveTrip();
  const unarchiveMutation = useUnarchiveTrip();
  const generateInviteMutation = useGenerateInvite();
  const revokeInviteMutation = useRevokeInvite();
  const addMemberMutation = useAddTripMember();
  const approveJoinMutation = useApproveJoinRequest(tripId);
  const rejectJoinMutation = useRejectJoinRequest(tripId);
  const calcSettlementMutation = useCalculateSettlement();

  const expenses = useMemo(
    () => expensesData?.pages.flatMap((p) => p?.expenses ?? p?.items ?? []) ?? [],
    [expensesData],
  );
  const members = useMemo(
    () =>
      membersPayload?.members?.length ? membersPayload.members : (trip?.members ?? []),
    [membersPayload, trip],
  );

  if (isLoading && !trip) {
    return (
      <div className="space-y-5">
        <Skeleton height={200} />
        <Skeleton height={48} />
        <Skeleton height={240} />
      </div>
    );
  }

  if (isError || !trip) {
    return (
      <RetryErrorState
        title="Could not load trip"
        message={
          error instanceof Error
            ? error.message
            : 'Please check your connection and try again.'
        }
        onRetry={() => void refetch()}
      />
    );
  }

  const baseCurrency = trip.baseCurrency || 'INR';
  const inviteCodeStr =
    typeof trip.inviteCode === 'string'
      ? trip.inviteCode
      : trip.inviteCode?.code || '';
  const stops = trip.stops ?? [];
  const avatars = members
    .map((m) => m.photoURL || m.avatar || m.avatarUrl || '')
    .filter(Boolean);

  const getParticipantName = (party: unknown): string => {
    if (typeof party === 'object' && party !== null) {
      const obj = party as { displayName?: string; name?: string };
      return obj.displayName || obj.name || 'Member';
    }
    if (typeof party === 'string') {
      const found = members.find((m) => m.userId === party || m.id === party);
      return found?.displayName || found?.name || 'Member';
    }
    return 'Member';
  };

  const settlementTransactions = settlementData?.settlement?.transactions ?? [];
  const pendingSettlements = settlementTransactions.filter((transaction) =>
    isOpenSettlement(transaction.status),
  );
  const pendingSettlementsCount = pendingSettlements.length;
  const pendingSettlementAmount = pendingSettlements.reduce(
    (total, transaction) =>
      total + (transaction.amountBase ?? transaction.amount ?? 0),
    0,
  );

  const handleCopyInvite = async () => {
    if (!inviteCodeStr) return;
    const ok = await copyToClipboard(inviteCodeStr);
    if (ok) {
      showToast.success('Invite Code Copied', inviteCodeStr);
    }
  };

  const handleShareInvite = async () => {
    const url =
      typeof window !== 'undefined' && inviteCodeStr
        ? `${window.location.origin}/trips/join/${inviteCodeStr}`
        : undefined;
    const res = await shareContent({
      title: `Join ${trip.title} on TripSplit`,
      text: inviteCodeStr
        ? `Join my trip "${trip.title}" on TripSplit with code ${inviteCodeStr}`
        : `Join my trip "${trip.title}" on TripSplit`,
      url,
    });
    if (res.copied) {
      showToast.success('Invite Link Copied', 'Share it with your group.');
    }
  };

  const handleArchiveToggle = () => {
    if (trip.isArchived) {
      void unarchiveMutation.mutateAsync(tripId);
      return;
    }
    showConfirmDialog({
      title: 'Archive Trip',
      message: 'Move this trip to archived trips?',
      confirmLabel: 'Archive',
      onConfirm: () => {
        void archiveMutation.mutateAsync(tripId);
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <GlassCard padding="none" className="overflow-hidden">
        <div className="relative h-[330px] w-full sm:h-[380px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getTripCoverImage(trip)}
            alt={trip.title}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(8,16,22,0.38) 0%, transparent 38%, rgba(8,16,22,0.56) 100%)',
            }}
          />
          <div className="absolute inset-x-4 top-4 flex items-center justify-between sm:inset-x-6 sm:top-6">
            <Button
              variant="glass"
              size="sm"
              onClick={() => router.push('/trips')}
              leftIcon={<AppIcon name="arrow-left" size={16} />}
              style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
            >
              Trips
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant="glass"
                size="sm"
                onClick={() => router.push(`/trips/${tripId}/settings`)}
                leftIcon={<AppIcon name="settings" size={16} />}
                style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
              >
                Settings
              </Button>
              <Button
                variant="glass"
                size="sm"
                onClick={handleArchiveToggle}
                style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
              >
                {trip.isArchived ? 'Restore' : 'Archive'}
              </Button>
            </div>
          </div>

          <section
            aria-label={`${trip.title} trip summary`}
            className="relative isolate overflow-hidden absolute inset-x-3 bottom-3 rounded-[24px] border p-4 shadow-xl backdrop-blur-xl sm:inset-x-5 sm:bottom-5 sm:p-5"
            style={{
              borderColor: 'rgba(255,255,255,0.6)',
              backgroundColor:
                'color-mix(in oklab, var(--token-semantic-colors-surface-raised) 91%, transparent)',
              boxShadow: '0 12px 40px rgba(0,0,0,0.2)',
            }}
          >
            <BackgroundPattern
              variant="card"
              density="subtle"
              className="absolute inset-0 -z-10"
            />
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-1 w-9 rounded-full"
              style={{
                backgroundColor: 'var(--token-semantic-colors-border-strong)',
              }}
            />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant={trip.status === 'active' ? 'success' : 'neutral'}
                    label={trip.status || 'planning'}
                  />
                  <Badge variant="neutral" label={baseCurrency} />
                </div>
                <Typography variant="h2" weight="bold" color="textPrimary">
                  {trip.title}
                </Typography>
                <div className="mt-1 flex items-center gap-1.5">
                  <AppIcon
                    name="calendar"
                    size={14}
                    color="var(--token-semantic-colors-text-tertiary)"
                  />
                  <Typography variant="caption" color="textSecondary">
                    {formatDateRange(trip.startDate, trip.endDate)}
                  </Typography>
                </div>
              </div>
              {avatars.length > 0 ? (
                <div
                  className="shrink-0 rounded-full border p-1"
                  style={{
                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                    backgroundColor: 'var(--token-semantic-colors-surface-background)',
                  }}
                >
                  <AvatarGroup urls={avatars} max={4} size="sm" />
                </div>
              ) : (
                <div
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full border"
                  style={{
                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                    backgroundColor: 'var(--token-semantic-colors-surface-background)',
                    color: 'var(--token-semantic-colors-interaction-primary-default)',
                  }}
                  aria-label={`${members.length} trip members`}
                >
                  <AppIcon name="users" size={18} />
                </div>
              )}
            </div>
            <div
              className="mt-4 grid grid-cols-2 gap-2 border-t pt-3"
              style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                  style={{
                    backgroundColor:
                      'var(--token-semantic-colors-interaction-primary-soft)',
                    color:
                      'var(--token-semantic-colors-interaction-primary-default)',
                  }}
                >
                  <AppIcon name="map-pin" size={16} />
                </span>
                <div className="min-w-0">
                  <Typography variant="overline" color="textTertiary">
                    Destinations
                  </Typography>
                  <Typography variant="caption" weight="bold" color="textPrimary" truncate>
                    {stops.length
                      ? stops.map((stop) => stop.city || stop.name).join(' · ')
                      : trip.destination || 'Plan your route'}
                  </Typography>
                </div>
              </div>
              <div className="flex min-w-0 items-center justify-end gap-2">
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                  style={{
                    backgroundColor:
                      'var(--token-semantic-colors-surface-sunken)',
                    color: 'var(--token-semantic-colors-text-secondary)',
                  }}
                >
                  <AppIcon name="users" size={16} />
                </span>
                <div className="min-w-0">
                  <Typography variant="overline" color="textTertiary">
                    Travelers
                  </Typography>
                  <Typography variant="caption" weight="bold" color="textPrimary">
                    {members.length}
                  </Typography>
                </div>
              </div>
            </div>
          </section>
        </div>
      </GlassCard>

      {/* Trip actions */}
      <div
        role="group"
        aria-label="Trip actions"
        className="chip-scroll-strip min-w-0 flex-nowrap gap-2 py-0.5"
      >
        <Button
          variant="primary"
          size="sm"
          className="shrink-0"
          style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
          onClick={() => router.push(`/trips/${tripId}/expenses/add`)}
          leftIcon={<AppIcon name="plus" size={16} />}
        >
          Add Expense
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
          onClick={() => router.push(`/trips/${tripId}/map`)}
          leftIcon={<AppIcon name="map" size={16} />}
        >
          Route Map
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
          onClick={() => router.push(`/settlements/${tripId}`)}
          leftIcon={<AppIcon name="check-circle" size={16} />}
        >
          Settle Up ({pendingSettlementsCount})
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
          onClick={() => router.push(`/trips/${tripId}/analytics`)}
          leftIcon={<AppIcon name="bar-chart-2" size={16} />}
        >
          Analytics
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
          onClick={() => router.push(`/trips/${tripId}/insights`)}
          leftIcon={<AppIcon name="sparkles" size={16} />}
        >
          Insights
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
          onClick={() => router.push(`/trips/${tripId}/leaderboard`)}
          leftIcon={<AppIcon name="award" size={16} />}
        >
          Leaderboard
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
          onClick={() => router.push(`/trips/${tripId}/story`)}
        >
          Story
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
          onClick={() => router.push(`/trips/${tripId}/summary`)}
        >
          Summary
        </Button>
      </div>

      {/* 7 Native Tabs */}
      <ScrollableTabs
        tabs={TABS}
        activeKey={activeTab}
        onChange={setActiveTab}
        size="sm"
        ariaLabel="Trip workspace sections"
      />

      {activeTab === 'Overview' ? (
        <div className="space-y-5">
          <TripOverviewDashboard
            tripId={tripId}
            trip={trip}
            plannedBudget={travelPlan?.budgetOverview?.total}
            expenses={expenses}
            members={members}
            onExpenseClick={(expense) =>
              router.push(`/expenses/${expense._id || expense.id}`)
            }
            onAddExpense={() => router.push(`/trips/${tripId}/expenses/add`)}
            onViewAllExpenses={() => router.push(`/trips/${tripId}/expenses`)}
          />

          <GlassCard
            variant="subtle"
            padding="lg"
            className="space-y-4 border"
            style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Typography variant="subtitle" weight="bold" color="textPrimary">
                  Your route
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  {stops.length} destination{stops.length === 1 ? '' : 's'} · {members.length} crew member{members.length === 1 ? '' : 's'}
                </Typography>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/trips/${tripId}/stops/add`)}
                leftIcon={<AppIcon name="plus" size={15} />}
              >
                Add stop
              </Button>
            </div>
            {stops.length === 0 ? (
              <EmptyState
                icon="map-pin"
                title="No destinations yet"
                description="Add a stop to start mapping your route and local budgets."
                actionLabel="Add first stop"
                onAction={() => router.push(`/trips/${tripId}/stops/add`)}
              />
            ) : (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {stops.map((stop, index) => (
                  <button
                    key={stop._id || stop.id || index}
                    type="button"
                    onClick={() =>
                      router.push(
                        `/trips/${tripId}/stops/${stop._id || stop.id}`,
                      )
                    }
                    className="flex min-w-[210px] flex-1 items-center gap-3 rounded-2xl border p-3 text-left transition-transform hover:-translate-y-0.5"
                    style={{
                      borderColor: 'var(--token-semantic-colors-border-subtle)',
                      backgroundColor: 'var(--token-semantic-colors-surface-background)',
                    }}
                  >
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg"
                      style={{
                        backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                      }}
                    >
                      {stop.emoji || '📍'}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className="block truncate text-sm font-bold"
                        style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                      >
                        {index + 1}. {stop.city || stop.name}
                      </span>
                      <span
                        className="block truncate text-xs"
                        style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                      >
                        {stop.country || stop.currency || baseCurrency}
                      </span>
                    </span>
                    <span
                      className="shrink-0 text-xs font-bold"
                      style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                    >
                      {formatCurrency(stop.totalSpentBase ?? 0, baseCurrency)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      ) : null}

      {activeTab === 'Planner' ? (
        <div className="space-y-5">
          {travelPlanLoading && !travelPlan ? (
            <div className="space-y-4">
              <Skeleton height={160} />
              <Skeleton height={220} />
            </div>
          ) : travelPlanError ? (
            <RetryErrorState
              title="Could not load travel plan"
              message={
                travelPlanErrObj instanceof Error
                  ? travelPlanErrObj.message
                  : 'Unable to fetch planner details.'
              }
              onRetry={() => void refetchTravelPlan()}
            />
          ) : travelPlan ? (
            <TravelPlanWorkspace
              tripId={tripId}
              tripStatus={trip.status}
              tripStartDate={trip.startDate}
              baseCurrency={baseCurrency}
              stops={stops}
              plan={travelPlan}
              canEdit={canEdit}
            />
          ) : (
            <EmptyState
              icon="map"
              title="Planner not initialized"
              description="Refresh to initialize the shared travel plan for this trip."
              actionLabel="Reload plan"
              onAction={() => void refetchTravelPlan()}
            />
          )}
        </div>
      ) : null}

      {activeTab === 'Expenses' ? (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Typography variant="subtitle" weight="bold" color="textPrimary">
              All Trip Expenses ({expenses.length})
            </Typography>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/trips/${tripId}/expenses`)}
              >
                Full Ledger View
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => router.push(`/trips/${tripId}/expenses/add`)}
                leftIcon={<AppIcon name="plus" size={16} />}
              >
                Add Expense
              </Button>
            </div>
          </div>

          {expensesLoading && expenses.length === 0 ? (
            <div className="space-y-3">
              <Skeleton height={80} />
              <Skeleton height={80} />
            </div>
          ) : expensesError ? (
            <RetryErrorState
              title="Could not load expenses"
              message={
                expensesErrObj instanceof Error
                  ? expensesErrObj.message
                  : 'Failed to load trip expenses.'
              }
              onRetry={() => void refetchExpenses()}
            />
          ) : expenses.length === 0 ? (
            <EmptyState
              icon="receipt"
              title="No expenses yet"
              description="Add shared trip bills to split cleanly among your crew."
              actionLabel="Add First Expense"
              onAction={() => router.push(`/trips/${tripId}/expenses/add`)}
            />
          ) : (
            <TripExpenseTimeline
              expenses={expenses}
              members={members}
              tripStartDate={trip.startDate}
              tripEndDate={trip.endDate}
              hasNextPage={Boolean(hasMoreExpenses)}
              isFetchingNextPage={isFetchingMoreExpenses}
              onExpenseClick={(expense) =>
                router.push(`/expenses/${expense._id || expense.id}`)
              }
              onLoadMore={() => void fetchMoreExpenses()}
            />
          )}
        </div>
      ) : null}

      {activeTab === 'Stops' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Typography variant="subtitle" weight="bold" color="textPrimary">
              Itinerary Stops ({stops.length})
            </Typography>
            <div className="flex gap-2">
              {stops.length > 1 ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push(`/trips/${tripId}/stops/reorder`)}
                >
                  Reorder Stops
                </Button>
              ) : null}
              <Button
                variant="primary"
                size="sm"
                onClick={() => router.push(`/trips/${tripId}/stops/add`)}
                leftIcon={<AppIcon name="plus" size={16} />}
              >
                Add Stop
              </Button>
            </div>
          </div>

          {stops.length === 0 ? (
            <EmptyState
              icon="map-pin"
              title="No stops configured"
              description="Add cities or stays to enable per-stop FX rates and map routes."
              actionLabel="Add Stop"
              onAction={() => router.push(`/trips/${tripId}/stops/add`)}
            />
          ) : (
            <div className="grid max-w-5xl grid-cols-1 gap-4 md:grid-cols-2">
              {stops.map((stop, idx) => (
                <TripStopCard
                  key={stop._id || stop.id || idx}
                  stop={stop}
                  index={idx}
                  tripId={tripId}
                  baseCurrency={baseCurrency}
                />
              ))}
            </div>
          )}
        </div>
      ) : null}

      {activeTab === 'Members' ? (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Typography variant="subtitle" weight="bold" color="textPrimary">
                  Your crew · {members.length}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  See who is on the trip and how shared costs are tracking.
                </Typography>
              </div>
              {isAdmin ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setAddMemberModal(true)}
                  leftIcon={<AppIcon name="user-plus" size={16} />}
                >
                  Add Member
                </Button>
              ) : null}
            </div>

            {membersLoading && members.length === 0 ? (
              <div className="space-y-2.5">
                <Skeleton height={68} />
                <Skeleton height={68} />
              </div>
            ) : membersError && members.length === 0 ? (
              <RetryErrorState
                title="Could not load members"
                message={
                  membersErrObj instanceof Error
                    ? membersErrObj.message
                    : 'Unable to fetch member balances.'
                }
                onRetry={() => void refetchMembers()}
              />
            ) : members.length === 0 ? (
              <EmptyState
                icon="users"
                title="No members found"
                description="Share an invite link or invite friends to collaborate on this trip."
              />
            ) : (
            <div className="space-y-2.5">
              {members.map((m) => (
                <Card
                  key={m.userId || m.id}
                  variant="outlined"
                  padding="md"
                  className="flex flex-col gap-3 transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      url={m.photoURL || m.avatar || m.avatarUrl}
                      fallback={(m.displayName || m.name || '?').charAt(0)}
                      size="md"
                    />
                    <div className="min-w-0">
                      <Typography variant="bodySm" weight="bold" color="textPrimary" truncate>
                        {m.displayName || m.name || 'Member'}
                      </Typography>
                      <Typography variant="caption" color="textSecondary" truncate>
                        {m.email || 'Trip member'}
                      </Typography>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="min-w-[4.5rem] text-right">
                      <Typography variant="caption" color="textTertiary">
                        PAID
                      </Typography>
                      <Typography variant="caption" weight="semibold" color="textPrimary">
                        {typeof m.totalPaidBase === 'number'
                          ? formatCurrency(m.totalPaidBase, baseCurrency)
                          : '—'}
                      </Typography>
                    </div>
                    <div className="min-w-[4.5rem] text-right">
                      <Typography variant="caption" color="textTertiary">
                        SHARE
                      </Typography>
                      <Typography variant="caption" weight="semibold" color="textPrimary">
                        {typeof m.totalOwesBase === 'number'
                          ? formatCurrency(m.totalOwesBase, baseCurrency)
                          : '—'}
                      </Typography>
                    </div>
                    <Badge
                      variant="neutral"
                      label={m.role.charAt(0).toUpperCase() + m.role.slice(1)}
                    />
                  </div>
                </Card>
              ))}
            </div>
            )}

            {isAdmin && joinRequests.length > 0 ? (
              <GlassCard padding="lg" className="space-y-3">
                <Typography variant="subtitle" weight="bold" color="textPrimary">
                  Pending Join Requests ({joinRequests.length})
                </Typography>
                {joinRequests.map((req) => (
                  <Card key={req._id} variant="outlined" padding="sm" className="flex items-center justify-between gap-2">
                    <Typography variant="bodySm" weight="semibold" color="textPrimary">
                      {req.user?.displayName || req.user?.name || 'Traveler'}
                    </Typography>
                    <div className="flex gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => void approveJoinMutation.mutateAsync(req._id)}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void rejectJoinMutation.mutateAsync(req._id)}
                      >
                        Decline
                      </Button>
                    </div>
                  </Card>
                ))}
              </GlassCard>
            ) : null}
          </div>

          <GlassCard padding="lg" className="space-y-4 lg:col-span-5">
            <div className="flex items-start gap-3">
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                style={{
                  backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                  color: 'var(--token-semantic-colors-interaction-primary-default)',
                }}
              >
                <AppIcon name="user-plus" size={18} />
              </span>
              <div>
                <Typography variant="subtitle" weight="bold" color="textPrimary">
                  Invite your crew
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  Share a code or link to bring people into this trip.
                </Typography>
              </div>
            </div>
            {inviteCodeStr ? (
              <>
                <div
                  className="rounded-xl border p-4 text-center font-mono text-2xl font-extrabold tracking-widest"
                  style={{
                    backgroundColor: 'var(--token-semantic-colors-surface-elevated)',
                    borderColor: 'var(--token-semantic-colors-border-default)',
                    color: 'var(--token-semantic-colors-interaction-primary-default)',
                  }}
                >
                  {inviteCodeStr}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => void handleCopyInvite()}
                    leftIcon={<AppIcon name="copy" size={14} />}
                  >
                    Copy Code
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full"
                    onClick={() => void handleShareInvite()}
                    leftIcon={<AppIcon name="share-2" size={14} />}
                  >
                    Share Link
                  </Button>
                </div>
                {isAdmin ? (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      loading={generateInviteMutation.isPending}
                      onClick={() => void generateInviteMutation.mutateAsync({ tripId })}
                    >
                      Regenerate Code
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      className="w-full"
                      loading={revokeInviteMutation.isPending}
                      onClick={() =>
                        showConfirmDialog({
                          title: 'Revoke Invite Code?',
                          message: 'Existing members stay in the trip, but this code will stop working immediately.',
                          confirmLabel: 'Revoke Code',
                          destructive: true,
                          onConfirm: () => {
                            void revokeInviteMutation.mutateAsync(tripId);
                          },
                        })
                      }
                    >
                      Revoke Invite
                    </Button>
                  </div>
                ) : null}
              </>
            ) : (
              <Button
                variant="primary"
                size="md"
                fullWidth
                loading={generateInviteMutation.isPending}
                onClick={() => void generateInviteMutation.mutateAsync({ tripId })}
              >
                Generate Invite Code
              </Button>
            )}
          </GlassCard>
        </div>
      ) : null}

      {activeTab === 'Settle' ? (
        <GlassCard padding="lg" className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                style={{
                  backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                  color: 'var(--token-semantic-colors-interaction-primary-default)',
                }}
              >
                <AppIcon name="arrow-left-right" size={18} />
              </span>
              <div className="min-w-0">
                <Typography variant="subtitle" weight="bold" color="textPrimary">
                  Settle up
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  {pendingSettlementsCount} transfer
                  {pendingSettlementsCount === 1 ? '' : 's'} left to settle this trip.
                </Typography>
                {settlementData?.settlement?.isStale ? (
                  <div className="mt-2">
                    <Badge variant="warning" label="Balances need recalculation" />
                  </div>
                ) : null}
              </div>
            </div>

            <div className="rounded-2xl border px-4 py-3 sm:min-w-48 sm:text-right"
              style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
            >
              <Typography variant="caption" color="textSecondary">
                TOTAL TO SETTLE
              </Typography>
              <Typography variant="h3" weight="bold" color="primary">
                {formatCurrency(pendingSettlementAmount, baseCurrency)}
              </Typography>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:justify-end"
            style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
          >
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              loading={calcSettlementMutation.isPending}
              onClick={() => void calcSettlementMutation.mutateAsync(tripId)}
            >
              Recalculate
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => router.push(`/settlements/${tripId}`)}
              leftIcon={<AppIcon name="arrow-up-right" size={15} />}
            >
              Open Settlement Hub
            </Button>
          </div>

          {settlementLoading && !settlementData ? (
            <Skeleton height={160} />
          ) : settlementError ? (
            <RetryErrorState
              title="Could not load settlements"
              message={
                settlementErrObj instanceof Error
                  ? settlementErrObj.message
                  : 'Unable to fetch settlement plan.'
              }
              onRetry={() => void refetchSettlement()}
            />
          ) : settlementTransactions.length === 0 ? (
            <EmptyState
              icon="check-circle"
              title="All balances settled"
              description="No pending transfers exist for this trip right now."
            />
          ) : (
            <div className="space-y-3">
              {settlementTransactions.map((tx) => {
                const normalizedStatus = String(tx.status || 'pending').toLowerCase();
                const payerName = tx.fromName || tx.fromUserName || getParticipantName(tx.from);
                const recipientName =
                  tx.toName || tx.toUserName || getParticipantName(tx.to);
                return (
                  <Card
                    key={tx._id || tx.id}
                    variant="outlined"
                    padding="md"
                    className="flex flex-col gap-4 transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar fallback={getInitials(payerName)} size="sm" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Typography variant="bodySm" weight="semibold" color="textPrimary">
                            {payerName}
                          </Typography>
                          <AppIcon
                            name="arrow-right"
                            size={14}
                            color="var(--token-semantic-colors-text-tertiary)"
                          />
                          <Typography variant="bodySm" weight="semibold" color="textPrimary">
                            {recipientName}
                          </Typography>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <Badge
                            variant={settlementStatusVariant(normalizedStatus)}
                            label={
                              normalizedStatus.charAt(0).toUpperCase() +
                              normalizedStatus.slice(1)
                            }
                          />
                          <Typography variant="caption" color="textSecondary">
                            Settlement transfer
                          </Typography>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-t pt-3 sm:block sm:border-t-0 sm:pt-0 sm:text-right">
                      <Typography variant="caption" color="textSecondary" className="sm:hidden">
                        Amount
                      </Typography>
                      <Typography variant="h3" weight="bold" color="primary" className="tabular-nums">
                        {formatCurrency(
                          tx.amountBase ?? tx.amount ?? 0,
                          tx.baseCurrency || baseCurrency,
                        )}
                      </Typography>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </GlassCard>
      ) : null}

      {activeTab === 'Explore' ? (
        <GlassCard padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Local Stays, Cafes &amp; Verified Experiences
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Browse vetted TripSplit local partners near {trip.destination || stops[0]?.name || 'your route'}.
              </Typography>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                router.push(
                  trip.destination || stops[0]?.name
                    ? `/discover?q=${encodeURIComponent(trip.destination || stops[0]?.name || '')}`
                    : '/discover',
                )
              }
            >
              Browse Local Directory
            </Button>
          </div>
        </GlassCard>
      ) : null}

      {/* Add Member Modal */}
      <Modal
        isOpen={addMemberModal}
        onClose={() => setAddMemberModal(false)}
        title="Add Member to Trip"
        size="md"
      >
        <div className="space-y-4">
          <Input
            label="Search users by name or email"
            placeholder="Start typing..."
            value={memberQuery}
            onChangeText={setMemberQuery}
          />
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {searchedUsers.map((u) => {
              const uid = u._id || u.id || '';
              const alreadyAdded = members.some((m) => m.userId === uid);
              return (
                <Card
                  key={uid}
                  variant="outlined"
                  padding="sm"
                  className="flex items-center justify-between gap-2"
                >
                  <div>
                    <Typography variant="bodySm" weight="semibold" color="textPrimary">
                      {u.displayName || u.name}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {u.email || ''}
                    </Typography>
                  </div>
                  <Button
                    variant={alreadyAdded ? 'outline' : 'primary'}
                    size="sm"
                    disabled={alreadyAdded || addMemberMutation.isPending}
                    onClick={() =>
                      uid &&
                      void addMemberMutation
                        .mutateAsync({ tripId, userId: uid })
                        .then(() => setAddMemberModal(false))
                    }
                  >
                    {alreadyAdded ? 'Joined' : 'Add'}
                  </Button>
                </Card>
              );
            })}
          </div>
        </div>
      </Modal>
    </div>
  );
}
