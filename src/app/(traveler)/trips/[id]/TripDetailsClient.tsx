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
import {
  useAddChecklistItem,
  useToggleChecklistItem,
  useTravelPlan,
} from '@/hooks/useTravelPlan';
import {
  useAddTripMember,
  useArchiveTrip,
  useGenerateInvite,
  useTrip,
  useUnarchiveTrip,
} from '@/hooks/useTrips';
import { useSearchUsers } from '@/hooks/useUsers';
import { useDebounce } from '@/hooks/useDebounce';
import { formatCurrency, formatDateRange } from '@/lib/formatters';
import { copyToClipboard, shareContent } from '@/lib/share';
import { getTripCoverImage } from '@/lib/tripImage';
import { isUserTripAdmin } from '@/lib/tripPermissions';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { IChecklistItem, IItineraryDay } from '@/types/travelPlan.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { ExpenseCard } from '@/design-system/components/ExpenseCard';
import {
  EmptyState,
  ProgressBar,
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

export function TripDetailsClient({ tripId }: { tripId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TripTabId>('Overview');
  const [addMemberModal, setAddMemberModal] = useState(false);
  const [memberQuery, setMemberQuery] = useState('');
  const debouncedQuery = useDebounce(memberQuery, 300);

  const [newChecklistText, setNewChecklistText] = useState('');

  const {
    data: trip,
    isLoading,
    isError,
    error,
    refetch,
  } = useTrip(tripId);
  const { data: expensesData } = useInfiniteTripExpenses(tripId);
  const { data: settlementData } = useSettlement(tripId);
  const { data: travelPlan } = useTravelPlan(tripId);
  const { data: searchedUsers = [] } = useSearchUsers(debouncedQuery);

  const isAdmin = useMemo(() => isUserTripAdmin(trip, user), [trip, user]);
  const { data: joinRequests = [] } = usePendingJoinRequests(tripId, isAdmin);

  const archiveMutation = useArchiveTrip();
  const unarchiveMutation = useUnarchiveTrip();
  const generateInviteMutation = useGenerateInvite();
  const addMemberMutation = useAddTripMember();
  const approveJoinMutation = useApproveJoinRequest(tripId);
  const rejectJoinMutation = useRejectJoinRequest(tripId);
  const calcSettlementMutation = useCalculateSettlement();
  const addChecklistMutation = useAddChecklistItem(tripId);
  const toggleChecklistMutation = useToggleChecklistItem(tripId);

  const expenses = useMemo(
    () => expensesData?.pages.flatMap((p) => p?.expenses ?? p?.items ?? []) ?? [],
    [expensesData],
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
  const totalSpent = trip.totalSpentBase ?? 0;
  const totalBudget = trip.totalBudget ?? trip.budget ?? 0;
  const inviteCodeStr =
    typeof trip.inviteCode === 'string'
      ? trip.inviteCode
      : trip.inviteCode?.code || '';
  const stops = trip.stops ?? [];
  const members = trip.members ?? [];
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
  const pendingSettlementsCount = settlementTransactions.filter(
    (t) => t.status !== 'confirmed',
  ).length;

  const itineraryDays: IItineraryDay[] = travelPlan?.itinerary ?? [];
  const checklist: IChecklistItem[] = travelPlan?.checklist ?? [];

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

  const handleAddChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistText.trim()) return;
    try {
      await addChecklistMutation.mutateAsync({
        item: newChecklistText.trim(),
        checked: false,
      });
      setNewChecklistText('');
    } catch (err) {
      showToast.fromError(err, 'Failed to Add Checklist Item');
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <GlassCard padding="none" className="overflow-hidden">
        <div className="relative h-48 sm:h-56 w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getTripCoverImage(trip)}
            alt={trip.title}
            className="h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 flex flex-col justify-between p-4 sm:p-6"
            style={{
              background:
                'linear-gradient(to top, var(--token-semantic-colors-surface-scrim), transparent)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => router.push('/trips')}
                leftIcon={<AppIcon name="arrow-left" size={16} />}
              >
                Trips
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => router.push(`/trips/${tripId}/settings`)}
                  leftIcon={<AppIcon name="settings" size={16} />}
                >
                  Settings
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleArchiveToggle}
                >
                  {trip.isArchived ? 'Restore' : 'Archive'}
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={trip.status === 'active' ? 'success' : 'neutral'}
                    label={trip.status || 'planning'}
                  />
                  <Badge variant="neutral" label={baseCurrency} />
                </div>
                <Typography variant="h1" weight="bold" color="textInverse">
                  {trip.title}
                </Typography>
                <Typography variant="caption" color="textInverse">
                  {formatDateRange(trip.startDate, trip.endDate)}
                </Typography>
              </div>

              {avatars.length > 0 ? <AvatarGroup urls={avatars} max={5} size="sm" /> : null}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Deep-Link Subviews Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="primary"
          size="sm"
          onClick={() => router.push(`/trips/${tripId}/expenses/add`)}
          leftIcon={<AppIcon name="plus" size={16} />}
        >
          Add Expense
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/trips/${tripId}/map`)}
          leftIcon={<AppIcon name="map" size={16} />}
        >
          Route Map
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/settlements/${tripId}`)}
          leftIcon={<AppIcon name="check-circle" size={16} />}
        >
          Settle Up ({pendingSettlementsCount})
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/trips/${tripId}/analytics`)}
          leftIcon={<AppIcon name="bar-chart-2" size={16} />}
        >
          Analytics
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/trips/${tripId}/insights`)}
          leftIcon={<AppIcon name="sparkles" size={16} />}
        >
          Insights
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/trips/${tripId}/leaderboard`)}
          leftIcon={<AppIcon name="award" size={16} />}
        >
          Leaderboard
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/trips/${tripId}/story`)}
        >
          Story
        </Button>
        <Button
          variant="outline"
          size="sm"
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
        variant="pill"
        size="sm"
        ariaLabel="Trip workspace sections"
      />

      {activeTab === 'Overview' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card variant="outlined" padding="md">
              <Typography variant="caption" color="textTertiary">
                TOTAL SPENT
              </Typography>
              <Typography variant="h3" weight="bold" color="textPrimary">
                {formatCurrency(totalSpent, baseCurrency)}
              </Typography>
            </Card>
            <Card variant="outlined" padding="md">
              <Typography variant="caption" color="textTertiary">
                BUDGET
              </Typography>
              <Typography variant="h3" weight="bold" color="textPrimary">
                {totalBudget > 0
                  ? formatCurrency(totalBudget, baseCurrency)
                  : 'No Limit'}
              </Typography>
            </Card>
            <Card variant="outlined" padding="md">
              <Typography variant="caption" color="textTertiary">
                STOPS
              </Typography>
              <Typography variant="h3" weight="bold" color="textPrimary">
                {stops.length}
              </Typography>
            </Card>
            <Card variant="outlined" padding="md">
              <Typography variant="caption" color="textTertiary">
                CREW MEMBERS
              </Typography>
              <Typography variant="h3" weight="bold" color="textPrimary">
                {members.length}
              </Typography>
            </Card>
          </div>

          {totalBudget > 0 ? (
            <GlassCard padding="md" className="space-y-2">
              <Typography variant="bodySm" weight="semibold" color="textPrimary">
                Budget Utilization
              </Typography>
              <ProgressBar
                progress={totalSpent / totalBudget}
                showLabel
                variant={totalSpent > totalBudget ? 'danger' : 'accent'}
              />
            </GlassCard>
          ) : null}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <GlassCard padding="lg" className="space-y-3">
              <div className="flex items-center justify-between">
                <Typography variant="subtitle" weight="bold" color="textPrimary">
                  Recent Expenses
                </Typography>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push(`/trips/${tripId}/expenses`)}
                >
                  View All
                </Button>
              </div>
              {expenses.length === 0 ? (
                <EmptyState
                  icon="receipt"
                  title="No expenses logged yet"
                  description="Record shared costs and let TripSplit handle conversions."
                  actionLabel="Add Expense"
                  onAction={() => router.push(`/trips/${tripId}/expenses/add`)}
                />
              ) : (
                <div className="space-y-2.5">
                  {expenses.slice(0, 4).map((exp) => (
                    <ExpenseCard
                      key={exp._id || exp.id}
                      expense={exp}
                      onClick={() =>
                        router.push(`/expenses/${exp._id || exp.id}`)
                      }
                    />
                  ))}
                </div>
              )}
            </GlassCard>

            <GlassCard padding="lg" className="space-y-3">
              <div className="flex items-center justify-between">
                <Typography variant="subtitle" weight="bold" color="textPrimary">
                  Destination Stops
                </Typography>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push(`/trips/${tripId}/stops/add`)}
                >
                  Add Stop
                </Button>
              </div>
              {stops.length === 0 ? (
                <EmptyState
                  icon="map-pin"
                  title="No itinerary stops yet"
                  description="Pin cities and hotels to track regional budgets and FX rates."
                  actionLabel="Add First Stop"
                  onAction={() => router.push(`/trips/${tripId}/stops/add`)}
                />
              ) : (
                <div className="space-y-2.5">
                  {stops.slice(0, 4).map((stop) => (
                    <Card
                      key={stop._id || stop.id}
                      variant="outlined"
                      padding="sm"
                      interactive
                      onPress={() =>
                        router.push(
                          `/trips/${tripId}/stops/${stop._id || stop.id}`,
                        )
                      }
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-lg">{stop.emoji || '📍'}</span>
                        <div className="min-w-0">
                          <Typography variant="bodySm" weight="bold" color="textPrimary" truncate>
                            {stop.name}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            {stop.currency || baseCurrency}
                          </Typography>
                        </div>
                      </div>
                      <Typography variant="bodySm" weight="bold" color="textPrimary">
                        {formatCurrency(stop.totalSpentBase ?? 0, baseCurrency)}
                      </Typography>
                    </Card>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      ) : null}

      {activeTab === 'Planner' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <GlassCard padding="lg" className="lg:col-span-7 space-y-4">
            <Typography variant="subtitle" weight="bold" color="textPrimary">
              Day-by-Day Itinerary ({itineraryDays.length} days)
            </Typography>
            {itineraryDays.length === 0 ? (
              <EmptyState
                icon="calendar"
                title="No itinerary schedule yet"
                description="Organize flights, check-ins, and activities per day."
              />
            ) : (
              <div className="space-y-3">
                {itineraryDays.map((day, idx) => (
                  <Card key={day._id || day.date || idx} variant="outlined" padding="md" className="space-y-2">
                    <Typography variant="bodySm" weight="bold" color="textPrimary">
                      Day {day.dayNumber ?? idx + 1}{' '}
                      {day.theme || day.destination
                        ? `· ${day.theme || day.destination}`
                        : ''}
                    </Typography>
                    {(day.activities ?? []).map((act, aIdx) => (
                      <div key={act._id || aIdx} className="flex justify-between text-xs">
                        <Typography variant="caption" color="textSecondary">
                          {act.time ? `${act.time} · ` : ''}
                          {act.activity}
                        </Typography>
                        {act.cost ? (
                          <Typography variant="caption" weight="bold" color="textPrimary">
                            {formatCurrency(act.cost, act.currency || baseCurrency)}
                          </Typography>
                        ) : null}
                      </div>
                    ))}
                  </Card>
                ))}
              </div>
            )}
          </GlassCard>

          <GlassCard padding="lg" className="lg:col-span-5 space-y-4">
            <Typography variant="subtitle" weight="bold" color="textPrimary">
              Trip Packing &amp; Prep Checklist ({checklist.length})
            </Typography>
            <form onSubmit={(e) => void handleAddChecklist(e)} className="flex gap-2">
              <Input
                placeholder="Add checklist item..."
                value={newChecklistText}
                onChangeText={setNewChecklistText}
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={addChecklistMutation.isPending}
              >
                Add
              </Button>
            </form>
            <div className="space-y-2">
              {checklist.map((item) => {
                const cid = item._id || item.id || '';
                return (
                  <button
                    key={cid || item.item}
                    type="button"
                    onClick={() => cid && void toggleChecklistMutation.mutateAsync(cid)}
                    className="w-full flex items-center gap-2.5 rounded-xl border p-2.5 text-left cursor-pointer"
                    style={{ borderColor: 'var(--token-semantic-colors-border-default)' }}
                  >
                    <AppIcon
                      name={item.checked ? 'check-circle' : 'circle-dot'}
                      size={16}
                      color={
                        item.checked
                          ? 'var(--token-semantic-colors-feedback-success)'
                          : 'var(--token-semantic-colors-text-tertiary)'
                      }
                    />
                    <Typography
                      variant="bodySm"
                      color={item.checked ? 'textTertiary' : 'textPrimary'}
                    >
                      {item.item}
                    </Typography>
                  </button>
                );
              })}
            </div>
          </GlassCard>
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

          {expenses.length === 0 ? (
            <EmptyState
              icon="receipt"
              title="No expenses yet"
              description="Add shared trip bills to split cleanly among your crew."
              actionLabel="Add First Expense"
              onAction={() => router.push(`/trips/${tripId}/expenses/add`)}
            />
          ) : (
            <div className="space-y-3">
              {expenses.map((exp) => (
                <ExpenseCard
                  key={exp._id || exp.id}
                  expense={exp}
                  onClick={() => router.push(`/expenses/${exp._id || exp.id}`)}
                />
              ))}
            </div>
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {stops.map((stop, idx) => (
                <Card
                  key={stop._id || stop.id || idx}
                  variant="outlined"
                  padding="md"
                  interactive
                  onPress={() =>
                    router.push(
                      `/trips/${tripId}/stops/${stop._id || stop.id}`,
                    )
                  }
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl">{stop.emoji || '📍'}</span>
                    <div className="min-w-0">
                      <Typography variant="subtitle" weight="bold" color="textPrimary" truncate>
                        {idx + 1}. {stop.name}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {stop.country || stop.currency || baseCurrency}
                      </Typography>
                    </div>
                  </div>
                  <Typography variant="bodySm" weight="bold" color="primary">
                    {formatCurrency(stop.totalSpentBase ?? 0, baseCurrency)}
                  </Typography>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {activeTab === 'Members' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Crew Members ({members.length})
              </Typography>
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

            <div className="space-y-2.5">
              {members.map((m) => (
                <Card
                  key={m.userId || m.id}
                  variant="outlined"
                  padding="md"
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      url={m.photoURL || m.avatar || m.avatarUrl}
                      fallback={(m.displayName || m.name || '?').charAt(0)}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <Typography variant="bodySm" weight="bold" color="textPrimary" truncate>
                        {m.displayName || m.name || 'Member'}
                      </Typography>
                      <Typography variant="caption" color="textSecondary" truncate>
                        {m.email || ''}
                      </Typography>
                    </div>
                  </div>
                  <Badge variant="neutral" label={m.role} />
                </Card>
              ))}
            </div>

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

          <GlassCard padding="lg" className="lg:col-span-5 space-y-4">
            <Typography variant="subtitle" weight="bold" color="textPrimary">
              Trip Invite Code
            </Typography>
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
                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleCopyInvite()}
                    leftIcon={<AppIcon name="copy" size={14} />}
                  >
                    Copy Code
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => void handleShareInvite()}
                    leftIcon={<AppIcon name="share-2" size={14} />}
                  >
                    Share Link
                  </Button>
                </div>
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
        <GlassCard padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Simplified Settlements
              </Typography>
              <Typography variant="caption" color="textSecondary">
                {pendingSettlementsCount} transfer
                {pendingSettlementsCount === 1 ? '' : 's'} needed to settle this trip cleanly
              </Typography>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                loading={calcSettlementMutation.isPending}
                onClick={() => void calcSettlementMutation.mutateAsync(tripId)}
              >
                Recalculate
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => router.push(`/settlements/${tripId}`)}
              >
                Open Full Settlement Hub
              </Button>
            </div>
          </div>

          {settlementTransactions.length === 0 ? (
            <EmptyState
              icon="check-circle"
              title="All balances settled"
              description="No pending transfers exist for this trip right now."
            />
          ) : (
            <div className="space-y-2.5">
              {settlementTransactions.map((tx) => (
                <Card key={tx._id} variant="outlined" padding="md" className="flex items-center justify-between gap-3">
                  <div>
                    <Typography variant="bodySm" weight="semibold" color="textPrimary">
                      {getParticipantName(tx.from)} pays{' '}
                      {getParticipantName(tx.to)}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Status: {tx.status}
                    </Typography>
                  </div>
                  <Typography variant="bodySm" weight="bold" color="primary">
                    {formatCurrency(tx.amount, baseCurrency)}
                  </Typography>
                </Card>
              ))}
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
