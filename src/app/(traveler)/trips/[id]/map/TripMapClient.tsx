'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LeafletMap,
  type LeafletMarker,
  type LeafletPolyline,
} from '@/components/map/LeafletMap';
import { BackgroundPattern } from '@/components/background-patterns';
import { useInfiniteTripExpenses } from '@/hooks/useExpenses';
import { useTrip, useTripMembers } from '@/hooks/useTrips';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { copyToClipboard } from '@/lib/share';
import { useThemeStore } from '@/stores/theme.store';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Skeleton } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { PageHeroBanner } from '@/design-system/components/PageHeroBanner';
import { AvatarGroup } from '@/design-system/components/Primitives';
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

interface WaypointFeedItem {
  marker: LeafletMarker;
  kind: 'stop' | 'expense';
  detailLine: string;
  metaRight: string;
  targetHref: string;
}

export function TripMapClient({ tripId }: { tripId: string }) {
  const router = useRouter();
  const isDark = useThemeStore((s) => s.isDark);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);

  const { data: trip, isLoading } = useTrip(tripId);
  const { data: membersPayload } = useTripMembers(tripId);
  const { data: expensesData } = useInfiniteTripExpenses(tripId);

  const baseCurrency = trip?.baseCurrency || 'INR';

  const expenses = useMemo(
    () => expensesData?.pages.flatMap((p) => p?.expenses ?? p?.items ?? []) ?? [],
    [expensesData],
  );

  const members = useMemo(
    () => (membersPayload?.members?.length ? membersPayload.members : (trip?.members ?? [])),
    [membersPayload, trip?.members],
  );

  const avatars = useMemo(
    () =>
      members
        .map((m) => m.photoURL || m.avatar || m.avatarUrl || '')
        .filter(Boolean),
    [members],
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
        timestamp: s.startDate,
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
        const cat = (e.category || 'other')
          .replace(/[_-]+/g, ' ')
          .replace(/\b\w/g, (ch) => ch.toUpperCase());
        return {
          id: `exp-${e._id || e.id}`,
          latitude: lat,
          longitude: lng,
          name: e.title,
          amount: amt,
          category: cat,
          paidByName: e.paidByName,
          timestamp: e.date,
          type: 'expense',
          subtitle: `${formatCurrency(amt, baseCurrency)} · ${cat}`,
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

  const feedItems = useMemo<WaypointFeedItem[]>(() => {
    const q = searchTerm.trim().toLowerCase();
    return allMarkers
      .filter((m) => {
        if (!q) return true;
        return (
          (m.name || '').toLowerCase().includes(q) ||
          (m.subtitle || '').toLowerCase().includes(q) ||
          (m.category || '').toLowerCase().includes(q)
        );
      })
      .map((m, idx) => {
        const isStop = m.type === 'stop';
        return {
          marker: m,
          kind: isStop ? 'stop' : 'expense',
          detailLine: isStop
            ? m.subtitle || 'Pinned route destination'
            : [m.category, m.paidByName].filter(Boolean).join(' · ') || 'Geocoded expense',
          metaRight: isStop
            ? `Stop ${idx + 1}`
            : formatCurrency(m.amount ?? 0, baseCurrency),
          targetHref: isStop
            ? `/trips/${tripId}/stops/${m.id.replace('stop-', '')}`
            : `/expenses/${m.id.replace('exp-', '')}`,
        };
      });
  }, [allMarkers, baseCurrency, searchTerm, tripId]);

  const mappedSpendTotal = useMemo(
    () => expenseMarkers.reduce((sum, m) => sum + (m.amount ?? 0), 0),
    [expenseMarkers],
  );

  const activeMarker = useMemo(
    () => allMarkers.find((m) => m.id === selectedMarkerId) || allMarkers[0] || null,
    [allMarkers, selectedMarkerId],
  );

  const inviteCodeStr =
    typeof trip?.inviteCode === 'string'
      ? trip.inviteCode
      : trip?.inviteCode?.code || '';

  const handleInviteCrew = async () => {
    if (inviteCodeStr && typeof window !== 'undefined') {
      const shareUrl = `${window.location.origin}/trips/join/${inviteCodeStr}`;
      const ok = await copyToClipboard(shareUrl);
      if (ok) {
        showToast.success('Invite Link Copied', 'Share it with fellow travelers to join.');
        return;
      }
    }
    router.push(`/trips/${tripId}`);
  };

  if (isLoading && !trip) {
    return (
      <div className="space-y-4">
        <Skeleton height={120} />
        <Skeleton height={520} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeroBanner
        eyebrow="ROUTE & WAYPOINTS"
        title={trip?.title ? `${trip.title} · Map` : 'Trip Route Map'}
        subtitle={`${stopMarkers.length} pinned stop${stopMarkers.length === 1 ? '' : 's'} · ${expenseMarkers.length} geocoded expense${expenseMarkers.length === 1 ? '' : 's'}`}
        actions={
          <>
            <Button
              variant="glass"
              size="sm"
              onClick={() => router.push(`/trips/${tripId}`)}
              leftIcon={<AppIcon name="arrow-left" size={16} />}
              style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
            >
              Back to Trip
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => router.push(`/trips/${tripId}/stops/add`)}
              leftIcon={<AppIcon name="plus" size={16} />}
              style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
            >
              Add Stop
            </Button>
          </>
        }
      />

      <ScrollableTabs
        tabs={FILTER_TABS}
        activeKey={filter}
        onChange={setFilter}
        size="sm"
        ariaLabel="Filter map pins"
      />

      {/* 3-Zone Reference Bento Map Workspace */}
      <Card
        variant="medium"
        padding="md"
        className="overflow-hidden rounded-[28px]"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
          {/* Zone 1 (Left): Monochrome Vector Map + Floating Dark POI Pill */}
          <div className="relative lg:col-span-5 min-h-[420px]">
            <LeafletMap
              height={540}
              mapStyle={isDark ? 'dark' : 'positron'}
              markers={allMarkers}
              polylines={polylines}
              onMarkerPress={(id) => setSelectedMarkerId(id)}
              autoFitOnUpdate
            />

            {activeMarker && (
              <button
                type="button"
                onClick={() => {
                  const href =
                    activeMarker.type === 'stop'
                      ? `/trips/${tripId}/stops/${activeMarker.id.replace('stop-', '')}`
                      : `/expenses/${activeMarker.id.replace('exp-', '')}`;
                  router.push(href);
                }}
                className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-[290px] flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left shadow-xl transition-transform hover:scale-[1.01] cursor-pointer"
                style={{
                  zIndex: 450,
                  backgroundColor: 'var(--token-semantic-colors-surface-fixed-dark)',
                  color: 'var(--token-semantic-colors-text-on-fixed-dark)',
                }}
              >
                <span
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-base"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.12)',
                  }}
                >
                  {activeMarker.emoji || (activeMarker.type === 'stop' ? '📍' : '💳')}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium opacity-75">
                    {activeMarker.type === 'stop'
                      ? 'Route Stop'
                      : formatCurrency(activeMarker.amount ?? 0, baseCurrency)}
                  </p>
                  <p className="truncate text-sm font-bold">
                    {activeMarker.name}
                  </p>
                </div>
                <AppIcon name="chevron-right" size={16} />
              </button>
            )}
          </div>

          {/* Zone 2 (Center): Interactive Waypoint Feed & Quick Actions */}
          <div
            className="flex flex-col justify-between rounded-2xl border p-4 lg:col-span-4"
            style={{
              backgroundColor: 'var(--token-semantic-colors-surface-raised)',
              borderColor: 'var(--token-semantic-colors-border-subtle)',
            }}
          >
            <div className="space-y-3 min-h-0 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2 pb-1 border-b" style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}>
                <div className="min-w-0">
                  <Typography variant="body" weight="bold" color="textPrimary" truncate>
                    {trip?.title ? `${trip.title} route` : 'Trip waypoints'}
                  </Typography>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: 'var(--token-semantic-colors-positive)' }}
                    />
                    <Typography variant="caption" color="textSecondary">
                      {allMarkers.length} pinned spot{allMarkers.length === 1 ? '' : 's'}
                    </Typography>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedMarkerId(null)}
                  title="Reset focus"
                  aria-label="Reset map selection"
                >
                  <AppIcon name="refresh-cw" size={14} />
                </Button>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[370px] pr-1">
                {feedItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed p-5 text-center" style={{ borderColor: 'var(--token-semantic-colors-border-default)' }}>
                    <Typography variant="bodySm" color="textSecondary">
                      No matching stops or geocoded expenses yet. Pin a stop or log a location-tagged expense to plot it here.
                    </Typography>
                  </div>
                ) : (
                  feedItems.map((item) => {
                    const selected = item.marker.id === activeMarker?.id;
                    const isStop = item.kind === 'stop';
                    return (
                      <button
                        key={item.marker.id}
                        type="button"
                        onClick={() => setSelectedMarkerId(item.marker.id)}
                        className="w-full rounded-2xl border p-3 text-left transition-all cursor-pointer"
                        style={
                          isStop || selected
                            ? {
                                backgroundColor: 'var(--token-semantic-colors-surface-fixed-dark)',
                                color: 'var(--token-semantic-colors-text-on-fixed-dark)',
                                borderColor: selected
                                  ? 'var(--token-semantic-colors-interaction-primary-default)'
                                  : 'transparent',
                              }
                            : {
                                backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                                color: 'var(--token-semantic-colors-text-primary)',
                                borderColor: 'var(--token-semantic-colors-border-subtle)',
                              }
                        }
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] opacity-75">
                          <span className="font-semibold">
                            {isStop ? '📍 Stop' : '💳 Expense'}
                          </span>
                          <span className="tabular-nums">
                            {item.marker.timestamp ? formatDate(item.marker.timestamp) : item.metaRight}
                          </span>
                        </div>
                        <div className="mt-1 flex items-baseline justify-between gap-2">
                          <p className="truncate text-sm font-bold">
                            {item.marker.name}
                          </p>
                          <span className="shrink-0 text-xs font-bold tabular-nums">
                            {item.metaRight}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-xs opacity-80">
                          <span className="truncate">{item.detailLine}</span>
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(item.targetHref);
                            }}
                            className="shrink-0 font-semibold underline-offset-2 hover:underline"
                          >
                            Open →
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 border-t pt-3" style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}>
              <div className="min-w-0 flex-1">
                <Input
                  placeholder="Filter waypoints..."
                  value={searchTerm}
                  onChangeText={setSearchTerm}
                />
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => router.push(`/trips/${tripId}/expenses/add`)}
                leftIcon={<AppIcon name="plus" size={14} />}
                style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
              >
                Log
              </Button>
            </div>
          </div>

          {/* Zone 3 (Right): Stacked Compact Metric Tiles + Crew Invite Card */}
          <div className="flex flex-col justify-between gap-3 lg:col-span-3">
            {[
              {
                icon: 'map-pin' as const,
                label: 'Pinned Stops',
                value: String(stopMarkers.length),
              },
              {
                icon: 'wallet' as const,
                label: 'Mapped Spend',
                value: formatCurrency(mappedSpendTotal, baseCurrency),
              },
              {
                icon: 'users' as const,
                label: 'Travelers',
                value: `${members.length || 1} ${members.length === 1 ? 'member' : 'members'}`,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="flex items-start justify-between gap-3 rounded-2xl border p-4"
                style={{
                  backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                  borderColor: 'var(--token-semantic-colors-border-subtle)',
                }}
              >
                <div className="min-w-0">
                  <Typography variant="caption" color="textSecondary">
                    {stat.label}
                  </Typography>
                  <Typography
                    variant="h2"
                    weight="bold"
                    color="textPrimary"
                    className="mt-1 tabular-nums truncate"
                  >
                    {stat.value}
                  </Typography>
                </div>
                <span
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: 'var(--token-semantic-colors-surface-muted)',
                    color: 'var(--token-semantic-colors-text-secondary)',
                  }}
                >
                  <AppIcon name={stat.icon} size={15} />
                </span>
              </div>
            ))}

            <div
              className="relative isolate flex-1 overflow-hidden rounded-2xl border p-4 flex flex-col justify-between gap-4"
              style={{
                borderColor: 'var(--token-semantic-colors-border-subtle)',
                background:
                  'linear-gradient(155deg, var(--token-semantic-colors-surface-raised) 18%, color-mix(in oklab, var(--token-semantic-colors-aura-cool) 34%, var(--token-semantic-colors-surface-raised)) 100%)',
              }}
            >
              <BackgroundPattern
                variant="card"
                density="subtle"
                className="absolute inset-0 -z-10"
              />
              <div className="space-y-1">
                <Typography variant="subtitle" weight="bold" color="textPrimary">
                  Trip Crew
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  Share stops & mapped expenses with everyone on {trip?.title || 'this trip'}.
                </Typography>
              </div>

              {avatars.length > 0 && (
                <div className="flex justify-center">
                  <AvatarGroup urls={avatars} max={4} size="sm" />
                </div>
              )}

              <Button
                variant="glass"
                size="sm"
                fullWidth
                onClick={() => void handleInviteCrew()}
                leftIcon={<AppIcon name={inviteCodeStr ? 'user-plus' : 'plane'} size={14} />}
                style={{ borderRadius: 'var(--token-semantic-radii-pill)' }}
              >
                {inviteCodeStr ? 'Invite Friend' : 'Trip Hub'}
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
