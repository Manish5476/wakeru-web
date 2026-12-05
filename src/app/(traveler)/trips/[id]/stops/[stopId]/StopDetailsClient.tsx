'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LeafletMap } from '@/components/map/LeafletMap';
import {
  useInfiniteStopExpenses,
  useStopExpenseSummary,
} from '@/hooks/useExpenses';
import {
  useDeleteStop,
  useTrip,
  useUpdateStopRate,
} from '@/hooks/useTrips';
import { formatCurrency, formatDateRange } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { IStop } from '@/types/trip.types';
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
import { Typography } from '@/design-system/components/Typography';

export function StopDetailsClient({
  tripId,
  stopId,
}: {
  tripId: string;
  stopId: string;
}) {
  const router = useRouter();
  const { data: trip, isLoading: loadingTrip } = useTrip(tripId);
  const {
    data: expensesData,
    isLoading: loadingExpenses,
    isError,
    error,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteStopExpenses(stopId);
  const { data: stopSummary } = useStopExpenseSummary(stopId);
  const updateRateMutation = useUpdateStopRate();
  const deleteStopMutation = useDeleteStop();

  const stop: IStop | undefined = useMemo(
    () => trip?.stops?.find((s) => (s._id || s.id) === stopId),
    [stopId, trip?.stops],
  );

  const [rateInput, setRateInput] = useState('');

  const expenses = useMemo(
    () => expensesData?.pages.flatMap((p) => p?.expenses ?? p?.items ?? []) ?? [],
    [expensesData],
  );

  const baseCurrency = trip?.baseCurrency || 'INR';
  const localCurrency = stop?.currency || baseCurrency;
  const activeRate = stop?.currentExchangeRate ?? 1;

  const totalSpentLocal =
    stop?.totalSpentLocal ??
    expenses.reduce((sum, e) => sum + (e.amountLocal ?? e.amount ?? 0), 0);
  const totalSpentBase =
    stop?.totalSpentBase ??
    expenses.reduce((sum, e) => sum + (e.amountBase ?? e.amount ?? 0), 0);
  const budgetCap = stop?.budget ?? 0;

  const handleUpdateRate = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(rateInput);
    if (!Number.isFinite(num) || num <= 0) {
      showToast.warning('Invalid Rate', 'Enter a positive exchange rate.');
      return;
    }
    try {
      await updateRateMutation.mutateAsync({
        tripId,
        stopId,
        data: { currentExchangeRate: num },
      });
      setRateInput('');
    } catch (err) {
      showToast.fromError(err, 'Failed to Update Rate');
    }
  };

  const handleDeleteStop = () => {
    const linkedCount = stop?.expenseCount ?? expenses.length;
    if (linkedCount > 0) {
      showToast.warning(
        'Cannot Delete Stop',
        `This stop has ${linkedCount} logged expense(s). Move or delete those expenses first.`,
      );
      return;
    }
    showConfirmDialog({
      title: 'Delete Stop',
      message: 'Remove this destination stop from the trip itinerary?',
      confirmLabel: 'Delete Stop',
      destructive: true,
      onConfirm: () => {
        void deleteStopMutation
          .mutateAsync({ tripId, stopId })
          .then(() => router.replace(`/trips/${tripId}`));
      },
    });
  };

  if (loadingTrip && !stop) {
    return (
      <div className="space-y-4">
        <Skeleton height={48} />
        <Skeleton height={180} />
        <Skeleton height={220} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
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
            <div className="flex items-center gap-2">
              <span className="text-2xl">{stop?.emoji || '📍'}</span>
              <Typography variant="h1" weight="bold" color="textPrimary">
                {stop?.name || 'Stop Details'}
              </Typography>
              <Badge variant="neutral" label={localCurrency} />
            </div>
            <Typography variant="caption" color="textSecondary">
              {stop?.country ? `${stop.country} · ` : ''}
              {formatDateRange(stop?.startDate, stop?.endDate)}
            </Typography>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              router.push(`/trips/${tripId}/stops/edit?stopId=${stopId}`)
            }
            leftIcon={<AppIcon name="edit" size={16} />}
          >
            Edit Stop
          </Button>
          <Button
            variant="danger"
            size="sm"
            loading={deleteStopMutation.isPending}
            onClick={handleDeleteStop}
            leftIcon={<AppIcon name="trash-2" size={16} />}
          >
            Delete
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              router.push(`/trips/${tripId}/expenses/add?stopId=${stopId}`)
            }
            leftIcon={<AppIcon name="plus" size={16} />}
          >
            Add Expense
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-5">
          <GlassCard padding="lg" className="space-y-4">
            <Typography variant="subtitle" weight="bold" color="textPrimary">
              Stop Financial Summary
            </Typography>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Typography variant="caption" color="textTertiary">
                  LOCAL SPENT
                </Typography>
                <Typography variant="h3" weight="bold" color="textPrimary">
                  {formatCurrency(totalSpentLocal, localCurrency)}
                </Typography>
              </div>
              <div>
                <Typography variant="caption" color="textTertiary">
                  BASE EQUIVALENT
                </Typography>
                <Typography variant="h3" weight="bold" color="primary">
                  {formatCurrency(totalSpentBase, baseCurrency)}
                </Typography>
              </div>
            </div>

            {budgetCap > 0 ? (
              <ProgressBar
                progress={totalSpentLocal / budgetCap}
                showLabel
                label={`Stop budget: ${formatCurrency(budgetCap, localCurrency)}`}
              />
            ) : null}

            {localCurrency !== baseCurrency ? (
              <form
                onSubmit={(e) => void handleUpdateRate(e)}
                className="pt-3 border-t space-y-2"
                style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
              >
                <Typography variant="caption" color="textSecondary">
                  Active FX rate: 1 {localCurrency} = {activeRate} {baseCurrency}
                </Typography>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    step="0.0001"
                    placeholder={String(activeRate)}
                    value={rateInput}
                    onChangeText={setRateInput}
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    loading={updateRateMutation.isPending}
                  >
                    Update Rate
                  </Button>
                </div>
              </form>
            ) : null}
          </GlassCard>

          {typeof stop?.location?.lat === 'number' &&
          typeof stop?.location?.lng === 'number' ? (
            <Card variant="outlined" padding="md" className="space-y-3">
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Location Map
              </Typography>
              <LeafletMap
                height={220}
                initialRegion={{
                  latitude: stop.location.lat,
                  longitude: stop.location.lng,
                }}
                markers={[
                  {
                    id: stopId,
                    latitude: stop.location.lat,
                    longitude: stop.location.lng,
                    name: stop.name,
                    emoji: stop.emoji || '📍',
                    type: 'stop',
                  },
                ]}
              />
              {stop.location.formattedAddress ? (
                <Typography variant="caption" color="textSecondary">
                  {stop.location.formattedAddress}
                </Typography>
              ) : null}
            </Card>
          ) : null}

          {stopSummary?.categoryBreakdown ? (
            <Card variant="outlined" padding="md" className="space-y-2.5">
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Category Breakdown
              </Typography>
              {Object.entries(stopSummary.categoryBreakdown).map(([cat, amt]) => (
                <div key={cat} className="flex justify-between text-xs">
                  <Typography variant="caption" color="textSecondary">
                    {cat}
                  </Typography>
                  <Typography variant="caption" weight="bold" color="textPrimary">
                    {formatCurrency(Number(amt) || 0, baseCurrency)}
                  </Typography>
                </div>
              ))}
            </Card>
          ) : null}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <Typography variant="h3" weight="bold" color="textPrimary">
            Stop Expenses ({expenses.length})
          </Typography>

          {loadingExpenses ? (
            <div className="space-y-3">
              <Skeleton height={86} />
              <Skeleton height={86} />
            </div>
          ) : isError ? (
            <RetryErrorState
              title="Unable to load stop expenses"
              message={
                error instanceof Error
                  ? error.message
                  : 'Check your connection and retry.'
              }
              onRetry={() => void refetch()}
            />
          ) : expenses.length === 0 ? (
            <EmptyState
              icon="receipt"
              title="No expenses at this stop yet"
              description="Log your first meal, stay, or transport bill for this destination."
              actionLabel="Add Stop Expense"
              onAction={() =>
                router.push(`/trips/${tripId}/expenses/add?stopId=${stopId}`)
              }
            />
          ) : (
            <div className="space-y-3">
              {expenses.map((exp) => (
                <ExpenseCard
                  key={exp._id || exp.id}
                  expense={exp}
                  onClick={() =>
                    router.push(`/expenses/${exp._id || exp.id}`)
                  }
                />
              ))}

              {hasNextPage ? (
                <div className="flex justify-center pt-2">
                  <Button
                    variant="outline"
                    size="md"
                    loading={isFetchingNextPage}
                    onClick={() => void fetchNextPage()}
                  >
                    Load More
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
