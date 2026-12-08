'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useAddItineraryDay,
  useDeleteItineraryDay,
  useGenerateItinerary,
  useUpdateItineraryDay,
} from '@/hooks/useTravelPlan';
import { formatCurrency, formatShortDate } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { IItineraryActivity, IItineraryDay, ITransportDetail } from '@/types/travelPlan.types';
import type { IStop } from '@/types/trip.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';

interface TimelineEntry {
  key: string;
  day?: IItineraryDay;
  stop?: IStop;
  dayNumber: number;
  date?: string;
  destination: string;
}

interface TripItineraryTimelineProps {
  tripId: string;
  tripStartDate: string;
  stops: IStop[];
  days: IItineraryDay[];
  transportDetails: ITransportDetail[];
  baseCurrency: string;
  canEdit?: boolean;
}

type ModalMode =
  | { type: 'day' }
  | { type: 'edit-day'; entry: TimelineEntry }
  | { type: 'activity'; entry: TimelineEntry };

function dayNumberFromDate(date?: string, tripStartDate?: string): number | undefined {
  if (!date || !tripStartDate) return undefined;
  const dateValue = new Date(`${date.slice(0, 10)}T00:00:00Z`).getTime();
  const startValue = new Date(`${tripStartDate.slice(0, 10)}T00:00:00Z`).getTime();
  if (!Number.isFinite(dateValue) || !Number.isFinite(startValue)) return undefined;
  return Math.max(1, Math.floor((dateValue - startValue) / 86_400_000) + 1);
}

function normalizePlace(value?: string): string {
  return value?.trim().toLocaleLowerCase() ?? '';
}

function getActivityIcon(category?: IItineraryActivity['category']): string {
  switch (category) {
    case 'food':
      return 'utensils';
    case 'stay':
      return 'hotel';
    case 'transit':
      return 'plane';
    case 'sightseeing':
      return 'camera';
    case 'shopping':
      return 'shopping-bag';
    default:
      return 'compass';
  }
}

function getEntryActivities(entry: TimelineEntry): IItineraryActivity[] {
  const activities = entry.day?.activities ?? [];
  if (activities.length) return activities;

  const legacyActivities: IItineraryActivity[] = [];
  if (entry.day?.morningActivity) {
    legacyActivities.push({
      time: 'Morning',
      activity: entry.day.morningActivity,
      category: 'activity',
    });
  }
  if (entry.day?.afternoonActivity) {
    legacyActivities.push({
      time: 'Afternoon',
      activity: entry.day.afternoonActivity,
      category: 'activity',
    });
  }
  if (entry.day?.sunsetActivity) {
    legacyActivities.push({
      time: 'Sunset',
      activity: entry.day.sunsetActivity,
      category: 'sightseeing',
    });
  }
  if (entry.day?.eveningActivity) {
    legacyActivities.push({
      time: 'Evening',
      activity: entry.day.eveningActivity,
      category: 'food',
    });
  }

  return legacyActivities;
}

export function TripItineraryTimeline({
  tripId,
  tripStartDate,
  stops,
  days,
  transportDetails,
  baseCurrency,
  canEdit = true,
}: TripItineraryTimelineProps) {
  const router = useRouter();
  const addDayMutation = useAddItineraryDay(tripId);
  const updateDayMutation = useUpdateItineraryDay(tripId);
  const deleteDayMutation = useDeleteItineraryDay(tripId);
  const generateMutation = useGenerateItinerary(tripId);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<ModalMode | null>(null);
  const [selectedStopId, setSelectedStopId] = useState('');
  const [date, setDate] = useState(tripStartDate.slice(0, 10));
  const [destination, setDestination] = useState('');
  const [theme, setTheme] = useState('');
  const [activityName, setActivityName] = useState('');
  const [activityTime, setActivityTime] = useState('');
  const [activityLocation, setActivityLocation] = useState('');

  const entries = useMemo(() => {
    const orderedStops = [...stops].sort(
      (a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER),
    );
    const entriesFromDays: TimelineEntry[] = days.map((day, index) => {
      const stop = orderedStops.find((candidate) => {
        if (day.stopId) return (candidate._id || candidate.id) === day.stopId;
        const dayPlace = normalizePlace(day.destination || day.location);
        return Boolean(dayPlace) && [candidate.name, candidate.city].some(
          (place) => normalizePlace(place) === dayPlace,
        );
      });
      return {
        key: day._id || `${day.date || day.dayNumber || 'day'}-${index}`,
        day,
        stop,
        dayNumber:
          day.dayNumber ??
          dayNumberFromDate(day.date, tripStartDate) ??
          index + 1,
        date: day.date,
        destination: day.destination || day.location || stop?.city || stop?.name || 'Trip day',
      };
    });

    const representedStops = new Set(
      entriesFromDays
        .map((entry) => entry.stop && (entry.stop._id || entry.stop.id))
        .filter((id): id is string => Boolean(id)),
    );
    const entriesFromStops = orderedStops
      .filter((stop) => !representedStops.has(stop._id || stop.id || ''))
      .map((stop, index): TimelineEntry => ({
        key: stop._id || stop.id || `stop-${index}`,
        stop,
        dayNumber:
          dayNumberFromDate(stop.startDate, tripStartDate) ??
          stop.order ??
          entriesFromDays.length + index + 1,
        date: stop.startDate,
        destination: stop.city || stop.name,
      }));

    return [...entriesFromDays, ...entriesFromStops].sort((a, b) => {
      if (a.date && b.date && a.date !== b.date) return a.date.localeCompare(b.date);
      if (a.dayNumber !== b.dayNumber) return a.dayNumber - b.dayNumber;
      return 0;
    });
  }, [days, stops, tripStartDate]);

  const activeStop =
    stops.find((stop) => (stop._id || stop.id) === selectedStopId) ??
    (modalMode?.type === 'activity' ? modalMode.entry.stop : undefined);
  const isSaving = addDayMutation.isPending || updateDayMutation.isPending;

  const openNewDay = (stop?: IStop) => {
    setSelectedStopId(stop?._id || stop?.id || '');
    setDate(stop?.startDate?.slice(0, 10) || tripStartDate.slice(0, 10));
    setDestination(stop?.city || stop?.name || '');
    setTheme('');
    setActivityName('');
    setActivityTime('');
    setActivityLocation('');
    setModalMode({ type: 'day' });
  };

  const openAddActivity = (entry: TimelineEntry) => {
    setSelectedStopId(entry.stop?._id || entry.stop?.id || '');
    setDate(entry.date?.slice(0, 10) || tripStartDate.slice(0, 10));
    setDestination(entry.destination);
    setTheme(entry.day?.theme || '');
    setActivityName('');
    setActivityTime('');
    setActivityLocation('');
    setModalMode({ type: 'activity', entry });
  };

  const openEditDay = (entry: TimelineEntry) => {
    setSelectedStopId(entry.stop?._id || entry.stop?.id || '');
    setDate(entry.date?.slice(0, 10) || tripStartDate.slice(0, 10));
    setDestination(entry.destination);
    setTheme(entry.day?.theme || '');
    setActivityName('');
    setActivityTime('');
    setActivityLocation('');
    setModalMode({ type: 'edit-day', entry });
  };

  const handleDeleteDay = (entry: TimelineEntry) => {
    const dayId = entry.day?._id;
    if (!dayId) return;
    showConfirmDialog({
      title: 'Delete itinerary day',
      message: `Remove Day ${String(entry.dayNumber).padStart(2, '0')} (${entry.destination}) from the itinerary?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        void deleteDayMutation
          .mutateAsync(dayId)
          .then(() => {
            showToast.success('Day removed', 'Itinerary updated.');
          })
          .catch((error) => {
            showToast.fromError(error, 'Could not remove day');
          });
      },
    });
  };

  const closeModal = () => setModalMode(null);

  const handleGenerate = async () => {
    try {
      await generateMutation.mutateAsync();
      showToast.success('Itinerary created', 'Your day-by-day plan is ready to review.');
    } catch (error) {
      showToast.fromError(error, 'Could not generate itinerary');
    }
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const activity: IItineraryActivity | undefined = activityName.trim()
      ? {
          time: activityTime.trim(),
          activity: activityName.trim(),
          category: 'activity',
          ...(activityLocation.trim() ? { location: activityLocation.trim() } : {}),
        }
      : undefined;

    try {
      if (modalMode?.type === 'edit-day' && modalMode.entry.day?._id) {
        await updateDayMutation.mutateAsync({
          dayId: modalMode.entry.day._id,
          data: {
            date: date || undefined,
            destination:
              activeStop?.city ||
              activeStop?.name ||
              destination.trim() ||
              modalMode.entry.destination,
            ...(activeStop?._id || activeStop?.id
              ? { stopId: activeStop._id || activeStop.id }
              : {}),
            theme: theme.trim(),
          },
        });
      } else if (modalMode?.type === 'activity' && modalMode.entry.day?._id) {
        const existingActivities = modalMode.entry.day.activities ?? [];
        await updateDayMutation.mutateAsync({
          dayId: modalMode.entry.day._id,
          data: {
            activities: activity
              ? [...existingActivities, activity]
              : existingActivities,
          },
        });
      } else {
        const stop = activeStop;
        const dayDate = date || tripStartDate.slice(0, 10);
        const dayNumber =
          dayNumberFromDate(dayDate, tripStartDate) ??
          (modalMode?.type === 'activity'
            ? modalMode.entry.dayNumber
            : entries.length + 1);
        const dayDestination =
          stop?.city ||
          stop?.name ||
          destination.trim() ||
          (modalMode?.type === 'activity' ? modalMode.entry.destination : '');

        await addDayMutation.mutateAsync({
          dayNumber,
          date: dayDate,
          destination: dayDestination,
          ...(stop?._id || stop?.id ? { stopId: stop._id || stop.id } : {}),
          ...(theme.trim() ? { theme: theme.trim() } : {}),
          activities: activity ? [activity] : [],
        });
      }

      closeModal();
      showToast.success(
        modalMode?.type === 'activity'
          ? 'Activity added'
          : modalMode?.type === 'edit-day'
            ? 'Itinerary day updated'
            : 'Itinerary day added',
        'Your trip plan has been updated.',
      );
    } catch (error) {
      showToast.fromError(error, 'Could not save itinerary');
    }
  };

  const getTransportForLeg = (from: string, to: string, index: number) => {
    const normalizedFrom = normalizePlace(from);
    const normalizedTo = normalizePlace(to);
    return (
      transportDetails.find(
        (transport) =>
          normalizePlace(transport.from) === normalizedFrom &&
          normalizePlace(transport.to) === normalizedTo,
      ) ?? transportDetails[index]
    );
  };

  return (
    <section
      className="overflow-hidden rounded-[28px] border"
      style={{
        borderColor: 'var(--token-semantic-colors-border-subtle)',
        backgroundColor: 'var(--token-semantic-colors-surface-overlay)',
        boxShadow: 'var(--token-semantic-shadows-card)',
      }}
      aria-label="Trip itinerary timeline"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-7">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="grid h-9 w-9 place-items-center rounded-full"
              style={{
                backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                color: 'var(--token-semantic-colors-interaction-primary-default)',
              }}
            >
              <AppIcon name="map" size={18} />
            </span>
            <div>
              <h2
                className="text-base font-bold"
                style={{ color: 'var(--token-semantic-colors-text-primary)' }}
              >
                Your itinerary
              </h2>
              <p
                className="text-xs"
                style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
              >
                {entries.length} {entries.length === 1 ? 'place' : 'places'} in your route
              </p>
            </div>
          </div>
        </div>
        {canEdit ? (
          <div className="flex items-center gap-2">
            {days.length === 0 && stops.length > 0 ? (
              <Button
                variant="outline"
                size="sm"
                loading={generateMutation.isPending}
                onClick={() => void handleGenerate()}
                leftIcon={<AppIcon name="sparkles" size={15} />}
              >
                Generate plan
              </Button>
            ) : null}
            <Button
              variant="primary"
              size="sm"
              onClick={() => openNewDay()}
              leftIcon={<AppIcon name="plus" size={15} />}
            >
              Add day
            </Button>
          </div>
        ) : null}
      </div>

      {entries.length === 0 ? (
        <div className="px-5 py-10 text-center sm:px-7">
          <span
            className="mx-auto grid h-12 w-12 place-items-center rounded-full"
            style={{
              backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
              color: 'var(--token-semantic-colors-text-secondary)',
            }}
          >
            <AppIcon name="calendar" size={21} />
          </span>
          <h3
            className="mt-3 text-sm font-bold"
            style={{ color: 'var(--token-semantic-colors-text-primary)' }}
          >
            Your itinerary is ready to take shape
          </h3>
          <p
            className="mx-auto mt-1 max-w-sm text-sm"
            style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
          >
            Add a day and start collecting the places and activities your group wants to visit.
          </p>
          {canEdit ? (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => openNewDay()}
                leftIcon={<AppIcon name="plus" size={15} />}
              >
                Add your first day
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/trips/${tripId}/stops/add`)}
                leftIcon={<AppIcon name="map-pin" size={15} />}
              >
                Add a destination
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="px-4 py-6 sm:px-7">
          <ol className="relative space-y-3 before:absolute before:bottom-8 before:left-[15px] before:top-8 before:border-l-2 before:border-dashed before:opacity-40 sm:before:left-[19px]">
            {entries.map((entry, index) => {
              const isExpanded = expandedKey === null ? index === 0 : expandedKey === entry.key;
              const activities = getEntryActivities(entry);
              const countryLabel =
                entry.stop?.countryCode ||
                (/^[a-z]{2}$/i.test(entry.stop?.country || '')
                  ? entry.stop?.country
                  : '');
              const nextEntry = entries[index + 1];
              const transport = nextEntry
                ? getTransportForLeg(entry.destination, nextEntry.destination, index)
                : undefined;

              return (
                <li key={entry.key} className="relative pl-10 sm:pl-12">
                  <span
                    className="absolute left-0 top-5 z-10 grid h-8 w-8 place-items-center rounded-full border-[5px]"
                    style={{
                      borderColor: 'var(--token-component-colors-card-background)',
                      backgroundColor: 'var(--token-semantic-colors-interaction-primary-default)',
                      boxShadow: '0 0 0 1px var(--token-semantic-colors-border-subtle)',
                    }}
                    aria-hidden="true"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  </span>
                  <article
                    className="overflow-hidden rounded-[20px] border transition-shadow"
                    style={{
                      borderColor: 'var(--token-semantic-colors-border-subtle)',
                      backgroundColor: 'var(--token-semantic-colors-surface-background)',
                      boxShadow: isExpanded ? 'var(--token-semantic-shadows-raised)' : undefined,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedKey(isExpanded ? `collapsed-${entry.key}` : entry.key)
                      }
                      className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left sm:px-5"
                      aria-expanded={isExpanded}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="shrink-0 rounded-full px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.16em]"
                          style={{
                            backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                            color: 'var(--token-semantic-colors-interaction-primary-default)',
                          }}
                        >
                          Day {String(entry.dayNumber).padStart(2, '0')}
                        </span>
                        {countryLabel ? (
                          <span
                            className="shrink-0 text-[10px] font-bold uppercase tracking-wider"
                            style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
                          >
                            {countryLabel}
                          </span>
                        ) : null}
                        <span
                          className="truncate text-base font-bold"
                          style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                        >
                          {entry.destination}
                        </span>
                        {entry.date ? (
                          <span
                            className="hidden shrink-0 text-xs sm:inline"
                            style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
                          >
                            {formatShortDate(entry.date)}
                          </span>
                        ) : null}
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        {entry.stop ? (
                          <span
                            className="hidden text-xs font-medium sm:inline"
                            style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                          >
                            {activities.length} {activities.length === 1 ? 'activity' : 'activities'}
                          </span>
                        ) : null}
                        <AppIcon
                          name={isExpanded ? 'chevron-down' : 'chevron-right'}
                          size={18}
                          color="var(--token-semantic-colors-text-tertiary)"
                        />
                      </span>
                    </button>

                    {isExpanded ? (
                      <div className="space-y-2 px-4 pb-4 sm:px-5">
                        {entry.day?.theme ? (
                          <p
                            className="pb-1 text-xs"
                            style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                          >
                            {entry.day.theme}
                          </p>
                        ) : null}
                        {activities.map((activity, activityIndex) => (
                          <div
                            key={activity._id || `${activity.activity}-${activityIndex}`}
                            className="flex items-center gap-3 rounded-xl border px-3 py-2.5"
                            style={{
                              borderColor: 'var(--token-semantic-colors-border-subtle)',
                              backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                            }}
                          >
                            <span
                              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                              style={{
                                backgroundColor: 'var(--token-semantic-colors-surface-overlay)',
                                color: 'var(--token-semantic-colors-interaction-primary-default)',
                              }}
                            >
                              <AppIcon name={getActivityIcon(activity.category)} size={15} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className="block truncate text-sm font-semibold"
                                style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                              >
                                {activity.activity}
                              </span>
                              <span
                                className="block truncate text-xs"
                                style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                              >
                                {[activity.time, activity.location, activity.notes]
                                  .filter(Boolean)
                                  .join(' · ') || 'Planned activity'}
                              </span>
                            </span>
                            {activity.cost ? (
                              <span
                                className="shrink-0 text-xs font-bold"
                                style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                              >
                                {formatCurrency(activity.cost, activity.currency || baseCurrency)}
                              </span>
                            ) : null}
                          </div>
                        ))}
                        {activities.length === 0 ? (
                          <p
                            className="rounded-xl border border-dashed px-3 py-3 text-xs"
                            style={{
                              borderColor: 'var(--token-semantic-colors-border-default)',
                              color: 'var(--token-semantic-colors-text-secondary)',
                            }}
                          >
                            No activities planned for this day yet.
                          </p>
                        ) : null}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {canEdit ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openAddActivity(entry)}
                              leftIcon={<AppIcon name="plus" size={14} />}
                            >
                              Add activity
                            </Button>
                          ) : null}
                          {canEdit && entry.day?._id ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditDay(entry)}
                              leftIcon={<AppIcon name="pencil" size={14} />}
                            >
                              Edit day
                            </Button>
                          ) : null}
                          {canEdit && entry.day?._id ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              loading={deleteDayMutation.isPending}
                              onClick={() => handleDeleteDay(entry)}
                              leftIcon={<AppIcon name="trash-2" size={14} />}
                            >
                              Delete day
                            </Button>
                          ) : null}
                          {entry.stop?._id || entry.stop?.id ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                router.push(
                                  `/trips/${tripId}/stops/${entry.stop?._id || entry.stop?.id}`,
                                )
                              }
                              rightIcon={<AppIcon name="arrow-right" size={14} />}
                            >
                              Stop details
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    ) : null}
                  </article>
                  {nextEntry ? (
                    <div className="relative z-10 ml-1 mt-2 inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-medium"
                      style={{
                        borderColor: 'var(--token-semantic-colors-border-subtle)',
                        backgroundColor: 'var(--token-semantic-colors-surface-overlay)',
                        color: 'var(--token-semantic-colors-text-secondary)',
                      }}
                    >
                      <AppIcon
                        name={
                          transport?.type === 'train'
                            ? 'navigation'
                            : transport?.type === 'flight'
                              ? 'plane'
                              : transport
                                ? 'car'
                                : 'arrow-right'
                        }
                        size={13}
                      />
                      <span className="truncate">
                        {entry.destination} <span aria-hidden="true">→</span> {nextEntry.destination}
                        {transport?.operator ? ` · ${transport.operator}` : ''}
                        {transport?.time ? ` · ${transport.time}` : ''}
                      </span>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <Modal
        isOpen={modalMode !== null}
        onClose={closeModal}
        title={
          modalMode?.type === 'activity'
            ? 'Add an activity'
            : modalMode?.type === 'edit-day'
              ? 'Edit itinerary day'
              : 'Add an itinerary day'
        }
        description="Build a day-by-day plan for everyone on the trip."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="itinerary-entry-form"
              loading={isSaving}
            >
              Save
            </Button>
          </>
        }
      >
        <form id="itinerary-entry-form" onSubmit={(event) => void handleSave(event)} className="space-y-4">
          {stops.length > 0 ? (
            <label
              className="flex flex-col gap-1.5 text-sm font-semibold"
              style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
            >
              Destination
              <select
                value={selectedStopId}
                onChange={(event) => {
                  setSelectedStopId(event.target.value);
                  const selected = stops.find((stop) => (stop._id || stop.id) === event.target.value);
                  if (selected) {
                    setDestination(selected.city || selected.name);
                    if (modalMode?.type === 'day' && selected.startDate) {
                      setDate(selected.startDate.slice(0, 10));
                    }
                  }
                }}
                required={modalMode?.type === 'day'}
                className="min-h-11 rounded-xl border bg-transparent px-3 text-sm"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-default)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                <option value="">Choose a destination</option>
                {stops.map((stop) => (
                  <option key={stop._id || stop.id} value={stop._id || stop.id}>
                    {stop.city || stop.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <Input
              label="Destination"
              placeholder="City or place"
              value={destination}
              onChangeText={setDestination}
              required={modalMode?.type === 'day'}
            />
          )}

          {modalMode?.type === 'day' || modalMode?.type === 'edit-day' ? (
            <>
              <Input
                label="Date"
                type="date"
                value={date}
                onChangeText={setDate}
                required
              />
              <Input
                label="Day title (optional)"
                placeholder="e.g. Explore the old town"
                value={theme}
                onChangeText={setTheme}
              />
            </>
          ) : null}

          {modalMode?.type !== 'edit-day' ? (
            <div className="border-t pt-4" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
              <p
                className="mb-3 text-sm font-bold"
                style={{ color: 'var(--token-semantic-colors-text-primary)' }}
              >
                {modalMode?.type === 'activity' ? 'Activity details' : 'First activity (optional)'}
              </p>
              <div className="space-y-3">
                <Input
                  label="Activity"
                  placeholder="e.g. Visit the museum"
                  value={activityName}
                  onChangeText={setActivityName}
                  required={modalMode?.type === 'activity'}
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Time (optional)"
                    type="time"
                    value={activityTime}
                    onChangeText={setActivityTime}
                  />
                  <Input
                    label="Location (optional)"
                    placeholder="Address or venue"
                    value={activityLocation}
                    onChangeText={setActivityLocation}
                  />
                </div>
              </div>
            </div>
          ) : null}
        </form>
      </Modal>
    </section>
  );
}

export default TripItineraryTimeline;
