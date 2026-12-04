'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LeafletMap,
  type LeafletMarker,
  type LeafletPolyline,
} from '@/components/map/LeafletMap';
import { useInfiniteTripExpenses } from '@/hooks/useExpenses';
import { useTrip } from '@/hooks/useTrips';
import { formatCurrency } from '@/lib/formatters';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Skeleton } from '@/design-system/components/Feedback';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

const FILTER_TABS = [
  { key: 'all', label: 'Stops & Expenses' },
  { key: 'stops', label: 'Stops Only' },
  { key: 'food', label: 'Food' },
  { key: 'stay', label: 'Stays' },
  { key: 'transport', label: 'Transport' },
  { key: 'activity', label: 'Activities' },
];

export function TripMapClient({ tripId }: { tripId: string }) {
  const router = useRouter();
  const [filter, setFilter] = useState('all');
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);

  const { data: trip, isLoading } = useTrip(tripId);
  const { data: expensesData } = useInfiniteTripExpenses(tripId);

  const baseCurrency = trip?.baseCurrency || 'INR';

  const expenses = useMemo(
    () => expensesData?.pages.flatMap((p) => p?.expenses ?? p?.items ?? []) ?? [],
    [expensesData],
  );

  const stopMarkers = useMemo<LeafletMarker[]>(() => {
    return (trip?.stops ?? [])
      .filter(
        (s) =>
          typeof s.location?.lat === 'number' &&
          typeof s.location?.lng === 'number',
      )
      .map((s) => ({
        id: `stop-${s._id || s.id}`,
        latitude: s.location!.lat,
        longitude: s.location!.lng,
        name: s.name,
        emoji: s.emoji || '📍',
        type: 'stop',
        subtitle: s.location?.formattedAddress || s.country || '',
        isHighlighted: selectedMarkerId === `stop-${s._id || s.id}`,
      }));
  }, [selectedMarkerId, trip?.stops]);

  const expenseMarkers = useMemo<LeafletMarker[]>(() => {
    if (filter === 'stops') return [];
    return expenses
      .filter((e) => {
        const hasCoords =
          typeof (e.location?.latitude ?? e.location?.lat) === 'number' &&
          typeof (e.location?.longitude ?? e.location?.lng) === 'number';
        if (!hasCoords) return false;
        if (filter !== 'all' && e.category !== filter) return false;
        return true;
      })
      .map((e) => {
        const lat = (e.location?.latitude ?? e.location?.lat)!;
        const lng = (e.location?.longitude ?? e.location?.lng)!;
        const amt = e.amountBase ?? e.amount ?? 0;
        return {
          id: `exp-${e._id || e.id}`,
          latitude: lat,
          longitude: lng,
          name: e.title,
          amount: amt,
          category: e.category,
          type: 'expense',
          subtitle: `${formatCurrency(amt, baseCurrency)} · ${e.category}`,
          isHighlighted: selectedMarkerId === `exp-${e._id || e.id}`,
        };
      });
  }, [baseCurrency, expenses, filter, selectedMarkerId]);

  const polylines = useMemo<LeafletPolyline[]>(
    () =>
      stopMarkers.map((m) => ({
        latitude: m.latitude,
        longitude: m.longitude,
      })),
    [stopMarkers],
  );

  const allMarkers = useMemo(
    () => [...stopMarkers, ...expenseMarkers],
    [expenseMarkers, stopMarkers],
  );

  if (isLoading && !trip) {
    return (
      <div className="space-y-4">
        <Skeleton height={48} />
        <Skeleton height={440} />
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
            <Typography variant="h1" weight="bold" color="textPrimary">
              {trip?.title ? `${trip.title} · Map` : 'Trip Route Map'}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {stopMarkers.length} pinned stop{stopMarkers.length === 1 ? '' : 's'} ·{' '}
              {expenseMarkers.length} geocoded expense{expenseMarkers.length === 1 ? '' : 's'}
            </Typography>
          </div>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => router.push(`/trips/${tripId}/stops/add`)}
          leftIcon={<AppIcon name="plus" size={16} />}
        >
          Add Stop
        </Button>
      </div>

      <ScrollableTabs
        tabs={FILTER_TABS}
        activeKey={filter}
        onChange={setFilter}
        variant="pill"
        size="sm"
        ariaLabel="Filter map pins"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8">
          <Card variant="outlined" padding="sm">
            <LeafletMap
              height={460}
              markers={allMarkers}
              polylines={polylines}
              onMarkerPress={(id) => setSelectedMarkerId(id)}
              autoFitOnUpdate
            />
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-3">
          <Typography variant="subtitle" weight="bold" color="textPrimary">
            Pinned Waypoints ({allMarkers.length})
          </Typography>
          {allMarkers.length === 0 ? (
            <Card variant="outlined" padding="md">
              <Typography variant="bodySm" color="textSecondary">
                Pin stops or log geocoded expenses to plot waypoints on the map.
              </Typography>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {allMarkers.map((m) => (
                <Card
                  key={m.id}
                  variant="outlined"
                  padding="sm"
                  interactive
                  onPress={() => {
                    setSelectedMarkerId(m.id);
                    if (m.id.startsWith('stop-')) {
                      router.push(
                        `/trips/${tripId}/stops/${m.id.replace('stop-', '')}`,
                      );
                    } else if (m.id.startsWith('exp-')) {
                      router.push(`/expenses/${m.id.replace('exp-', '')}`);
                    }
                  }}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <Typography variant="bodySm" weight="semibold" color="textPrimary" truncate>
                      {m.emoji ? `${m.emoji} ` : ''}
                      {m.name}
                    </Typography>
                    {m.subtitle ? (
                      <Typography variant="caption" color="textSecondary" truncate>
                        {m.subtitle}
                      </Typography>
                    ) : null}
                  </div>
                  <Badge
                    variant={m.type === 'stop' ? 'info' : 'neutral'}
                    label={m.type === 'stop' ? 'Stop' : 'Expense'}
                  />
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
