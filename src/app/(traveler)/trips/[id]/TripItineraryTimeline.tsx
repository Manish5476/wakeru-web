'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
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
import { Badge } from '@/design-system/components/Badge';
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

interface IndexedActivity {
  item: IItineraryActivity;
  originalIndex: number;
  sortMinutes: number;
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
  | { type: 'activity'; entry: TimelineEntry }
  | {
      type: 'edit-activity';
      entry: TimelineEntry;
      activityIndex: number;
      activity: IItineraryActivity;
    };

type ActivityCategory = NonNullable<IItineraryActivity['category']>;

const ACTIVITY_CATEGORIES: Array<{ value: ActivityCategory; label: string }> = [
  { value: 'activity', label: 'Activity' },
  { value: 'sightseeing', label: 'Sightseeing' },
  { value: 'food', label: 'Dining / Food' },
  { value: 'stay', label: 'Stay / Check-in' },
  { value: 'transit', label: 'Transit' },
  { value: 'shopping', label: 'Shopping' },
];

const TOKEN_SELECT_STYLE: React.CSSProperties = {
  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
  borderRadius: 'var(--token-semantic-radii-control)',
  borderColor: 'var(--token-component-colors-input-border)',
  backgroundColor: 'var(--token-component-colors-input-background)',
  color: 'var(--token-component-colors-input-text)',
  fontSize: 'var(--token-semantic-typography-body-size)',
  outlineColor: 'var(--token-component-colors-input-focus)',
};

const NUMERIC_STYLE: React.CSSProperties = {
  fontFamily: 'var(--token-semantic-typography-numeric-family)',
  fontVariantNumeric: 'var(--token-semantic-typography-currency-variant)',
};

function dayNumberFromDate(date?: string, tripStartDate?: string): number | undefined {
  if (!date || !tripStartDate) return undefined;
  const dateValue = new Date(`${date.slice(0, 10)}T00:00:00Z`).getTime();
  const startValue = new Date(`${tripStartDate.slice(0, 10)}T00:00:00Z`).getTime();
  if (!Number.isFinite(dateValue) || !Number.isFinite(startValue)) return undefined;
  return Math.max(1, Math.floor((dateValue - startValue) / 86_400_000) + 1);
}

function addDaysIso(isoDate: string, daysToAdd: number): string {
  const base = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(base.getTime())) return isoDate.slice(0, 10);
  base.setUTCDate(base.getUTCDate() + daysToAdd);
  return base.toISOString().slice(0, 10);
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

function getActivityCategoryLabel(category?: IItineraryActivity['category']): string {
  const found = ACTIVITY_CATEGORIES.find((item) => item.value === category);
  return found ? found.label : 'Activity';
}

/** Converts "09:30", "14:17", "2:15 PM", or "Morning" into sortable minutes from 00:00. */
function timeToMinutes(raw?: string): number {
  if (!raw) return Number.MAX_SAFE_INTEGER;
  const trimmed = raw.trim();
  if (!trimmed) return Number.MAX_SAFE_INTEGER;

  const amPmMatch = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(trimmed);
  if (amPmMatch) {
    let h = Number(amPmMatch[1]);
    const m = Number(amPmMatch[2]);
    const period = amPmMatch[3].toUpperCase();
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  }

  const h24Match = /^(\d{1,2}):(\d{2})/.exec(trimmed);
  if (h24Match) {
    const h = Number(h24Match[1]);
    const m = Number(h24Match[2]);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return h * 60 + m;
    }
  }

  const lower = trimmed.toLowerCase();
  if (lower.includes('morning')) return 9 * 60;
  if (lower.includes('afternoon')) return 14 * 60;
  if (lower.includes('sunset')) return 18 * 60;
  if (lower.includes('evening')) return 19 * 60 + 30;
  if (lower.includes('night')) return 21 * 60;

  return Number.MAX_SAFE_INTEGER - 1;
}

/** Normalizes any stored time string into "HH:MM" for <input type="time" />. */
function toTimeInputValue(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  const h24Match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (h24Match) {
    return `${h24Match[1].padStart(2, '0')}:${h24Match[2]}`;
  }
  const amPmMatch = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(trimmed);
  if (amPmMatch) {
    let h = Number(amPmMatch[1]);
    const m = amPmMatch[2];
    const period = amPmMatch[3].toUpperCase();
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  return '';
}

function formatTimeParts(raw?: string): { primary: string; period?: string } | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (match) {
    const h = Number(match[1]);
    const m = match[2];
    if (h >= 0 && h <= 23) {
      const period = h >= 12 ? 'PM' : 'AM';
      const hour12 = h % 12 === 0 ? 12 : h % 12;
      return { primary: `${String(hour12).padStart(2, '0')}:${m}`, period };
    }
  }
  return { primary: trimmed };
}

function sortActivitiesChronologically(list: IItineraryActivity[]): IItineraryActivity[] {
  return [...list].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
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
  const carouselRef = useRef<HTMLDivElement>(null);
  const dayTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const addDayMutation = useAddItineraryDay(tripId);
  const updateDayMutation = useUpdateItineraryDay(tripId);
  const deleteDayMutation = useDeleteItineraryDay(tripId);
  const generateMutation = useGenerateItinerary(tripId);

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<ModalMode | null>(null);
  const [selectedStopId, setSelectedStopId] = useState('');
  const [date, setDate] = useState(tripStartDate.slice(0, 10));
  const [destination, setDestination] = useState('');
  const [theme, setTheme] = useState('');
  const [activityName, setActivityName] = useState('');
  const [activityTime, setActivityTime] = useState('');
  const [activityLocation, setActivityLocation] = useState('');
  const [activityNotes, setActivityNotes] = useState('');
  const [activityCategory, setActivityCategory] = useState<ActivityCategory>('activity');

  const entries = useMemo(() => {
    const orderedStops = [...stops].sort(
      (a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER),
    );
    const entriesFromDays: TimelineEntry[] = days.map((day, index) => {
      const stop = orderedStops.find((candidate) => {
        if (day.stopId) return (candidate._id || candidate.id) === day.stopId;
        const dayPlace = normalizePlace(day.destination || day.location);
        return (
          Boolean(dayPlace) &&
          [candidate.name, candidate.city].some((place) => normalizePlace(place) === dayPlace)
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

    const sorted = [...entriesFromDays, ...entriesFromStops].sort((a, b) => {
      if (a.date && b.date && a.date !== b.date) return a.date.localeCompare(b.date);
      if (a.dayNumber !== b.dayNumber) return a.dayNumber - b.dayNumber;
      return 0;
    });

    // Guarantee sequential unique Day numbers even if two entries share a date
    const usedNumbers = new Set<number>();
    return sorted.map((entry, idx) => {
      let dayNum = entry.dayNumber > 0 ? entry.dayNumber : idx + 1;
      while (usedNumbers.has(dayNum)) {
        dayNum += 1;
      }
      usedNumbers.add(dayNum);
      return { ...entry, dayNumber: dayNum };
    });
  }, [days, stops, tripStartDate]);

  const activeIndex = useMemo(() => {
    if (entries.length === 0) return -1;
    if (!selectedKey) return 0;
    const found = entries.findIndex((entry) => entry.key === selectedKey);
    return found >= 0 ? found : 0;
  }, [entries, selectedKey]);

  const activeEntry = activeIndex >= 0 ? entries[activeIndex] : null;
  const nextEntry =
    activeIndex >= 0 && activeIndex < entries.length - 1 ? entries[activeIndex + 1] : null;

  // Sort active day's activities chronologically while preserving original index for edits/deletes
  const sortedActiveActivities = useMemo<IndexedActivity[]>(() => {
    if (!activeEntry) return [];
    return getEntryActivities(activeEntry)
      .map((item, originalIndex) => ({
        item,
        originalIndex,
        sortMinutes: timeToMinutes(item.time),
      }))
      .sort((a, b) => a.sortMinutes - b.sortMinutes);
  }, [activeEntry]);

  const activeDayEstimatedCost = useMemo(
    () => sortedActiveActivities.reduce((sum, entry) => sum + (Number(entry.item.cost) || 0), 0),
    [sortedActiveActivities],
  );

  const activeStop =
    stops.find((stop) => (stop._id || stop.id) === selectedStopId) ??
    (modalMode?.type === 'activity' || modalMode?.type === 'edit-activity'
      ? modalMode.entry.stop
      : undefined);
  const isSaving = addDayMutation.isPending || updateDayMutation.isPending;

  const selectDay = useCallback((entryKey: string) => {
    setSelectedKey(entryKey);
    const node = dayTabRefs.current[entryKey];
    if (node) {
      node.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, []);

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

  const activeTransport =
    activeEntry && nextEntry
      ? getTransportForLeg(activeEntry.destination, nextEntry.destination, activeIndex)
      : undefined;

  const getNextAvailableDate = (): string => {
    const datedEntries = entries
      .map((e) => e.date?.slice(0, 10))
      .filter((d): d is string => Boolean(d))
      .sort();
    if (datedEntries.length > 0) {
      return addDaysIso(datedEntries[datedEntries.length - 1], 1);
    }
    return tripStartDate.slice(0, 10);
  };

  const openNewDay = (stop?: IStop) => {
    const defaultStop = stop ?? stops[stops.length - 1];
    setSelectedStopId(defaultStop?._id || defaultStop?.id || '');
    setDate(stop?.startDate?.slice(0, 10) || getNextAvailableDate());
    setDestination(defaultStop?.city || defaultStop?.name || '');
    setTheme('');
    setActivityName('');
    setActivityTime('');
    setActivityLocation('');
    setActivityNotes('');
    setActivityCategory('activity');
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
    setActivityNotes('');
    setActivityCategory('activity');
    setModalMode({ type: 'activity', entry });
  };

  const openEditActivity = (
    entry: TimelineEntry,
    activityIndex: number,
    activity: IItineraryActivity,
  ) => {
    setSelectedStopId(entry.stop?._id || entry.stop?.id || '');
    setDate(entry.date?.slice(0, 10) || tripStartDate.slice(0, 10));
    setDestination(entry.destination);
    setTheme(entry.day?.theme || '');
    setActivityName(activity.activity || '');
    setActivityTime(toTimeInputValue(activity.time) || activity.time || '');
    setActivityLocation(activity.location || '');
    setActivityNotes(activity.notes || '');
    setActivityCategory(activity.category || 'activity');
    setModalMode({ type: 'edit-activity', entry, activityIndex, activity });
  };

  const handleDeleteActivity = (entry: TimelineEntry, activityIndex: number, label: string) => {
    const dayId = entry.day?._id;
    if (!dayId) return;
    showConfirmDialog({
      title: 'Remove activity',
      message: `Remove "${label}" from Day ${entry.dayNumber}?`,
      confirmLabel: 'Remove',
      destructive: true,
      onConfirm: () => {
        const currentActivities = getEntryActivities(entry);
        const updated = currentActivities.filter((_, i) => i !== activityIndex);
        void updateDayMutation
          .mutateAsync({
            dayId,
            data: { activities: sortActivitiesChronologically(updated) },
          })
          .then(() => {
            showToast.success('Activity removed', `Updated Day ${entry.dayNumber} schedule.`);
          })
          .catch((error) => {
            showToast.fromError(error, 'Could not remove activity');
          });
      },
    });
  };

  const openEditDay = (entry: TimelineEntry) => {
    setSelectedStopId(entry.stop?._id || entry.stop?.id || '');
    setDate(entry.date?.slice(0, 10) || tripStartDate.slice(0, 10));
    setDestination(entry.destination);
    setTheme(entry.day?.theme || '');
    setActivityName('');
    setActivityTime('');
    setActivityLocation('');
    setActivityNotes('');
    setActivityCategory('activity');
    setModalMode({ type: 'edit-day', entry });
  };

  const handleDeleteDay = (entry: TimelineEntry) => {
    const dayId = entry.day?._id;
    if (!dayId) return;
    showConfirmDialog({
      title: 'Delete itinerary day',
      message: `Remove Day ${entry.dayNumber} (${entry.destination}) from the itinerary?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        void deleteDayMutation
          .mutateAsync(dayId)
          .then(() => {
            if (selectedKey === entry.key) {
              setSelectedKey(null);
            }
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
          category: activityCategory,
          ...(activityLocation.trim() ? { location: activityLocation.trim() } : {}),
          ...(activityNotes.trim() ? { notes: activityNotes.trim() } : {}),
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
      } else if (modalMode?.type === 'edit-activity' && modalMode.entry.day?._id && activity) {
        const currentActivities = getEntryActivities(modalMode.entry);
        const updated = currentActivities.map((existing, idx) =>
          idx === modalMode.activityIndex
            ? { ...existing, ...activity }
            : existing,
        );
        await updateDayMutation.mutateAsync({
          dayId: modalMode.entry.day._id,
          data: {
            activities: sortActivitiesChronologically(updated),
          },
        });
      } else if (modalMode?.type === 'activity' && modalMode.entry.day?._id) {
        const existingActivities = getEntryActivities(modalMode.entry);
        const nextActivities = activity
          ? sortActivitiesChronologically([...existingActivities, activity])
          : existingActivities;
        await updateDayMutation.mutateAsync({
          dayId: modalMode.entry.day._id,
          data: {
            activities: nextActivities,
          },
        });
      } else {
        const stop = activeStop;
        const dayDate = date || tripStartDate.slice(0, 10);
        const dayDestination =
          stop?.city ||
          stop?.name ||
          destination.trim() ||
          (modalMode?.type === 'activity' ? modalMode.entry.destination : '');

        // If a day record already exists on this exact date & destination, append to it instead of duplicating
        const existingSameDay = entries.find(
          (e) =>
            e.day?._id &&
            e.date?.slice(0, 10) === dayDate &&
            normalizePlace(e.destination) === normalizePlace(dayDestination),
        );

        if (existingSameDay?.day?._id) {
          const existingActivities = getEntryActivities(existingSameDay);
          await updateDayMutation.mutateAsync({
            dayId: existingSameDay.day._id,
            data: {
              ...(theme.trim() ? { theme: theme.trim() } : {}),
              activities: activity
                ? sortActivitiesChronologically([...existingActivities, activity])
                : existingActivities,
            },
          });
          setSelectedKey(existingSameDay.key);
        } else {
          const dayNumber =
            modalMode?.type === 'activity'
              ? modalMode.entry.dayNumber
              : entries.length + 1;

          await addDayMutation.mutateAsync({
            dayNumber,
            date: dayDate,
            destination: dayDestination,
            ...(stop?._id || stop?.id ? { stopId: stop._id || stop.id } : {}),
            ...(theme.trim() ? { theme: theme.trim() } : {}),
            activities: activity ? [activity] : [],
          });
        }
      }

      closeModal();
      showToast.success(
        modalMode?.type === 'edit-activity'
          ? 'Activity updated'
          : modalMode?.type === 'activity'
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

  const nextLegLabel = nextEntry
    ? normalizePlace(nextEntry.destination) === normalizePlace(activeEntry?.destination)
      ? `Day ${nextEntry.dayNumber}`
      : `Day ${nextEntry.dayNumber} · ${nextEntry.destination}`
    : null;

  return (
    <section
      className="overflow-hidden border"
      style={{
        borderRadius: 'var(--token-semantic-radii-card)',
        borderColor: 'var(--token-semantic-colors-border-subtle)',
        backgroundColor: 'var(--token-semantic-colors-surface-raised)',
        boxShadow: 'var(--token-semantic-shadows-card)',
      }}
      aria-label="Trip itinerary timeline"
    >
      {/* Top Header */}
      <div
        className="flex items-center justify-between gap-2.5 border-b px-4 py-3 sm:px-5"
        style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <h2
            className="truncate text-lg font-extrabold tracking-tight"
            style={{ color: 'var(--token-semantic-colors-text-primary)' }}
          >
            Itinerary
          </h2>
          {entries.length > 0 ? (
            <Badge variant="neutral" size="sm">
              {entries.length} {entries.length === 1 ? 'day' : 'days'}
            </Badge>
          ) : null}
        </div>

        {canEdit ? (
          <div className="flex shrink-0 items-center gap-1.5">
            {days.length === 0 && stops.length > 0 ? (
              <Button
                variant="outline"
                size="sm"
                isLoading={generateMutation.isPending}
                onClick={() => void handleGenerate()}
                leftIcon={<AppIcon name="sparkles" size={14} />}
              >
                Auto-plan
              </Button>
            ) : null}
            <Button
              variant="primary"
              size="sm"
              onClick={() => openNewDay()}
              leftIcon={<AppIcon name="plus" size={14} />}
            >
              Add day
            </Button>
          </div>
        ) : null}
      </div>

      {entries.length === 0 ? (
        <div className="px-5 py-9 text-center">
          <span
            className="mx-auto grid h-11 w-11 place-items-center rounded-full border"
            style={{
              borderColor: 'var(--token-semantic-colors-border-subtle)',
              backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
              color: 'var(--token-semantic-colors-text-secondary)',
            }}
          >
            <AppIcon name="calendar" size={19} />
          </span>
          <h3
            className="mt-2.5 text-sm font-bold"
            style={{ color: 'var(--token-semantic-colors-text-primary)' }}
          >
            No itinerary days yet
          </h3>
          <p
            className="mx-auto mt-1 max-w-xs text-xs"
            style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
          >
            Add your first day to start organizing places, meals, and transit times.
          </p>
          {canEdit ? (
            <div className="mt-3.5 flex flex-wrap justify-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => openNewDay()}
                leftIcon={<AppIcon name="plus" size={14} />}
              >
                Add Day 1
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/trips/${tripId}/stops/add`)}
                leftIcon={<AppIcon name="map-pin" size={14} />}
              >
                Add destination
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4 p-3.5 sm:p-5">
          {/* 1. Compact Day Pill Carousel */}
          <div
            ref={carouselRef}
            role="tablist"
            aria-label="Select itinerary day"
            className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 scrollbar-none"
            style={{ overscrollBehaviorX: 'contain' }}
          >
            {entries.map((entry, idx) => {
              const isSelected = activeEntry?.key === entry.key;
              const count = getEntryActivities(entry).length;
              return (
                <button
                  key={entry.key}
                  ref={(el) => {
                    dayTabRefs.current[entry.key] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => selectDay(entry.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight' && idx < entries.length - 1) {
                      e.preventDefault();
                      selectDay(entries[idx + 1].key);
                    } else if (e.key === 'ArrowLeft' && idx > 0) {
                      e.preventDefault();
                      selectDay(entries[idx - 1].key);
                    }
                  }}
                  className="flex min-w-[82px] max-w-[104px] shrink-0 snap-start cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl border px-2.5 py-2.5 text-center transition-all"
                  style={{
                    borderColor: isSelected
                      ? 'var(--token-semantic-colors-interaction-primary-default)'
                      : 'var(--token-semantic-colors-border-subtle)',
                    backgroundColor: isSelected
                      ? 'var(--token-semantic-colors-interaction-primary-default)'
                      : 'var(--token-semantic-colors-surface-sunken)',
                    color: isSelected
                      ? 'var(--token-semantic-colors-interaction-on-primary)'
                      : 'var(--token-semantic-colors-text-primary)',
                  }}
                >
                  <span
                    className="text-[10px] font-semibold leading-none"
                    style={{
                      opacity: isSelected ? 0.85 : 1,
                      color: isSelected
                        ? 'var(--token-semantic-colors-interaction-on-primary)'
                        : 'var(--token-semantic-colors-text-tertiary)',
                    }}
                  >
                    {entry.date ? formatShortDate(entry.date) : 'Plan'}
                  </span>

                  <span className="mt-0.5 text-base font-extrabold leading-tight tracking-tight tabular-nums">
                    Day {entry.dayNumber}
                  </span>

                  <span
                    className="w-full truncate text-[10px] font-semibold leading-tight"
                    style={{
                      opacity: isSelected ? 0.92 : 1,
                      color: isSelected
                        ? 'var(--token-semantic-colors-interaction-on-primary)'
                        : 'var(--token-semantic-colors-text-secondary)',
                    }}
                  >
                    {entry.destination}
                  </span>

                  <span
                    className="mt-0.5 text-[9px] font-medium leading-none tabular-nums"
                    style={{
                      opacity: isSelected ? 0.8 : 1,
                      color: isSelected
                        ? 'var(--token-semantic-colors-interaction-on-primary)'
                        : 'var(--token-semantic-colors-text-tertiary)',
                    }}
                  >
                    {count} {count === 1 ? 'stop' : 'stops'}
                  </span>
                </button>
              );
            })}

            {canEdit ? (
              <button
                type="button"
                onClick={() => openNewDay()}
                className="flex min-w-[78px] shrink-0 snap-start cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed px-2.5 py-2.5 text-center transition-colors hover:bg-surface-muted"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-default)',
                  backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                  color: 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                <AppIcon name="plus" size={16} />
                <span className="text-[10px] font-semibold">Add day</span>
              </button>
            ) : null}
          </div>

          {/* 2. Single-Line Day Context Bar */}
          {activeEntry ? (
            <div role="tabpanel" className="space-y-3">
              <div
                className="flex flex-wrap items-center justify-between gap-2 border px-3 py-2"
                style={{
                  borderRadius: 'var(--token-semantic-radii-control)',
                  borderColor: 'var(--token-semantic-colors-border-subtle)',
                  backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                }}
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                  <span className="text-sm">{activeEntry.stop?.emoji || '📍'}</span>
                  <span
                    className="truncate font-bold"
                    style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                  >
                    Day {activeEntry.dayNumber} · {activeEntry.destination}
                  </span>
                  {activeDayEstimatedCost > 0 ? (
                    <Badge variant="neutral" size="sm">
                      {formatCurrency(activeDayEstimatedCost, baseCurrency)}
                    </Badge>
                  ) : null}
                  {nextEntry && nextLegLabel ? (
                    <button
                      type="button"
                      onClick={() => selectDay(nextEntry.key)}
                      className="inline-flex cursor-pointer items-center gap-1 font-semibold hover:underline"
                      style={{ color: 'var(--token-semantic-colors-text-link)' }}
                    >
                      <span>Next: {nextLegLabel}</span>
                      {activeTransport?.time ? <span>({activeTransport.time})</span> : null}
                      <AppIcon name="arrow-right" size={11} />
                    </button>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {canEdit && activeEntry.day?._id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditDay(activeEntry)}
                        aria-label="Edit day"
                        title="Edit day"
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors hover:bg-surface-muted"
                        style={{
                          borderColor: 'var(--token-semantic-colors-border-subtle)',
                          backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                          color: 'var(--token-semantic-colors-text-secondary)',
                        }}
                      >
                        <AppIcon name="pencil" size={12} />
                      </button>
                      <button
                        type="button"
                        disabled={deleteDayMutation.isPending}
                        onClick={() => handleDeleteDay(activeEntry)}
                        aria-label="Delete day"
                        title="Delete day"
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors hover:bg-surface-muted disabled:opacity-50"
                        style={{
                          borderColor: 'var(--token-semantic-colors-border-subtle)',
                          backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                          color: 'var(--token-semantic-colors-text-secondary)',
                        }}
                      >
                        <AppIcon name="trash-2" size={12} />
                      </button>
                    </>
                  ) : null}
                  {activeEntry.stop?._id || activeEntry.stop?.id ? (
                    <button
                      type="button"
                      onClick={() =>
                        router.push(
                          `/trips/${tripId}/stops/${activeEntry.stop?._id || activeEntry.stop?.id}`,
                        )
                      }
                      className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors hover:bg-surface-muted"
                      style={{
                        borderColor: 'var(--token-semantic-colors-border-subtle)',
                        backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                        color: 'var(--token-semantic-colors-text-primary)',
                      }}
                    >
                      <span>Stop</span>
                      <AppIcon name="arrow-right" size={11} />
                    </button>
                  ) : null}
                </div>
              </div>

              {activeEntry.day?.theme ? (
                <div
                  className="flex items-center gap-2 border border-l-4 px-3 py-1.5 text-xs"
                  style={{
                    borderRadius: 'var(--token-semantic-radii-control)',
                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                    borderLeftColor: 'var(--token-semantic-colors-interaction-primary-default)',
                    backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                    color: 'var(--token-semantic-colors-text-secondary)',
                  }}
                >
                  <AppIcon
                    name="sparkles"
                    size={13}
                    color="var(--token-semantic-colors-interaction-primary-default)"
                    className="shrink-0"
                  />
                  <span className="truncate">{activeEntry.day.theme}</span>
                </div>
              ) : null}

              {/* 3. Chronological Time-Column + Activity Cards */}
              <div className="space-y-2.5 pt-0.5">
                {sortedActiveActivities.map(({ item: activity, originalIndex }, idx) => {
                  const timeParts = formatTimeParts(activity.time);
                  return (
                    <div
                      key={activity._id || `${activity.activity}-${originalIndex}`}
                      className="flex items-stretch gap-3"
                    >
                      {/* Left Time Rail */}
                      <div className="flex w-16 shrink-0 flex-col justify-center pt-0.5 text-left tabular-nums">
                        {timeParts ? (
                          <>
                            <span
                              className="text-xs font-extrabold leading-tight"
                              style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                            >
                              {timeParts.primary}
                            </span>
                            {timeParts.period ? (
                              <span
                                className="text-[10px] font-semibold leading-tight"
                                style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
                              >
                                {timeParts.period}
                              </span>
                            ) : null}
                          </>
                        ) : (
                          <span
                            className="text-xs font-bold"
                            style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
                          >
                            #{idx + 1}
                          </span>
                        )}
                      </div>

                      {/* Activity Card */}
                      <div
                        className="flex min-w-0 flex-1 flex-col justify-between gap-2 border p-3 transition-colors hover:bg-surface-muted"
                        style={{
                          borderRadius: 'var(--token-semantic-radii-card)',
                          borderColor: 'var(--token-semantic-colors-border-subtle)',
                          backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex min-w-0 items-start gap-2.5">
                            <span
                              className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border"
                              style={{
                                borderColor: 'var(--token-semantic-colors-border-subtle)',
                                backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                                color: 'var(--token-semantic-colors-interaction-primary-default)',
                              }}
                            >
                              <AppIcon name={getActivityIcon(activity.category)} size={15} />
                            </span>

                            <div className="min-w-0">
                              <p
                                className="truncate text-sm font-bold"
                                style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                              >
                                {activity.activity}
                              </p>
                              <p
                                className="truncate text-xs"
                                style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                              >
                                {activity.location ||
                                  activity.notes ||
                                  getActivityCategoryLabel(activity.category)}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {activity.cost ? (
                              <span
                                className="text-xs font-bold tabular-nums"
                                style={{
                                  ...NUMERIC_STYLE,
                                  color: 'var(--token-semantic-colors-text-primary)',
                                }}
                              >
                                {formatCurrency(
                                  activity.cost,
                                  activity.currency || baseCurrency,
                                )}
                              </span>
                            ) : null}

                            {canEdit && activeEntry.day?._id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openEditActivity(activeEntry, originalIndex, activity)
                                  }
                                  aria-label={`Edit ${activity.activity}`}
                                  title="Edit activity"
                                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors hover:bg-surface-muted"
                                  style={{
                                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                                    backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                                    color: 'var(--token-semantic-colors-text-secondary)',
                                  }}
                                >
                                  <AppIcon name="pencil" size={12} />
                                </button>
                                <button
                                  type="button"
                                  disabled={updateDayMutation.isPending}
                                  onClick={() =>
                                    handleDeleteActivity(
                                      activeEntry,
                                      originalIndex,
                                      activity.activity,
                                    )
                                  }
                                  aria-label={`Remove ${activity.activity}`}
                                  title="Remove activity"
                                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors hover:bg-surface-muted disabled:opacity-50"
                                  style={{
                                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                                    backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                                    color: 'var(--token-semantic-colors-text-tertiary)',
                                  }}
                                >
                                  <AppIcon name="trash-2" size={12} />
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="neutral" size="sm">
                            {getActivityCategoryLabel(activity.category)}
                          </Badge>
                          {activity.location && activity.notes ? (
                            <span
                              className="truncate text-[11px]"
                              style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
                            >
                              {activity.notes}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {sortedActiveActivities.length === 0 && !canEdit ? (
                  <p
                    className="border border-dashed px-3.5 py-4 text-center text-xs"
                    style={{
                      borderRadius: 'var(--token-semantic-radii-card)',
                      borderColor: 'var(--token-semantic-colors-border-default)',
                      color: 'var(--token-semantic-colors-text-secondary)',
                    }}
                  >
                    No activities planned for Day {activeEntry.dayNumber} yet.
                  </p>
                ) : null}

                {/* Inline Dashed "+ Add activity" Slot */}
                {canEdit ? (
                  <div className="flex items-stretch gap-3">
                    <div className="flex w-16 shrink-0 items-center text-left">
                      <span
                        className="text-[11px] font-semibold"
                        style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
                      >
                        Next
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAddActivity(activeEntry)}
                      className="flex min-h-11 flex-1 cursor-pointer items-center gap-2 border border-dashed px-3.5 py-2.5 text-left text-xs font-semibold transition-colors hover:bg-surface-muted"
                      style={{
                        borderRadius: 'var(--token-semantic-radii-card)',
                        borderColor: 'var(--token-semantic-colors-border-default)',
                        backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                        color: 'var(--token-semantic-colors-text-secondary)',
                      }}
                    >
                      <AppIcon
                        name="plus"
                        size={14}
                        color="var(--token-semantic-colors-interaction-primary-default)"
                      />
                      <span>Add activity to Day {activeEntry.dayNumber}</span>
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Add / Edit Day or Activity Modal */}
      <Modal
        isOpen={modalMode !== null}
        onClose={closeModal}
        title={
          modalMode?.type === 'edit-activity'
            ? 'Edit activity'
            : modalMode?.type === 'activity'
              ? 'Add an activity'
              : modalMode?.type === 'edit-day'
                ? 'Edit itinerary day'
                : 'Add an itinerary day'
        }
        description="Build a time-wise day-by-day plan for everyone on the trip."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="itinerary-entry-form"
              isLoading={isSaving}
            >
              Save
            </Button>
          </div>
        }
      >
        <form
          id="itinerary-entry-form"
          onSubmit={(event) => void handleSave(event)}
          className="space-y-4"
        >
          {modalMode?.type !== 'edit-activity' ? (
            stops.length > 0 ? (
              <label
                className="flex flex-col gap-1.5 text-xs font-semibold"
                style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
              >
                Destination
                <select
                  value={selectedStopId}
                  onChange={(event) => {
                    setSelectedStopId(event.target.value);
                    const selected = stops.find(
                      (stop) => (stop._id || stop.id) === event.target.value,
                    );
                    if (selected) {
                      setDestination(selected.city || selected.name);
                      if (
                        modalMode?.type === 'day' &&
                        selected.startDate &&
                        entries.length === 0
                      ) {
                        setDate(selected.startDate.slice(0, 10));
                      }
                    }
                  }}
                  required={modalMode?.type === 'day'}
                  className="w-full border px-3 py-2 font-medium"
                  style={TOKEN_SELECT_STYLE}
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
            )
          ) : null}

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
                label="Day focus / tip (optional)"
                placeholder="e.g. Visit Senso-ji early before 9 AM for a quiet walk"
                value={theme}
                onChangeText={setTheme}
              />
            </>
          ) : null}

          {modalMode?.type !== 'edit-day' ? (
            <div
              className={
                modalMode?.type === 'edit-activity'
                  ? 'space-y-3'
                  : 'border-t pt-4 space-y-3'
              }
              style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
            >
              {modalMode?.type !== 'edit-activity' ? (
                <p
                  className="text-sm font-bold"
                  style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                >
                  {modalMode?.type === 'activity' ? 'Activity details' : 'First activity (optional)'}
                </p>
              ) : null}

              <Input
                label="Activity"
                placeholder="e.g. Visit Meiji Jingu Shrine"
                value={activityName}
                onChangeText={setActivityName}
                required={
                  modalMode?.type === 'activity' || modalMode?.type === 'edit-activity'
                }
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label
                  className="flex flex-col gap-1.5 text-xs font-semibold"
                  style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                >
                  Category
                  <select
                    value={activityCategory}
                    onChange={(e) => setActivityCategory(e.target.value as ActivityCategory)}
                    className="w-full border px-3 py-2 font-medium"
                    style={TOKEN_SELECT_STYLE}
                  >
                    {ACTIVITY_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </label>

                <Input
                  label="Time (optional)"
                  type="time"
                  value={activityTime}
                  onChangeText={setActivityTime}
                />
              </div>

              <Input
                label="Location (optional)"
                placeholder="Address or venue"
                value={activityLocation}
                onChangeText={setActivityLocation}
              />

              <Input
                label="Notes (optional)"
                placeholder="Booking ref, tips, or reminders"
                value={activityNotes}
                onChangeText={setActivityNotes}
              />
            </div>
          ) : null}
        </form>
      </Modal>
    </section>
  );
}

export default TripItineraryTimeline;// 'use client';

// import React, { useCallback, useMemo, useRef, useState } from 'react';
// import { useRouter } from 'next/navigation';
// import {
//   useAddItineraryDay,
//   useDeleteItineraryDay,
//   useGenerateItinerary,
//   useUpdateItineraryDay,
// } from '@/hooks/useTravelPlan';
// import { formatCurrency, formatShortDate } from '@/lib/formatters';
// import { showConfirmDialog } from '@/stores/dialog.store';
// import { showToast } from '@/stores/toast.store';
// import type { IItineraryActivity, IItineraryDay, ITransportDetail } from '@/types/travelPlan.types';
// import type { IStop } from '@/types/trip.types';
// import { AppIcon } from '@/design-system/components/AppIcon';
// import { Badge } from '@/design-system/components/Badge';
// import { Button } from '@/design-system/components/Button';
// import { Input } from '@/design-system/components/Input';
// import { Modal } from '@/design-system/components/Modal';

// interface TimelineEntry {
//   key: string;
//   day?: IItineraryDay;
//   stop?: IStop;
//   dayNumber: number;
//   date?: string;
//   destination: string;
// }

// interface TripItineraryTimelineProps {
//   tripId: string;
//   tripStartDate: string;
//   stops: IStop[];
//   days: IItineraryDay[];
//   transportDetails: ITransportDetail[];
//   baseCurrency: string;
//   canEdit?: boolean;
// }

// type ModalMode =
//   | { type: 'day' }
//   | { type: 'edit-day'; entry: TimelineEntry }
//   | { type: 'activity'; entry: TimelineEntry };

// type ActivityCategory = NonNullable<IItineraryActivity['category']>;

// const ACTIVITY_CATEGORIES: Array<{
//   value: ActivityCategory;
//   label: string;
//   bg: string;
//   text: string;
// }> = [
//   {
//     value: 'sightseeing',
//     label: 'Sightseeing',
//     bg: 'var(--token-semantic-colors-feedback-info-background)',
//     text: 'var(--token-semantic-colors-feedback-info-text)',
//   },
//   {
//     value: 'food',
//     label: 'Dining',
//     bg: 'var(--token-semantic-colors-feedback-warning-background)',
//     text: 'var(--token-semantic-colors-feedback-warning-text)',
//   },
//   {
//     value: 'stay',
//     label: 'Stay',
//     bg: 'var(--token-semantic-colors-feedback-success-background)',
//     text: 'var(--token-semantic-colors-feedback-success-text)',
//   },
//   {
//     value: 'transit',
//     label: 'Transit',
//     bg: 'var(--token-semantic-colors-interaction-primary-soft)',
//     text: 'var(--token-semantic-colors-interaction-primary-default)',
//   },
//   {
//     value: 'shopping',
//     label: 'Shopping',
//     bg: 'var(--token-semantic-colors-surface-sunken)',
//     text: 'var(--token-semantic-colors-text-secondary)',
//   },
//   {
//     value: 'activity',
//     label: 'Activity',
//     bg: 'var(--token-semantic-colors-interaction-primary-soft)',
//     text: 'var(--token-semantic-colors-interaction-primary-default)',
//   },
// ];

// const TOKEN_SELECT_STYLE: React.CSSProperties = {
//   minHeight: 'var(--token-semantic-sizes-touch-target-min)',
//   borderRadius: 'var(--token-semantic-radii-control)',
//   borderColor: 'var(--token-component-colors-input-border)',
//   backgroundColor: 'var(--token-component-colors-input-background)',
//   color: 'var(--token-component-colors-input-text)',
//   fontSize: 'var(--token-semantic-typography-body-size)',
//   outlineColor: 'var(--token-component-colors-input-focus)',
// };

// const NUMERIC_STYLE: React.CSSProperties = {
//   fontFamily: 'var(--token-semantic-typography-numeric-family)',
//   fontVariantNumeric: 'var(--token-semantic-typography-currency-variant)',
// };

// function dayNumberFromDate(date?: string, tripStartDate?: string): number | undefined {
//   if (!date || !tripStartDate) return undefined;
//   const dateValue = new Date(`${date.slice(0, 10)}T00:00:00Z`).getTime();
//   const startValue = new Date(`${tripStartDate.slice(0, 10)}T00:00:00Z`).getTime();
//   if (!Number.isFinite(dateValue) || !Number.isFinite(startValue)) return undefined;
//   return Math.max(1, Math.floor((dateValue - startValue) / 86_400_000) + 1);
// }

// function normalizePlace(value?: string): string {
//   return value?.trim().toLocaleLowerCase() ?? '';
// }

// function getCategoryStyle(category?: IItineraryActivity['category']) {
//   return (
//     ACTIVITY_CATEGORIES.find((item) => item.value === category) ??
//     ACTIVITY_CATEGORIES[ACTIVITY_CATEGORIES.length - 1]
//   );
// }

// function formatTimeDisplay(raw?: string): string | null {
//   if (!raw) return null;
//   const trimmed = raw.trim();
//   if (!trimmed) return null;
//   const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
//   if (match) {
//     const h = Number(match[1]);
//     const m = match[2];
//     if (h >= 0 && h <= 23) {
//       const period = h >= 12 ? 'PM' : 'AM';
//       const hour12 = h % 12 === 0 ? 12 : h % 12;
//       return `${hour12}:${m} ${period}`;
//     }
//   }
//   return trimmed;
// }

// function getEntryActivities(entry: TimelineEntry): IItineraryActivity[] {
//   const activities = entry.day?.activities ?? [];
//   if (activities.length) return activities;

//   const legacyActivities: IItineraryActivity[] = [];
//   if (entry.day?.morningActivity) {
//     legacyActivities.push({
//       time: 'Morning',
//       activity: entry.day.morningActivity,
//       category: 'activity',
//     });
//   }
//   if (entry.day?.afternoonActivity) {
//     legacyActivities.push({
//       time: 'Afternoon',
//       activity: entry.day.afternoonActivity,
//       category: 'activity',
//     });
//   }
//   if (entry.day?.sunsetActivity) {
//     legacyActivities.push({
//       time: 'Sunset',
//       activity: entry.day.sunsetActivity,
//       category: 'sightseeing',
//     });
//   }
//   if (entry.day?.eveningActivity) {
//     legacyActivities.push({
//       time: 'Evening',
//       activity: entry.day.eveningActivity,
//       category: 'food',
//     });
//   }

//   return legacyActivities;
// }

// export function TripItineraryTimeline({
//   tripId,
//   tripStartDate,
//   stops,
//   days,
//   transportDetails,
//   baseCurrency,
//   canEdit = true,
// }: TripItineraryTimelineProps) {
//   const router = useRouter();
//   const carouselRef = useRef<HTMLDivElement>(null);
//   const dayTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

//   const addDayMutation = useAddItineraryDay(tripId);
//   const updateDayMutation = useUpdateItineraryDay(tripId);
//   const deleteDayMutation = useDeleteItineraryDay(tripId);
//   const generateMutation = useGenerateItinerary(tripId);

//   const [selectedKey, setSelectedKey] = useState<string | null>(null);
//   const [modalMode, setModalMode] = useState<ModalMode | null>(null);
//   const [selectedStopId, setSelectedStopId] = useState('');
//   const [date, setDate] = useState(tripStartDate.slice(0, 10));
//   const [destination, setDestination] = useState('');
//   const [theme, setTheme] = useState('');
//   const [activityName, setActivityName] = useState('');
//   const [activityTime, setActivityTime] = useState('');
//   const [activityLocation, setActivityLocation] = useState('');
//   const [activityCategory, setActivityCategory] = useState<ActivityCategory>('activity');

//   const entries = useMemo(() => {
//     const orderedStops = [...stops].sort(
//       (a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER),
//     );
//     const entriesFromDays: TimelineEntry[] = days.map((day, index) => {
//       const stop = orderedStops.find((candidate) => {
//         if (day.stopId) return (candidate._id || candidate.id) === day.stopId;
//         const dayPlace = normalizePlace(day.destination || day.location);
//         return (
//           Boolean(dayPlace) &&
//           [candidate.name, candidate.city].some((place) => normalizePlace(place) === dayPlace)
//         );
//       });
//       return {
//         key: day._id || `${day.date || day.dayNumber || 'day'}-${index}`,
//         day,
//         stop,
//         dayNumber:
//           day.dayNumber ??
//           dayNumberFromDate(day.date, tripStartDate) ??
//           index + 1,
//         date: day.date,
//         destination: day.destination || day.location || stop?.city || stop?.name || 'Trip day',
//       };
//     });

//     const representedStops = new Set(
//       entriesFromDays
//         .map((entry) => entry.stop && (entry.stop._id || entry.stop.id))
//         .filter((id): id is string => Boolean(id)),
//     );
//     const entriesFromStops = orderedStops
//       .filter((stop) => !representedStops.has(stop._id || stop.id || ''))
//       .map((stop, index): TimelineEntry => ({
//         key: stop._id || stop.id || `stop-${index}`,
//         stop,
//         dayNumber:
//           dayNumberFromDate(stop.startDate, tripStartDate) ??
//           stop.order ??
//           entriesFromDays.length + index + 1,
//         date: stop.startDate,
//         destination: stop.city || stop.name,
//       }));

//     return [...entriesFromDays, ...entriesFromStops].sort((a, b) => {
//       if (a.date && b.date && a.date !== b.date) return a.date.localeCompare(b.date);
//       if (a.dayNumber !== b.dayNumber) return a.dayNumber - b.dayNumber;
//       return 0;
//     });
//   }, [days, stops, tripStartDate]);

//   const activeIndex = useMemo(() => {
//     if (entries.length === 0) return -1;
//     if (!selectedKey) return 0;
//     const found = entries.findIndex((entry) => entry.key === selectedKey);
//     return found >= 0 ? found : 0;
//   }, [entries, selectedKey]);

//   const activeEntry = activeIndex >= 0 ? entries[activeIndex] : null;
//   const nextEntry =
//     activeIndex >= 0 && activeIndex < entries.length - 1 ? entries[activeIndex + 1] : null;

//   const activeActivities = useMemo(
//     () => (activeEntry ? getEntryActivities(activeEntry) : []),
//     [activeEntry],
//   );

//   const nextDayActivities = useMemo(
//     () => (nextEntry ? getEntryActivities(nextEntry) : []),
//     [nextEntry],
//   );

//   const activeDayEstimatedCost = useMemo(
//     () => activeActivities.reduce((sum, item) => sum + (Number(item.cost) || 0), 0),
//     [activeActivities],
//   );

//   const activeStop =
//     stops.find((stop) => (stop._id || stop.id) === selectedStopId) ??
//     (modalMode?.type === 'activity' ? modalMode.entry.stop : undefined);
//   const isSaving = addDayMutation.isPending || updateDayMutation.isPending;

//   const selectDay = useCallback((entryKey: string) => {
//     setSelectedKey(entryKey);
//     const node = dayTabRefs.current[entryKey];
//     if (node) {
//       node.scrollIntoView({
//         behavior: 'smooth',
//         inline: 'center',
//         block: 'nearest',
//       });
//     }
//   }, []);

//   const getTransportForLeg = (from: string, to: string, index: number) => {
//     const normalizedFrom = normalizePlace(from);
//     const normalizedTo = normalizePlace(to);
//     return (
//       transportDetails.find(
//         (transport) =>
//           normalizePlace(transport.from) === normalizedFrom &&
//           normalizePlace(transport.to) === normalizedTo,
//       ) ?? transportDetails[index]
//     );
//   };

//   const activeTransport =
//     activeEntry && nextEntry
//       ? getTransportForLeg(activeEntry.destination, nextEntry.destination, activeIndex)
//       : undefined;

//   const openNewDay = (stop?: IStop) => {
//     setSelectedStopId(stop?._id || stop?.id || '');
//     setDate(stop?.startDate?.slice(0, 10) || tripStartDate.slice(0, 10));
//     setDestination(stop?.city || stop?.name || '');
//     setTheme('');
//     setActivityName('');
//     setActivityTime('');
//     setActivityLocation('');
//     setActivityCategory('activity');
//     setModalMode({ type: 'day' });
//   };

//   const openAddActivity = (entry: TimelineEntry) => {
//     setSelectedStopId(entry.stop?._id || entry.stop?.id || '');
//     setDate(entry.date?.slice(0, 10) || tripStartDate.slice(0, 10));
//     setDestination(entry.destination);
//     setTheme(entry.day?.theme || '');
//     setActivityName('');
//     setActivityTime('');
//     setActivityLocation('');
//     setActivityCategory('activity');
//     setModalMode({ type: 'activity', entry });
//   };

//   const openEditDay = (entry: TimelineEntry) => {
//     setSelectedStopId(entry.stop?._id || entry.stop?.id || '');
//     setDate(entry.date?.slice(0, 10) || tripStartDate.slice(0, 10));
//     setDestination(entry.destination);
//     setTheme(entry.day?.theme || '');
//     setActivityName('');
//     setActivityTime('');
//     setActivityLocation('');
//     setActivityCategory('activity');
//     setModalMode({ type: 'edit-day', entry });
//   };

//   const handleDeleteDay = (entry: TimelineEntry) => {
//     const dayId = entry.day?._id;
//     if (!dayId) return;
//     showConfirmDialog({
//       title: 'Delete itinerary day',
//       message: `Remove Day ${entry.dayNumber} (${entry.destination}) from the itinerary?`,
//       confirmLabel: 'Delete',
//       destructive: true,
//       onConfirm: () => {
//         void deleteDayMutation
//           .mutateAsync(dayId)
//           .then(() => {
//             showToast.success('Day removed', 'Itinerary updated.');
//           })
//           .catch((error) => {
//             showToast.fromError(error, 'Could not remove day');
//           });
//       },
//     });
//   };

//   const closeModal = () => setModalMode(null);

//   const handleGenerate = async () => {
//     try {
//       await generateMutation.mutateAsync();
//       showToast.success('Itinerary created', 'Your day-by-day plan is ready to review.');
//     } catch (error) {
//       showToast.fromError(error, 'Could not generate itinerary');
//     }
//   };

//   const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     const activity: IItineraryActivity | undefined = activityName.trim()
//       ? {
//           time: activityTime.trim(),
//           activity: activityName.trim(),
//           category: activityCategory,
//           ...(activityLocation.trim() ? { location: activityLocation.trim() } : {}),
//         }
//       : undefined;

//     try {
//       if (modalMode?.type === 'edit-day' && modalMode.entry.day?._id) {
//         await updateDayMutation.mutateAsync({
//           dayId: modalMode.entry.day._id,
//           data: {
//             date: date || undefined,
//             destination:
//               activeStop?.city ||
//               activeStop?.name ||
//               destination.trim() ||
//               modalMode.entry.destination,
//             ...(activeStop?._id || activeStop?.id
//               ? { stopId: activeStop._id || activeStop.id }
//               : {}),
//             theme: theme.trim(),
//           },
//         });
//       } else if (modalMode?.type === 'activity' && modalMode.entry.day?._id) {
//         const existingActivities = modalMode.entry.day.activities ?? [];
//         await updateDayMutation.mutateAsync({
//           dayId: modalMode.entry.day._id,
//           data: {
//             activities: activity
//               ? [...existingActivities, activity]
//               : existingActivities,
//           },
//         });
//       } else {
//         const stop = activeStop;
//         const dayDate = date || tripStartDate.slice(0, 10);
//         const dayNumber =
//           dayNumberFromDate(dayDate, tripStartDate) ??
//           (modalMode?.type === 'activity'
//             ? modalMode.entry.dayNumber
//             : entries.length + 1);
//         const dayDestination =
//           stop?.city ||
//           stop?.name ||
//           destination.trim() ||
//           (modalMode?.type === 'activity' ? modalMode.entry.destination : '');

//         await addDayMutation.mutateAsync({
//           dayNumber,
//           date: dayDate,
//           destination: dayDestination,
//           ...(stop?._id || stop?.id ? { stopId: stop._id || stop.id } : {}),
//           ...(theme.trim() ? { theme: theme.trim() } : {}),
//           activities: activity ? [activity] : [],
//         });
//       }

//       closeModal();
//       showToast.success(
//         modalMode?.type === 'activity'
//           ? 'Activity added'
//           : modalMode?.type === 'edit-day'
//             ? 'Itinerary day updated'
//             : 'Itinerary day added',
//         'Your trip plan has been updated.',
//       );
//     } catch (error) {
//       showToast.fromError(error, 'Could not save itinerary');
//     }
//   };

//   return (
//     <section
//       className="overflow-hidden border"
//       style={{
//         borderRadius: 'var(--token-semantic-radii-card)',
//         borderColor: 'var(--token-semantic-colors-border-subtle)',
//         backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
//         boxShadow: 'var(--token-semantic-shadows-card)',
//       }}
//       aria-label="Trip itinerary timeline"
//     >
//       {/* Top Bar */}
//       <div
//         className="flex flex-wrap items-center justify-between gap-2.5 border-b px-4 py-3 sm:px-5"
//         style={{
//           borderColor: 'var(--token-semantic-colors-border-subtle)',
//           backgroundColor: 'var(--token-semantic-colors-surface-raised)',
//         }}
//       >
//         <div className="flex min-w-0 items-center gap-2">
//           <span
//             className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold"
//             style={{
//               borderColor: 'var(--token-semantic-colors-border-subtle)',
//               backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
//               color: 'var(--token-semantic-colors-text-primary)',
//             }}
//           >
//             <AppIcon
//               name="calendar"
//               size={13}
//               color="var(--token-semantic-colors-interaction-primary-default)"
//             />
//             <span>Itinerary</span>
//           </span>
//           {entries.length > 0 ? (
//             <Badge variant="neutral" size="sm">
//               {entries.length} {entries.length === 1 ? 'Day' : 'Days'}
//             </Badge>
//           ) : null}
//         </div>

//         {canEdit ? (
//           <div className="flex shrink-0 items-center gap-1.5">
//             {days.length === 0 && stops.length > 0 ? (
//               <Button
//                 variant="outline"
//                 size="sm"
//                 isLoading={generateMutation.isPending}
//                 onClick={() => void handleGenerate()}
//                 leftIcon={<AppIcon name="sparkles" size={14} />}
//               >
//                 Auto-plan
//               </Button>
//             ) : null}
//             <Button
//               variant="primary"
//               size="sm"
//               onClick={() => openNewDay()}
//               leftIcon={<AppIcon name="plus" size={14} />}
//             >
//               Add Day
//             </Button>
//           </div>
//         ) : null}
//       </div>

//       {entries.length === 0 ? (
//         <div className="px-5 py-10 text-center">
//           <span
//             className="mx-auto grid h-11 w-11 place-items-center rounded-full border"
//             style={{
//               borderColor: 'var(--token-semantic-colors-border-subtle)',
//               backgroundColor: 'var(--token-semantic-colors-surface-raised)',
//               color: 'var(--token-semantic-colors-text-secondary)',
//             }}
//           >
//             <AppIcon name="calendar" size={19} />
//           </span>
//           <h3
//             className="mt-3 text-sm font-bold"
//             style={{ color: 'var(--token-semantic-colors-text-primary)' }}
//           >
//             No itinerary days yet
//           </h3>
//           <p
//             className="mx-auto mt-1 max-w-xs text-xs"
//             style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
//           >
//             Add your first day to start organizing places, meals, and transit times.
//           </p>
//           {canEdit ? (
//             <div className="mt-4 flex flex-wrap justify-center gap-2">
//               <Button
//                 variant="primary"
//                 size="sm"
//                 onClick={() => openNewDay()}
//                 leftIcon={<AppIcon name="plus" size={14} />}
//               >
//                 Add Day 1
//               </Button>
//               <Button
//                 variant="outline"
//                 size="sm"
//                 onClick={() => router.push(`/trips/${tripId}/stops/add`)}
//                 leftIcon={<AppIcon name="map-pin" size={14} />}
//               >
//                 Add destination
//               </Button>
//             </div>
//           ) : null}
//         </div>
//       ) : (
//         <div className="space-y-4 p-4 sm:p-5">
//           {/* 1. Vertical Day Pills with Activity-Density Dots */}
//           <div
//             ref={carouselRef}
//             role="tablist"
//             aria-label="Select itinerary day"
//             className="flex snap-x snap-mandatory items-end gap-2 overflow-x-auto pb-1 scrollbar-none"
//             style={{ overscrollBehaviorX: 'contain' }}
//           >
//             {entries.map((entry, idx) => {
//               const isSelected = activeEntry?.key === entry.key;
//               const count = getEntryActivities(entry).length;
//               const dotCount = Math.min(count, 3);

//               return (
//                 <button
//                   key={entry.key}
//                   ref={(el) => {
//                     dayTabRefs.current[entry.key] = el;
//                   }}
//                   type="button"
//                   role="tab"
//                   aria-selected={isSelected}
//                   onClick={() => selectDay(entry.key)}
//                   onKeyDown={(e) => {
//                     if (e.key === 'ArrowRight' && idx < entries.length - 1) {
//                       e.preventDefault();
//                       selectDay(entries[idx + 1].key);
//                     } else if (e.key === 'ArrowLeft' && idx > 0) {
//                       e.preventDefault();
//                       selectDay(entries[idx - 1].key);
//                     }
//                   }}
//                   className={`flex min-w-[68px] max-w-[84px] shrink-0 snap-start cursor-pointer flex-col items-center justify-between rounded-2xl border px-2 transition-all ${
//                     isSelected ? 'py-3' : 'py-2.5'
//                   }`}
//                   style={{
//                     borderColor: isSelected
//                       ? 'var(--token-semantic-colors-interaction-primary-default)'
//                       : 'var(--token-semantic-colors-border-subtle)',
//                     backgroundColor: isSelected
//                       ? 'var(--token-semantic-colors-surface-raised)'
//                       : 'color-mix(in oklab, var(--token-semantic-colors-surface-raised) 70%, transparent)',
//                     boxShadow: isSelected ? 'var(--token-semantic-shadows-raised)' : undefined,
//                   }}
//                 >
//                   {/* Activity Density Dots */}
//                   <span
//                     aria-hidden="true"
//                     className="flex h-2 items-center justify-center gap-0.5"
//                   >
//                     {dotCount > 0 ? (
//                       Array.from({ length: dotCount }).map((_, dotIdx) => (
//                         <span
//                           key={dotIdx}
//                           className="h-1 w-1 rounded-full"
//                           style={{
//                             backgroundColor: isSelected
//                               ? 'var(--token-semantic-colors-interaction-primary-default)'
//                               : 'var(--token-semantic-colors-text-tertiary)',
//                           }}
//                         />
//                       ))
//                     ) : (
//                       <span className="h-1 w-1 rounded-full opacity-0" />
//                     )}
//                   </span>

//                   {/* Day Number */}
//                   <span
//                     className="mt-1 text-base font-extrabold leading-tight tracking-tight tabular-nums"
//                     style={{
//                       ...NUMERIC_STYLE,
//                       color: isSelected
//                         ? 'var(--token-semantic-colors-interaction-primary-default)'
//                         : 'var(--token-semantic-colors-text-primary)',
//                     }}
//                   >
//                     {String(entry.dayNumber).padStart(2, '0')}
//                   </span>

//                   {/* Short Date or Destination */}
//                   <span
//                     className="mt-0.5 w-full truncate text-center text-[10px] font-semibold leading-tight"
//                     style={{
//                       color: isSelected
//                         ? 'var(--token-semantic-colors-text-primary)'
//                         : 'var(--token-semantic-colors-text-tertiary)',
//                     }}
//                   >
//                     {entry.date ? formatShortDate(entry.date) : entry.destination}
//                   </span>

//                   {/* Active Pill Bottom Indicator Bar */}
//                   <span
//                     aria-hidden="true"
//                     className="mt-1.5 h-1 w-5 rounded-full transition-opacity"
//                     style={{
//                       backgroundColor: 'var(--token-semantic-colors-interaction-primary-default)',
//                       opacity: isSelected ? 1 : 0,
//                     }}
//                   />
//                 </button>
//               );
//             })}

//             {canEdit ? (
//               <button
//                 type="button"
//                 onClick={() => openNewDay()}
//                 aria-label="Add day"
//                 className="flex min-w-[64px] shrink-0 snap-start cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed px-2 py-3 text-center transition-colors hover:bg-surface-muted"
//                 style={{
//                   borderColor: 'var(--token-semantic-colors-border-default)',
//                   backgroundColor: 'var(--token-semantic-colors-surface-raised)',
//                   color: 'var(--token-semantic-colors-text-secondary)',
//                 }}
//               >
//                 <AppIcon name="plus" size={16} />
//                 <span className="text-[10px] font-semibold">Add</span>
//               </button>
//             ) : null}
//           </div>

//           {/* 2. Active Day Heading + Quick Controls */}
//           {activeEntry ? (
//             <div role="tabpanel" className="space-y-3">
//               <div className="flex items-center justify-between gap-2 pt-0.5">
//                 <div className="w-16 shrink-0">
//                   {activeDayEstimatedCost > 0 ? (
//                     <span
//                       className="inline-block rounded-full border px-2 py-0.5 text-[11px] font-bold tabular-nums"
//                       style={{
//                         ...NUMERIC_STYLE,
//                         borderColor: 'var(--token-semantic-colors-border-subtle)',
//                         backgroundColor: 'var(--token-semantic-colors-surface-raised)',
//                         color: 'var(--token-semantic-colors-text-primary)',
//                       }}
//                     >
//                       {formatCurrency(activeDayEstimatedCost, baseCurrency)}
//                     </span>
//                   ) : null}
//                 </div>

//                 <div className="min-w-0 flex-1 text-center">
//                   <h3
//                     className="truncate text-base font-extrabold tracking-tight sm:text-lg"
//                     style={{ color: 'var(--token-semantic-colors-text-primary)' }}
//                   >
//                     Day {activeEntry.dayNumber} · {activeEntry.destination}
//                   </h3>
//                   <p
//                     className="truncate text-xs"
//                     style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
//                   >
//                     {[
//                       activeEntry.date ? formatShortDate(activeEntry.date) : null,
//                       activeEntry.day?.theme || null,
//                     ]
//                       .filter(Boolean)
//                       .join(' · ') ||
//                       `${activeActivities.length} ${
//                         activeActivities.length === 1 ? 'activity' : 'activities'
//                       }`}
//                   </p>
//                 </div>

//                 <div className="flex w-16 shrink-0 items-center justify-end gap-1">
//                   {canEdit && activeEntry.day?._id ? (
//                     <>
//                       <button
//                         type="button"
//                         onClick={() => openEditDay(activeEntry)}
//                         aria-label="Edit day"
//                         title="Edit day"
//                         className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors hover:bg-surface-muted"
//                         style={{
//                           borderColor: 'var(--token-semantic-colors-border-subtle)',
//                           backgroundColor: 'var(--token-semantic-colors-surface-raised)',
//                           color: 'var(--token-semantic-colors-text-secondary)',
//                         }}
//                       >
//                         <AppIcon name="pencil" size={12} />
//                       </button>
//                       <button
//                         type="button"
//                         disabled={deleteDayMutation.isPending}
//                         onClick={() => handleDeleteDay(activeEntry)}
//                         aria-label="Delete day"
//                         title="Delete day"
//                         className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors hover:bg-surface-muted disabled:opacity-50"
//                         style={{
//                           borderColor: 'var(--token-semantic-colors-border-subtle)',
//                           backgroundColor: 'var(--token-semantic-colors-surface-raised)',
//                           color: 'var(--token-semantic-colors-text-secondary)',
//                         }}
//                       >
//                         <AppIcon name="trash-2" size={12} />
//                       </button>
//                     </>
//                   ) : null}
//                   {activeEntry.stop?._id || activeEntry.stop?.id ? (
//                     <button
//                       type="button"
//                       onClick={() =>
//                         router.push(
//                           `/trips/${tripId}/stops/${activeEntry.stop?._id || activeEntry.stop?.id}`,
//                         )
//                       }
//                       aria-label="Open stop details"
//                       title="Stop details"
//                       className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors hover:bg-surface-muted"
//                       style={{
//                         borderColor: 'var(--token-semantic-colors-border-subtle)',
//                         backgroundColor: 'var(--token-semantic-colors-surface-raised)',
//                         color: 'var(--token-semantic-colors-text-primary)',
//                       }}
//                     >
//                       <AppIcon name="arrow-right" size={12} />
//                     </button>
//                   ) : null}
//                 </div>
//               </div>

//               {/* 3. Grouped Single-Card Schedule (Hairline-Divided Rows) */}
//               <div
//                 className="overflow-hidden border"
//                 style={{
//                   borderRadius: 'var(--token-semantic-radii-card)',
//                   borderColor: 'var(--token-semantic-colors-border-subtle)',
//                   backgroundColor: 'var(--token-semantic-colors-surface-raised)',
//                   boxShadow: 'var(--token-semantic-shadows-card)',
//                 }}
//               >
//                 {activeActivities.length === 0 ? (
//                   <div className="px-4 py-7 text-center">
//                     <p
//                       className="text-sm font-bold"
//                       style={{ color: 'var(--token-semantic-colors-text-primary)' }}
//                     >
//                       No activities planned yet
//                     </p>
//                     <p
//                       className="mt-1 text-xs"
//                       style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
//                     >
//                       {canEdit
//                         ? `Add sightseeing, dining, or transit stops for ${activeEntry.destination}.`
//                         : `Nothing scheduled for Day ${activeEntry.dayNumber}.`}
//                     </p>
//                   </div>
//                 ) : (
//                   <div>
//                     {activeActivities.map((activity, idx) => {
//                       const catStyle = getCategoryStyle(activity.category);
//                       const timeLabel = formatTimeDisplay(activity.time);

//                       return (
//                         <div
//                           key={activity._id || `${activity.activity}-${idx}`}
//                           className="flex items-start justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surface-muted"
//                           style={
//                             idx > 0
//                               ? {
//                                   borderTop:
//                                     '1px solid var(--token-semantic-colors-border-subtle)',
//                                 }
//                               : undefined
//                           }
//                         >
//                           {/* Left: Colored Category Tag + Title + Location */}
//                           <div className="min-w-0 flex-1 space-y-1">
//                             <span
//                               className="inline-block rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wide"
//                               style={{
//                                 backgroundColor: catStyle.bg,
//                                 color: catStyle.text,
//                               }}
//                             >
//                               {catStyle.label}
//                             </span>

//                             <p
//                               className="text-sm font-bold leading-snug"
//                               style={{ color: 'var(--token-semantic-colors-text-primary)' }}
//                             >
//                               {activity.activity}
//                             </p>

//                             {activity.location || activity.notes ? (
//                               <p
//                                 className="truncate text-xs"
//                                 style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
//                               >
//                                 {[activity.location, activity.notes]
//                                   .filter(Boolean)
//                                   .join(' · ')}
//                               </p>
//                             ) : null}
//                           </div>

//                           {/* Right: Time + Cost / Sequence */}
//                           <div
//                             className="shrink-0 pt-0.5 text-right tabular-nums"
//                             style={NUMERIC_STYLE}
//                           >
//                             <p
//                               className="text-xs font-bold"
//                               style={{ color: 'var(--token-semantic-colors-text-primary)' }}
//                             >
//                               {timeLabel || `Stop #${idx + 1}`}
//                             </p>
//                             {activity.cost ? (
//                               <p
//                                 className="mt-0.5 text-[11px] font-semibold"
//                                 style={{
//                                   color:
//                                     'var(--token-semantic-colors-interaction-primary-default)',
//                                 }}
//                               >
//                                 {formatCurrency(
//                                   activity.cost,
//                                   activity.currency || baseCurrency,
//                                 )}
//                               </p>
//                             ) : timeLabel ? (
//                               <p
//                                 className="mt-0.5 text-[11px]"
//                                 style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
//                               >
//                                 Stop #{idx + 1}
//                               </p>
//                             ) : null}
//                           </div>
//                         </div>
//                       );
//                     })}
//                   </div>
//                 )}

//                 {/* Inline Add Activity Row inside the Grouped Card */}
//                 {canEdit ? (
//                   <button
//                     type="button"
//                     onClick={() => openAddActivity(activeEntry)}
//                     className="flex w-full cursor-pointer items-center justify-center gap-2 border-t px-4 py-3 text-xs font-bold transition-colors hover:bg-surface-muted"
//                     style={{
//                       borderColor: 'var(--token-semantic-colors-border-subtle)',
//                       backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
//                       color: 'var(--token-semantic-colors-interaction-primary-default)',
//                     }}
//                   >
//                     <AppIcon name="plus" size={14} />
//                     <span>Add activity to Day {activeEntry.dayNumber}</span>
//                   </button>
//                 ) : null}
//               </div>

//               {/* 4. Next-Day Peek Card (Tap to Advance) */}
//               {nextEntry ? (
//                 <div className="space-y-2 pt-1">
//                   <div className="text-center">
//                     <p
//                       className="text-xs font-bold"
//                       style={{ color: 'var(--token-semantic-colors-text-primary)' }}
//                     >
//                       Up Next · Day {nextEntry.dayNumber}
//                     </p>
//                     <p
//                       className="text-[11px]"
//                       style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
//                     >
//                       {nextEntry.date ? formatShortDate(nextEntry.date) : nextEntry.destination}
//                     </p>
//                   </div>

//                   <button
//                     type="button"
//                     onClick={() => selectDay(nextEntry.key)}
//                     className="flex w-full cursor-pointer items-center justify-between gap-3 border px-4 py-3 text-left transition-colors hover:bg-surface-muted"
//                     style={{
//                       borderRadius: 'var(--token-semantic-radii-card)',
//                       borderColor: 'var(--token-semantic-colors-border-subtle)',
//                       backgroundColor: 'var(--token-semantic-colors-surface-raised)',
//                     }}
//                   >
//                     <div className="min-w-0 space-y-1">
//                       <span
//                         className="inline-block rounded-md px-2 py-0.5 text-[10px] font-bold"
//                         style={{
//                           backgroundColor:
//                             'var(--token-semantic-colors-interaction-primary-soft)',
//                           color:
//                             'var(--token-semantic-colors-interaction-primary-default)',
//                         }}
//                       >
//                         {activeTransport
//                           ? `${activeTransport.type || 'Transit'} Leg`
//                           : 'Next Destination'}
//                       </span>
//                       <p
//                         className="truncate text-sm font-bold"
//                         style={{ color: 'var(--token-semantic-colors-text-primary)' }}
//                       >
//                         {nextDayActivities[0]?.activity || nextEntry.destination}
//                       </p>
//                       <p
//                         className="truncate text-xs"
//                         style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
//                       >
//                         {activeTransport?.operator
//                           ? `${activeTransport.operator} · ${nextEntry.destination}`
//                           : `${nextEntry.destination} · ${nextDayActivities.length} ${
//                               nextDayActivities.length === 1 ? 'activity' : 'activities'
//                             }`}
//                       </p>
//                     </div>

//                     <div className="flex shrink-0 items-center gap-2">
//                       {activeTransport?.time ? (
//                         <span
//                           className="text-xs font-bold tabular-nums"
//                           style={{
//                             ...NUMERIC_STYLE,
//                             color: 'var(--token-semantic-colors-text-secondary)',
//                           }}
//                         >
//                           {activeTransport.time}
//                         </span>
//                       ) : null}
//                       <span
//                         className="grid h-8 w-8 place-items-center rounded-full"
//                         style={{
//                           backgroundColor:
//                             'var(--token-semantic-colors-interaction-primary-default)',
//                           color:
//                             'var(--token-semantic-colors-interaction-on-primary)',
//                         }}
//                       >
//                         <AppIcon name="arrow-right" size={14} />
//                       </span>
//                     </div>
//                   </button>
//                 </div>
//               ) : null}
//             </div>
//           ) : null}
//         </div>
//       )}

//       {/* Add / Edit Day or Activity Modal */}
//       <Modal
//         isOpen={modalMode !== null}
//         onClose={closeModal}
//         title={
//           modalMode?.type === 'activity'
//             ? 'Add an activity'
//             : modalMode?.type === 'edit-day'
//               ? 'Edit itinerary day'
//               : 'Add an itinerary day'
//         }
//         description="Build a day-by-day plan for everyone on the trip."
//         footer={
//           <div className="flex justify-end gap-2">
//             <Button variant="outline" size="sm" onClick={closeModal}>
//               Cancel
//             </Button>
//             <Button
//               variant="primary"
//               size="sm"
//               type="submit"
//               form="itinerary-entry-form"
//               isLoading={isSaving}
//             >
//               Save
//             </Button>
//           </div>
//         }
//       >
//         <form
//           id="itinerary-entry-form"
//           onSubmit={(event) => void handleSave(event)}
//           className="space-y-4"
//         >
//           {stops.length > 0 ? (
//             <label
//               className="flex flex-col gap-1.5 text-xs font-semibold"
//               style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
//             >
//               Destination
//               <select
//                 value={selectedStopId}
//                 onChange={(event) => {
//                   setSelectedStopId(event.target.value);
//                   const selected = stops.find(
//                     (stop) => (stop._id || stop.id) === event.target.value,
//                   );
//                   if (selected) {
//                     setDestination(selected.city || selected.name);
//                     if (modalMode?.type === 'day' && selected.startDate) {
//                       setDate(selected.startDate.slice(0, 10));
//                     }
//                   }
//                 }}
//                 required={modalMode?.type === 'day'}
//                 className="w-full border px-3 py-2 font-medium"
//                 style={TOKEN_SELECT_STYLE}
//               >
//                 <option value="">Choose a destination</option>
//                 {stops.map((stop) => (
//                   <option key={stop._id || stop.id} value={stop._id || stop.id}>
//                     {stop.city || stop.name}
//                   </option>
//                 ))}
//               </select>
//             </label>
//           ) : (
//             <Input
//               label="Destination"
//               placeholder="City or place"
//               value={destination}
//               onChangeText={setDestination}
//               required={modalMode?.type === 'day'}
//             />
//           )}

//           {modalMode?.type === 'day' || modalMode?.type === 'edit-day' ? (
//             <>
//               <Input
//                 label="Date"
//                 type="date"
//                 value={date}
//                 onChangeText={setDate}
//                 required
//               />
//               <Input
//                 label="Day focus / tip (optional)"
//                 placeholder="e.g. Visit Senso-ji early before 9 AM for a quiet walk"
//                 value={theme}
//                 onChangeText={setTheme}
//               />
//             </>
//           ) : null}

//           {modalMode?.type !== 'edit-day' ? (
//             <div
//               className="border-t pt-4"
//               style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
//             >
//               <p
//                 className="mb-3 text-sm font-bold"
//                 style={{ color: 'var(--token-semantic-colors-text-primary)' }}
//               >
//                 {modalMode?.type === 'activity' ? 'Activity details' : 'First activity (optional)'}
//               </p>
//               <div className="space-y-3">
//                 <Input
//                   label="Activity"
//                   placeholder="e.g. Visit Meiji Jingu Shrine"
//                   value={activityName}
//                   onChangeText={setActivityName}
//                   required={modalMode?.type === 'activity'}
//                 />

//                 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
//                   <label
//                     className="flex flex-col gap-1.5 text-xs font-semibold"
//                     style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
//                   >
//                     Category
//                     <select
//                       value={activityCategory}
//                       onChange={(e) => setActivityCategory(e.target.value as ActivityCategory)}
//                       className="w-full border px-3 py-2 font-medium"
//                       style={TOKEN_SELECT_STYLE}
//                     >
//                       {ACTIVITY_CATEGORIES.map((cat) => (
//                         <option key={cat.value} value={cat.value}>
//                           {cat.label}
//                         </option>
//                       ))}
//                     </select>
//                   </label>

//                   <Input
//                     label="Time (optional)"
//                     type="time"
//                     value={activityTime}
//                     onChangeText={setActivityTime}
//                   />
//                 </div>

//                 <Input
//                   label="Location (optional)"
//                   placeholder="Address or venue"
//                   value={activityLocation}
//                   onChangeText={setActivityLocation}
//                 />
//               </div>
//             </div>
//           ) : null}
//         </form>
//       </Modal>
//     </section>
//   );
// }

// export default TripItineraryTimeline;// 'use client';

// // import React, { useCallback, useMemo, useRef, useState } from 'react';
// // import { useRouter } from 'next/navigation';
// // import {
// //   useAddItineraryDay,
// //   useDeleteItineraryDay,
// //   useGenerateItinerary,
// //   useUpdateItineraryDay,
// // } from '@/hooks/useTravelPlan';
// // import { formatCurrency, formatShortDate } from '@/lib/formatters';
// // import { showConfirmDialog } from '@/stores/dialog.store';
// // import { showToast } from '@/stores/toast.store';
// // import type { IItineraryActivity, IItineraryDay, ITransportDetail } from '@/types/travelPlan.types';
// // import type { IStop } from '@/types/trip.types';
// // import { AppIcon } from '@/design-system/components/AppIcon';
// // import { Badge } from '@/design-system/components/Badge';
// // import { Button } from '@/design-system/components/Button';
// // import { Input } from '@/design-system/components/Input';
// // import { Modal } from '@/design-system/components/Modal';

// // interface TimelineEntry {
// //   key: string;
// //   day?: IItineraryDay;
// //   stop?: IStop;
// //   dayNumber: number;
// //   date?: string;
// //   destination: string;
// // }

// // interface TripItineraryTimelineProps {
// //   tripId: string;
// //   tripStartDate: string;
// //   stops: IStop[];
// //   days: IItineraryDay[];
// //   transportDetails: ITransportDetail[];
// //   baseCurrency: string;
// //   canEdit?: boolean;
// // }

// // type ModalMode =
// //   | { type: 'day' }
// //   | { type: 'edit-day'; entry: TimelineEntry }
// //   | { type: 'activity'; entry: TimelineEntry };

// // type ActivityCategory = NonNullable<IItineraryActivity['category']>;

// // const ACTIVITY_CATEGORIES: Array<{ value: ActivityCategory; label: string }> = [
// //   { value: 'activity', label: 'Activity' },
// //   { value: 'sightseeing', label: 'Sightseeing' },
// //   { value: 'food', label: 'Dining / Food' },
// //   { value: 'stay', label: 'Stay / Check-in' },
// //   { value: 'transit', label: 'Transit' },
// //   { value: 'shopping', label: 'Shopping' },
// // ];

// // const TOKEN_SELECT_STYLE: React.CSSProperties = {
// //   minHeight: 'var(--token-semantic-sizes-touch-target-min)',
// //   borderRadius: 'var(--token-semantic-radii-control)',
// //   borderColor: 'var(--token-component-colors-input-border)',
// //   backgroundColor: 'var(--token-component-colors-input-background)',
// //   color: 'var(--token-component-colors-input-text)',
// //   fontSize: 'var(--token-semantic-typography-body-size)',
// //   outlineColor: 'var(--token-component-colors-input-focus)',
// // };

// // const NUMERIC_STYLE: React.CSSProperties = {
// //   fontFamily: 'var(--token-semantic-typography-numeric-family)',
// //   fontVariantNumeric: 'var(--token-semantic-typography-currency-variant)',
// // };

// // function dayNumberFromDate(date?: string, tripStartDate?: string): number | undefined {
// //   if (!date || !tripStartDate) return undefined;
// //   const dateValue = new Date(`${date.slice(0, 10)}T00:00:00Z`).getTime();
// //   const startValue = new Date(`${tripStartDate.slice(0, 10)}T00:00:00Z`).getTime();
// //   if (!Number.isFinite(dateValue) || !Number.isFinite(startValue)) return undefined;
// //   return Math.max(1, Math.floor((dateValue - startValue) / 86_400_000) + 1);
// // }

// // function normalizePlace(value?: string): string {
// //   return value?.trim().toLocaleLowerCase() ?? '';
// // }

// // function getActivityIcon(category?: IItineraryActivity['category']): string {
// //   switch (category) {
// //     case 'food':
// //       return 'utensils';
// //     case 'stay':
// //       return 'hotel';
// //     case 'transit':
// //       return 'plane';
// //     case 'sightseeing':
// //       return 'camera';
// //     case 'shopping':
// //       return 'shopping-bag';
// //     default:
// //       return 'compass';
// //   }
// // }

// // function getActivityCategoryLabel(category?: IItineraryActivity['category']): string {
// //   const found = ACTIVITY_CATEGORIES.find((item) => item.value === category);
// //   return found ? found.label : 'Activity';
// // }

// // function formatTimeParts(raw?: string): { primary: string; period?: string } | null {
// //   if (!raw) return null;
// //   const trimmed = raw.trim();
// //   if (!trimmed) return null;
// //   const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
// //   if (match) {
// //     const h = Number(match[1]);
// //     const m = match[2];
// //     if (h >= 0 && h <= 23) {
// //       const period = h >= 12 ? 'PM' : 'AM';
// //       const hour12 = h % 12 === 0 ? 12 : h % 12;
// //       return { primary: `${String(hour12).padStart(2, '0')}:${m}`, period };
// //     }
// //   }
// //   return { primary: trimmed };
// // }

// // function getEntryActivities(entry: TimelineEntry): IItineraryActivity[] {
// //   const activities = entry.day?.activities ?? [];
// //   if (activities.length) return activities;

// //   const legacyActivities: IItineraryActivity[] = [];
// //   if (entry.day?.morningActivity) {
// //     legacyActivities.push({
// //       time: 'Morning',
// //       activity: entry.day.morningActivity,
// //       category: 'activity',
// //     });
// //   }
// //   if (entry.day?.afternoonActivity) {
// //     legacyActivities.push({
// //       time: 'Afternoon',
// //       activity: entry.day.afternoonActivity,
// //       category: 'activity',
// //     });
// //   }
// //   if (entry.day?.sunsetActivity) {
// //     legacyActivities.push({
// //       time: 'Sunset',
// //       activity: entry.day.sunsetActivity,
// //       category: 'sightseeing',
// //     });
// //   }
// //   if (entry.day?.eveningActivity) {
// //     legacyActivities.push({
// //       time: 'Evening',
// //       activity: entry.day.eveningActivity,
// //       category: 'food',
// //     });
// //   }

// //   return legacyActivities;
// // }

// // export function TripItineraryTimeline({
// //   tripId,
// //   tripStartDate,
// //   stops,
// //   days,
// //   transportDetails,
// //   baseCurrency,
// //   canEdit = true,
// // }: TripItineraryTimelineProps) {
// //   const router = useRouter();
// //   const carouselRef = useRef<HTMLDivElement>(null);
// //   const dayTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

// //   const addDayMutation = useAddItineraryDay(tripId);
// //   const updateDayMutation = useUpdateItineraryDay(tripId);
// //   const deleteDayMutation = useDeleteItineraryDay(tripId);
// //   const generateMutation = useGenerateItinerary(tripId);

// //   const [selectedKey, setSelectedKey] = useState<string | null>(null);
// //   const [modalMode, setModalMode] = useState<ModalMode | null>(null);
// //   const [selectedStopId, setSelectedStopId] = useState('');
// //   const [date, setDate] = useState(tripStartDate.slice(0, 10));
// //   const [destination, setDestination] = useState('');
// //   const [theme, setTheme] = useState('');
// //   const [activityName, setActivityName] = useState('');
// //   const [activityTime, setActivityTime] = useState('');
// //   const [activityLocation, setActivityLocation] = useState('');
// //   const [activityCategory, setActivityCategory] = useState<ActivityCategory>('activity');

// //   const entries = useMemo(() => {
// //     const orderedStops = [...stops].sort(
// //       (a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER),
// //     );
// //     const entriesFromDays: TimelineEntry[] = days.map((day, index) => {
// //       const stop = orderedStops.find((candidate) => {
// //         if (day.stopId) return (candidate._id || candidate.id) === day.stopId;
// //         const dayPlace = normalizePlace(day.destination || day.location);
// //         return (
// //           Boolean(dayPlace) &&
// //           [candidate.name, candidate.city].some((place) => normalizePlace(place) === dayPlace)
// //         );
// //       });
// //       return {
// //         key: day._id || `${day.date || day.dayNumber || 'day'}-${index}`,
// //         day,
// //         stop,
// //         dayNumber:
// //           day.dayNumber ??
// //           dayNumberFromDate(day.date, tripStartDate) ??
// //           index + 1,
// //         date: day.date,
// //         destination: day.destination || day.location || stop?.city || stop?.name || 'Trip day',
// //       };
// //     });

// //     const representedStops = new Set(
// //       entriesFromDays
// //         .map((entry) => entry.stop && (entry.stop._id || entry.stop.id))
// //         .filter((id): id is string => Boolean(id)),
// //     );
// //     const entriesFromStops = orderedStops
// //       .filter((stop) => !representedStops.has(stop._id || stop.id || ''))
// //       .map((stop, index): TimelineEntry => ({
// //         key: stop._id || stop.id || `stop-${index}`,
// //         stop,
// //         dayNumber:
// //           dayNumberFromDate(stop.startDate, tripStartDate) ??
// //           stop.order ??
// //           entriesFromDays.length + index + 1,
// //         date: stop.startDate,
// //         destination: stop.city || stop.name,
// //       }));

// //     return [...entriesFromDays, ...entriesFromStops].sort((a, b) => {
// //       if (a.date && b.date && a.date !== b.date) return a.date.localeCompare(b.date);
// //       if (a.dayNumber !== b.dayNumber) return a.dayNumber - b.dayNumber;
// //       return 0;
// //     });
// //   }, [days, stops, tripStartDate]);

// //   const activeIndex = useMemo(() => {
// //     if (entries.length === 0) return -1;
// //     if (!selectedKey) return 0;
// //     const found = entries.findIndex((entry) => entry.key === selectedKey);
// //     return found >= 0 ? found : 0;
// //   }, [entries, selectedKey]);

// //   const activeEntry = activeIndex >= 0 ? entries[activeIndex] : null;
// //   const nextEntry =
// //     activeIndex >= 0 && activeIndex < entries.length - 1 ? entries[activeIndex + 1] : null;

// //   const activeActivities = useMemo(
// //     () => (activeEntry ? getEntryActivities(activeEntry) : []),
// //     [activeEntry],
// //   );

// //   const activeDayEstimatedCost = useMemo(
// //     () => activeActivities.reduce((sum, item) => sum + (Number(item.cost) || 0), 0),
// //     [activeActivities],
// //   );

// //   const activeStop =
// //     stops.find((stop) => (stop._id || stop.id) === selectedStopId) ??
// //     (modalMode?.type === 'activity' ? modalMode.entry.stop : undefined);
// //   const isSaving = addDayMutation.isPending || updateDayMutation.isPending;

// //   const selectDay = useCallback((entryKey: string) => {
// //     setSelectedKey(entryKey);
// //     const node = dayTabRefs.current[entryKey];
// //     if (node) {
// //       node.scrollIntoView({
// //         behavior: 'smooth',
// //         inline: 'center',
// //         block: 'nearest',
// //       });
// //     }
// //   }, []);

// //   const getTransportForLeg = (from: string, to: string, index: number) => {
// //     const normalizedFrom = normalizePlace(from);
// //     const normalizedTo = normalizePlace(to);
// //     return (
// //       transportDetails.find(
// //         (transport) =>
// //           normalizePlace(transport.from) === normalizedFrom &&
// //           normalizePlace(transport.to) === normalizedTo,
// //       ) ?? transportDetails[index]
// //     );
// //   };

// //   const activeTransport =
// //     activeEntry && nextEntry
// //       ? getTransportForLeg(activeEntry.destination, nextEntry.destination, activeIndex)
// //       : undefined;

// //   const openNewDay = (stop?: IStop) => {
// //     setSelectedStopId(stop?._id || stop?.id || '');
// //     setDate(stop?.startDate?.slice(0, 10) || tripStartDate.slice(0, 10));
// //     setDestination(stop?.city || stop?.name || '');
// //     setTheme('');
// //     setActivityName('');
// //     setActivityTime('');
// //     setActivityLocation('');
// //     setActivityCategory('activity');
// //     setModalMode({ type: 'day' });
// //   };

// //   const openAddActivity = (entry: TimelineEntry) => {
// //     setSelectedStopId(entry.stop?._id || entry.stop?.id || '');
// //     setDate(entry.date?.slice(0, 10) || tripStartDate.slice(0, 10));
// //     setDestination(entry.destination);
// //     setTheme(entry.day?.theme || '');
// //     setActivityName('');
// //     setActivityTime('');
// //     setActivityLocation('');
// //     setActivityCategory('activity');
// //     setModalMode({ type: 'activity', entry });
// //   };

// //   const openEditDay = (entry: TimelineEntry) => {
// //     setSelectedStopId(entry.stop?._id || entry.stop?.id || '');
// //     setDate(entry.date?.slice(0, 10) || tripStartDate.slice(0, 10));
// //     setDestination(entry.destination);
// //     setTheme(entry.day?.theme || '');
// //     setActivityName('');
// //     setActivityTime('');
// //     setActivityLocation('');
// //     setActivityCategory('activity');
// //     setModalMode({ type: 'edit-day', entry });
// //   };

// //   const handleDeleteDay = (entry: TimelineEntry) => {
// //     const dayId = entry.day?._id;
// //     if (!dayId) return;
// //     showConfirmDialog({
// //       title: 'Delete itinerary day',
// //       message: `Remove Day ${entry.dayNumber} (${entry.destination}) from the itinerary?`,
// //       confirmLabel: 'Delete',
// //       destructive: true,
// //       onConfirm: () => {
// //         void deleteDayMutation
// //           .mutateAsync(dayId)
// //           .then(() => {
// //             showToast.success('Day removed', 'Itinerary updated.');
// //           })
// //           .catch((error) => {
// //             showToast.fromError(error, 'Could not remove day');
// //           });
// //       },
// //     });
// //   };

// //   const closeModal = () => setModalMode(null);

// //   const handleGenerate = async () => {
// //     try {
// //       await generateMutation.mutateAsync();
// //       showToast.success('Itinerary created', 'Your day-by-day plan is ready to review.');
// //     } catch (error) {
// //       showToast.fromError(error, 'Could not generate itinerary');
// //     }
// //   };

// //   const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
// //     event.preventDefault();
// //     const activity: IItineraryActivity | undefined = activityName.trim()
// //       ? {
// //           time: activityTime.trim(),
// //           activity: activityName.trim(),
// //           category: activityCategory,
// //           ...(activityLocation.trim() ? { location: activityLocation.trim() } : {}),
// //         }
// //       : undefined;

// //     try {
// //       if (modalMode?.type === 'edit-day' && modalMode.entry.day?._id) {
// //         await updateDayMutation.mutateAsync({
// //           dayId: modalMode.entry.day._id,
// //           data: {
// //             date: date || undefined,
// //             destination:
// //               activeStop?.city ||
// //               activeStop?.name ||
// //               destination.trim() ||
// //               modalMode.entry.destination,
// //             ...(activeStop?._id || activeStop?.id
// //               ? { stopId: activeStop._id || activeStop.id }
// //               : {}),
// //             theme: theme.trim(),
// //           },
// //         });
// //       } else if (modalMode?.type === 'activity' && modalMode.entry.day?._id) {
// //         const existingActivities = modalMode.entry.day.activities ?? [];
// //         await updateDayMutation.mutateAsync({
// //           dayId: modalMode.entry.day._id,
// //           data: {
// //             activities: activity
// //               ? [...existingActivities, activity]
// //               : existingActivities,
// //           },
// //         });
// //       } else {
// //         const stop = activeStop;
// //         const dayDate = date || tripStartDate.slice(0, 10);
// //         const dayNumber =
// //           dayNumberFromDate(dayDate, tripStartDate) ??
// //           (modalMode?.type === 'activity'
// //             ? modalMode.entry.dayNumber
// //             : entries.length + 1);
// //         const dayDestination =
// //           stop?.city ||
// //           stop?.name ||
// //           destination.trim() ||
// //           (modalMode?.type === 'activity' ? modalMode.entry.destination : '');

// //         await addDayMutation.mutateAsync({
// //           dayNumber,
// //           date: dayDate,
// //           destination: dayDestination,
// //           ...(stop?._id || stop?.id ? { stopId: stop._id || stop.id } : {}),
// //           ...(theme.trim() ? { theme: theme.trim() } : {}),
// //           activities: activity ? [activity] : [],
// //         });
// //       }

// //       closeModal();
// //       showToast.success(
// //         modalMode?.type === 'activity'
// //           ? 'Activity added'
// //           : modalMode?.type === 'edit-day'
// //             ? 'Itinerary day updated'
// //             : 'Itinerary day added',
// //         'Your trip plan has been updated.',
// //       );
// //     } catch (error) {
// //       showToast.fromError(error, 'Could not save itinerary');
// //     }
// //   };

// //   return (
// //     <section
// //       className="overflow-hidden border"
// //       style={{
// //         borderRadius: 'var(--token-semantic-radii-card)',
// //         borderColor: 'var(--token-semantic-colors-border-subtle)',
// //         backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// //         boxShadow: 'var(--token-semantic-shadows-card)',
// //       }}
// //       aria-label="Trip itinerary timeline"
// //     >
// //       {/* Top Header */}
// //       <div
// //         className="flex items-center justify-between gap-2.5 border-b px-4 py-3 sm:px-5"
// //         style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
// //       >
// //         <div className="flex min-w-0 items-center gap-2.5">
// //           <h2
// //             className="truncate text-lg font-extrabold tracking-tight"
// //             style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// //           >
// //             Itinerary
// //           </h2>
// //           {entries.length > 0 ? (
// //             <Badge variant="neutral" size="sm">
// //               {entries.length} {entries.length === 1 ? 'day' : 'days'}
// //             </Badge>
// //           ) : null}
// //         </div>

// //         {canEdit ? (
// //           <div className="flex shrink-0 items-center gap-1.5">
// //             {days.length === 0 && stops.length > 0 ? (
// //               <Button
// //                 variant="outline"
// //                 size="sm"
// //                 isLoading={generateMutation.isPending}
// //                 onClick={() => void handleGenerate()}
// //                 leftIcon={<AppIcon name="sparkles" size={14} />}
// //               >
// //                 Auto-plan
// //               </Button>
// //             ) : null}
// //             <button
// //               type="button"
// //               onClick={() => openNewDay()}
// //               aria-label="Add itinerary day"
// //               title="Add itinerary day"
// //               className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-90"
// //               style={{
// //                 backgroundColor: 'var(--token-semantic-colors-interaction-primary-default)',
// //                 color: 'var(--token-semantic-colors-interaction-on-primary)',
// //               }}
// //             >
// //               <AppIcon name="calendar" size={16} />
// //             </button>
// //           </div>
// //         ) : null}
// //       </div>

// //       {entries.length === 0 ? (
// //         <div className="px-5 py-9 text-center">
// //           <span
// //             className="mx-auto grid h-11 w-11 place-items-center rounded-full border"
// //             style={{
// //               borderColor: 'var(--token-semantic-colors-border-subtle)',
// //               backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
// //               color: 'var(--token-semantic-colors-text-secondary)',
// //             }}
// //           >
// //             <AppIcon name="calendar" size={19} />
// //           </span>
// //           <h3
// //             className="mt-2.5 text-sm font-bold"
// //             style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// //           >
// //             No itinerary days yet
// //           </h3>
// //           <p
// //             className="mx-auto mt-1 max-w-xs text-xs"
// //             style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// //           >
// //             Add your first day to start organizing places, meals, and transit times.
// //           </p>
// //           {canEdit ? (
// //             <div className="mt-3.5 flex flex-wrap justify-center gap-2">
// //               <Button
// //                 variant="primary"
// //                 size="sm"
// //                 onClick={() => openNewDay()}
// //                 leftIcon={<AppIcon name="plus" size={14} />}
// //               >
// //                 Add Day 1
// //               </Button>
// //               <Button
// //                 variant="outline"
// //                 size="sm"
// //                 onClick={() => router.push(`/trips/${tripId}/stops/add`)}
// //                 leftIcon={<AppIcon name="map-pin" size={14} />}
// //               >
// //                 Add destination
// //               </Button>
// //             </div>
// //           ) : null}
// //         </div>
// //       ) : (
// //         <div className="space-y-4 p-3.5 sm:p-5">
// //           {/* 1. Compact Day Pill Carousel */}
// //           <div
// //             ref={carouselRef}
// //             role="tablist"
// //             aria-label="Select itinerary day"
// //             className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 scrollbar-none"
// //             style={{ overscrollBehaviorX: 'contain' }}
// //           >
// //             {entries.map((entry, idx) => {
// //               const isSelected = activeEntry?.key === entry.key;
// //               const count = getEntryActivities(entry).length;
// //               return (
// //                 <button
// //                   key={entry.key}
// //                   ref={(el) => {
// //                     dayTabRefs.current[entry.key] = el;
// //                   }}
// //                   type="button"
// //                   role="tab"
// //                   aria-selected={isSelected}
// //                   onClick={() => selectDay(entry.key)}
// //                   onKeyDown={(e) => {
// //                     if (e.key === 'ArrowRight' && idx < entries.length - 1) {
// //                       e.preventDefault();
// //                       selectDay(entries[idx + 1].key);
// //                     } else if (e.key === 'ArrowLeft' && idx > 0) {
// //                       e.preventDefault();
// //                       selectDay(entries[idx - 1].key);
// //                     }
// //                   }}
// //                   className="flex min-w-[78px] max-w-[96px] shrink-0 snap-start cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl border px-2 py-2.5 text-center transition-all"
// //                   style={{
// //                     borderColor: isSelected
// //                       ? 'var(--token-semantic-colors-interaction-primary-default)'
// //                       : 'var(--token-semantic-colors-border-subtle)',
// //                     backgroundColor: isSelected
// //                       ? 'var(--token-semantic-colors-interaction-primary-default)'
// //                       : 'var(--token-semantic-colors-surface-sunken)',
// //                     color: isSelected
// //                       ? 'var(--token-semantic-colors-interaction-on-primary)'
// //                       : 'var(--token-semantic-colors-text-primary)',
// //                   }}
// //                 >
// //                   <span
// //                     className="text-[10px] font-semibold leading-none"
// //                     style={{
// //                       opacity: isSelected ? 0.85 : 1,
// //                       color: isSelected
// //                         ? 'var(--token-semantic-colors-interaction-on-primary)'
// //                         : 'var(--token-semantic-colors-text-tertiary)',
// //                     }}
// //                   >
// //                     {entry.date ? formatShortDate(entry.date) : 'Plan'}
// //                   </span>

// //                   <span className="mt-0.5 text-base font-extrabold leading-tight tracking-tight tabular-nums">
// //                     Day {entry.dayNumber}
// //                   </span>

// //                   <span
// //                     className="w-full truncate text-[10px] font-semibold leading-tight"
// //                     style={{
// //                       opacity: isSelected ? 0.92 : 1,
// //                       color: isSelected
// //                         ? 'var(--token-semantic-colors-interaction-on-primary)'
// //                         : 'var(--token-semantic-colors-text-secondary)',
// //                     }}
// //                   >
// //                     {entry.destination}
// //                   </span>

// //                   <span
// //                     className="mt-0.5 text-[9px] font-medium leading-none tabular-nums"
// //                     style={{
// //                       opacity: isSelected ? 0.8 : 1,
// //                       color: isSelected
// //                         ? 'var(--token-semantic-colors-interaction-on-primary)'
// //                         : 'var(--token-semantic-colors-text-tertiary)',
// //                     }}
// //                   >
// //                     {count} {count === 1 ? 'stop' : 'stops'}
// //                   </span>
// //                 </button>
// //               );
// //             })}

// //             {canEdit ? (
// //               <button
// //                 type="button"
// //                 onClick={() => openNewDay()}
// //                 className="flex min-w-[74px] shrink-0 snap-start cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed px-2 py-2.5 text-center transition-colors hover:bg-surface-muted"
// //                 style={{
// //                   borderColor: 'var(--token-semantic-colors-border-default)',
// //                   backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// //                   color: 'var(--token-semantic-colors-text-secondary)',
// //                 }}
// //               >
// //                 <AppIcon name="plus" size={16} />
// //                 <span className="text-[10px] font-semibold">Add day</span>
// //               </button>
// //             ) : null}
// //           </div>

// //           {/* 2. Single-Line Day Context Bar */}
// //           {activeEntry ? (
// //             <div role="tabpanel" className="space-y-3">
// //               <div
// //                 className="flex flex-wrap items-center justify-between gap-2 border px-3 py-2"
// //                 style={{
// //                   borderRadius: 'var(--token-semantic-radii-control)',
// //                   borderColor: 'var(--token-semantic-colors-border-subtle)',
// //                   backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
// //                 }}
// //               >
// //                 <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
// //                   <span className="text-sm">{activeEntry.stop?.emoji || '📍'}</span>
// //                   <span
// //                     className="truncate font-bold"
// //                     style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// //                   >
// //                     {activeEntry.destination}
// //                   </span>
// //                   {activeDayEstimatedCost > 0 ? (
// //                     <Badge variant="neutral" size="sm">
// //                       {formatCurrency(activeDayEstimatedCost, baseCurrency)}
// //                     </Badge>
// //                   ) : null}
// //                   {nextEntry ? (
// //                     <button
// //                       type="button"
// //                       onClick={() => selectDay(nextEntry.key)}
// //                       className="inline-flex cursor-pointer items-center gap-1 font-semibold hover:underline"
// //                       style={{ color: 'var(--token-semantic-colors-text-link)' }}
// //                     >
// //                       <span>Next: {nextEntry.destination}</span>
// //                       {activeTransport?.time ? <span>({activeTransport.time})</span> : null}
// //                       <AppIcon name="arrow-right" size={11} />
// //                     </button>
// //                   ) : null}
// //                 </div>

// //                 <div className="flex shrink-0 items-center gap-1">
// //                   {canEdit && activeEntry.day?._id ? (
// //                     <>
// //                       <button
// //                         type="button"
// //                         onClick={() => openEditDay(activeEntry)}
// //                         aria-label="Edit day"
// //                         title="Edit day"
// //                         className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors hover:bg-surface-muted"
// //                         style={{
// //                           borderColor: 'var(--token-semantic-colors-border-subtle)',
// //                           backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// //                           color: 'var(--token-semantic-colors-text-secondary)',
// //                         }}
// //                       >
// //                         <AppIcon name="pencil" size={12} />
// //                       </button>
// //                       <button
// //                         type="button"
// //                         disabled={deleteDayMutation.isPending}
// //                         onClick={() => handleDeleteDay(activeEntry)}
// //                         aria-label="Delete day"
// //                         title="Delete day"
// //                         className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors hover:bg-surface-muted disabled:opacity-50"
// //                         style={{
// //                           borderColor: 'var(--token-semantic-colors-border-subtle)',
// //                           backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// //                           color: 'var(--token-semantic-colors-text-secondary)',
// //                         }}
// //                       >
// //                         <AppIcon name="trash-2" size={12} />
// //                       </button>
// //                     </>
// //                   ) : null}
// //                   {activeEntry.stop?._id || activeEntry.stop?.id ? (
// //                     <button
// //                       type="button"
// //                       onClick={() =>
// //                         router.push(
// //                           `/trips/${tripId}/stops/${activeEntry.stop?._id || activeEntry.stop?.id}`,
// //                         )
// //                       }
// //                       className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors hover:bg-surface-muted"
// //                       style={{
// //                         borderColor: 'var(--token-semantic-colors-border-subtle)',
// //                         backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// //                         color: 'var(--token-semantic-colors-text-primary)',
// //                       }}
// //                     >
// //                       <span>Stop</span>
// //                       <AppIcon name="arrow-right" size={11} />
// //                     </button>
// //                   ) : null}
// //                 </div>
// //               </div>

// //               {activeEntry.day?.theme ? (
// //                 <div
// //                   className="flex items-center gap-2 border border-l-4 px-3 py-1.5 text-xs"
// //                   style={{
// //                     borderRadius: 'var(--token-semantic-radii-control)',
// //                     borderColor: 'var(--token-semantic-colors-border-subtle)',
// //                     borderLeftColor: 'var(--token-semantic-colors-interaction-primary-default)',
// //                     backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
// //                     color: 'var(--token-semantic-colors-text-secondary)',
// //                   }}
// //                 >
// //                   <AppIcon
// //                     name="sparkles"
// //                     size={13}
// //                     color="var(--token-semantic-colors-interaction-primary-default)"
// //                     className="shrink-0"
// //                   />
// //                   <span className="truncate">{activeEntry.day.theme}</span>
// //                 </div>
// //               ) : null}

// //               {/* 3. Clean Time-Column + Activity Cards */}
// //               <div className="space-y-2.5 pt-0.5">
// //                 {activeActivities.map((activity, idx) => {
// //                   const timeParts = formatTimeParts(activity.time);
// //                   return (
// //                     <div
// //                       key={activity._id || `${activity.activity}-${idx}`}
// //                       className="flex items-stretch gap-3"
// //                     >
// //                       {/* Left Time Rail */}
// //                       <div className="flex w-13 shrink-0 flex-col justify-center pt-0.5 text-left tabular-nums">
// //                         {timeParts ? (
// //                           <>
// //                             <span
// //                               className="text-xs font-extrabold leading-tight"
// //                               style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// //                             >
// //                               {timeParts.primary}
// //                             </span>
// //                             {timeParts.period ? (
// //                               <span
// //                                 className="text-[10px] font-semibold leading-tight"
// //                                 style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
// //                               >
// //                                 {timeParts.period}
// //                               </span>
// //                             ) : null}
// //                           </>
// //                         ) : (
// //                           <span
// //                             className="text-xs font-bold"
// //                             style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
// //                           >
// //                             #{idx + 1}
// //                           </span>
// //                         )}
// //                       </div>

// //                       {/* Activity Card */}
// //                       <div
// //                         className="flex min-w-0 flex-1 flex-col justify-between gap-2 border p-3 transition-colors hover:bg-surface-muted"
// //                         style={{
// //                           borderRadius: 'var(--token-semantic-radii-card)',
// //                           borderColor: 'var(--token-semantic-colors-border-subtle)',
// //                           backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
// //                         }}
// //                       >
// //                         <div className="flex items-start justify-between gap-2.5">
// //                           <div className="flex min-w-0 items-start gap-2.5">
// //                             <span
// //                               className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border"
// //                               style={{
// //                                 borderColor: 'var(--token-semantic-colors-border-subtle)',
// //                                 backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// //                                 color: 'var(--token-semantic-colors-interaction-primary-default)',
// //                               }}
// //                             >
// //                               <AppIcon name={getActivityIcon(activity.category)} size={15} />
// //                             </span>

// //                             <div className="min-w-0">
// //                               <p
// //                                 className="truncate text-sm font-bold"
// //                                 style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// //                               >
// //                                 {activity.activity}
// //                               </p>
// //                               <p
// //                                 className="truncate text-xs"
// //                                 style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// //                               >
// //                                 {activity.location ||
// //                                   activity.notes ||
// //                                   getActivityCategoryLabel(activity.category)}
// //                               </p>
// //                             </div>
// //                           </div>

// //                           {activity.cost ? (
// //                             <span
// //                               className="shrink-0 text-xs font-bold tabular-nums"
// //                               style={{
// //                                 ...NUMERIC_STYLE,
// //                                 color: 'var(--token-semantic-colors-text-primary)',
// //                               }}
// //                             >
// //                               {formatCurrency(activity.cost, activity.currency || baseCurrency)}
// //                             </span>
// //                           ) : null}
// //                         </div>

// //                         <div className="flex flex-wrap items-center justify-between gap-2">
// //                           <Badge variant="neutral" size="sm">
// //                             {getActivityCategoryLabel(activity.category)}
// //                           </Badge>
// //                           {activity.location && activity.notes ? (
// //                             <span
// //                               className="truncate text-[11px]"
// //                               style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
// //                             >
// //                               {activity.notes}
// //                             </span>
// //                           ) : null}
// //                         </div>
// //                       </div>
// //                     </div>
// //                   );
// //                 })}

// //                 {/* Inline Dashed "+ Add activity" Slot (Always Accessible) */}
// //                 {canEdit ? (
// //                   <div className="flex items-stretch gap-3">
// //                     <div className="flex w-13 shrink-0 items-center text-left">
// //                       <span
// //                         className="text-[11px] font-semibold"
// //                         style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
// //                       >
// //                         Next
// //                       </span>
// //                     </div>
// //                     <button
// //                       type="button"
// //                       onClick={() => openAddActivity(activeEntry)}
// //                       className="flex min-h-11 flex-1 cursor-pointer items-center gap-2 border border-dashed px-3.5 py-2.5 text-left text-xs font-semibold transition-colors hover:bg-surface-muted"
// //                       style={{
// //                         borderRadius: 'var(--token-semantic-radii-card)',
// //                         borderColor: 'var(--token-semantic-colors-border-default)',
// //                         backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// //                         color: 'var(--token-semantic-colors-text-secondary)',
// //                       }}
// //                     >
// //                       <AppIcon
// //                         name="plus"
// //                         size={14}
// //                         color="var(--token-semantic-colors-interaction-primary-default)"
// //                       />
// //                       <span>Add activity to Day {activeEntry.dayNumber}</span>
// //                     </button>
// //                   </div>
// //                 ) : null}
// //               </div>
// //             </div>
// //           ) : null}
// //         </div>
// //       )}

// //       {/* Add / Edit Day or Activity Modal */}
// //       <Modal
// //         isOpen={modalMode !== null}
// //         onClose={closeModal}
// //         title={
// //           modalMode?.type === 'activity'
// //             ? 'Add an activity'
// //             : modalMode?.type === 'edit-day'
// //               ? 'Edit itinerary day'
// //               : 'Add an itinerary day'
// //         }
// //         description="Build a day-by-day plan for everyone on the trip."
// //         footer={
// //           <div className="flex justify-end gap-2">
// //             <Button variant="outline" size="sm" onClick={closeModal}>
// //               Cancel
// //             </Button>
// //             <Button
// //               variant="primary"
// //               size="sm"
// //               type="submit"
// //               form="itinerary-entry-form"
// //               isLoading={isSaving}
// //             >
// //               Save
// //             </Button>
// //           </div>
// //         }
// //       >
// //         <form
// //           id="itinerary-entry-form"
// //           onSubmit={(event) => void handleSave(event)}
// //           className="space-y-4"
// //         >
// //           {stops.length > 0 ? (
// //             <label
// //               className="flex flex-col gap-1.5 text-xs font-semibold"
// //               style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// //             >
// //               Destination
// //               <select
// //                 value={selectedStopId}
// //                 onChange={(event) => {
// //                   setSelectedStopId(event.target.value);
// //                   const selected = stops.find(
// //                     (stop) => (stop._id || stop.id) === event.target.value,
// //                   );
// //                   if (selected) {
// //                     setDestination(selected.city || selected.name);
// //                     if (modalMode?.type === 'day' && selected.startDate) {
// //                       setDate(selected.startDate.slice(0, 10));
// //                     }
// //                   }
// //                 }}
// //                 required={modalMode?.type === 'day'}
// //                 className="w-full border px-3 py-2 font-medium"
// //                 style={TOKEN_SELECT_STYLE}
// //               >
// //                 <option value="">Choose a destination</option>
// //                 {stops.map((stop) => (
// //                   <option key={stop._id || stop.id} value={stop._id || stop.id}>
// //                     {stop.city || stop.name}
// //                   </option>
// //                 ))}
// //               </select>
// //             </label>
// //           ) : (
// //             <Input
// //               label="Destination"
// //               placeholder="City or place"
// //               value={destination}
// //               onChangeText={setDestination}
// //               required={modalMode?.type === 'day'}
// //             />
// //           )}

// //           {modalMode?.type === 'day' || modalMode?.type === 'edit-day' ? (
// //             <>
// //               <Input
// //                 label="Date"
// //                 type="date"
// //                 value={date}
// //                 onChangeText={setDate}
// //                 required
// //               />
// //               <Input
// //                 label="Day focus / tip (optional)"
// //                 placeholder="e.g. Visit Senso-ji early before 9 AM for a quiet walk"
// //                 value={theme}
// //                 onChangeText={setTheme}
// //               />
// //             </>
// //           ) : null}

// //           {modalMode?.type !== 'edit-day' ? (
// //             <div
// //               className="border-t pt-4"
// //               style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
// //             >
// //               <p
// //                 className="mb-3 text-sm font-bold"
// //                 style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// //               >
// //                 {modalMode?.type === 'activity' ? 'Activity details' : 'First activity (optional)'}
// //               </p>
// //               <div className="space-y-3">
// //                 <Input
// //                   label="Activity"
// //                   placeholder="e.g. Visit Meiji Jingu Shrine"
// //                   value={activityName}
// //                   onChangeText={setActivityName}
// //                   required={modalMode?.type === 'activity'}
// //                 />

// //                 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
// //                   <label
// //                     className="flex flex-col gap-1.5 text-xs font-semibold"
// //                     style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// //                   >
// //                     Category
// //                     <select
// //                       value={activityCategory}
// //                       onChange={(e) => setActivityCategory(e.target.value as ActivityCategory)}
// //                       className="w-full border px-3 py-2 font-medium"
// //                       style={TOKEN_SELECT_STYLE}
// //                     >
// //                       {ACTIVITY_CATEGORIES.map((cat) => (
// //                         <option key={cat.value} value={cat.value}>
// //                           {cat.label}
// //                         </option>
// //                       ))}
// //                     </select>
// //                   </label>

// //                   <Input
// //                     label="Time (optional)"
// //                     type="time"
// //                     value={activityTime}
// //                     onChangeText={setActivityTime}
// //                   />
// //                 </div>

// //                 <Input
// //                   label="Location (optional)"
// //                   placeholder="Address or venue"
// //                   value={activityLocation}
// //                   onChangeText={setActivityLocation}
// //                 />
// //               </div>
// //             </div>
// //           ) : null}
// //         </form>
// //       </Modal>
// //     </section>
// //   );
// // }

// // export default TripItineraryTimeline;// 'use client';

// // // import React, { useCallback, useMemo, useRef, useState } from 'react';
// // // import { useRouter } from 'next/navigation';
// // // import {
// // //   useAddItineraryDay,
// // //   useDeleteItineraryDay,
// // //   useGenerateItinerary,
// // //   useUpdateItineraryDay,
// // // } from '@/hooks/useTravelPlan';
// // // import { formatCurrency, formatShortDate } from '@/lib/formatters';
// // // import { showConfirmDialog } from '@/stores/dialog.store';
// // // import { showToast } from '@/stores/toast.store';
// // // import type { IItineraryActivity, IItineraryDay, ITransportDetail } from '@/types/travelPlan.types';
// // // import type { IStop } from '@/types/trip.types';
// // // import { AppIcon } from '@/design-system/components/AppIcon';
// // // import { Badge } from '@/design-system/components/Badge';
// // // import { Button } from '@/design-system/components/Button';
// // // import { Input } from '@/design-system/components/Input';
// // // import { Modal } from '@/design-system/components/Modal';

// // // interface TimelineEntry {
// // //   key: string;
// // //   day?: IItineraryDay;
// // //   stop?: IStop;
// // //   dayNumber: number;
// // //   date?: string;
// // //   destination: string;
// // // }

// // // interface TripItineraryTimelineProps {
// // //   tripId: string;
// // //   tripStartDate: string;
// // //   stops: IStop[];
// // //   days: IItineraryDay[];
// // //   transportDetails: ITransportDetail[];
// // //   baseCurrency: string;
// // //   canEdit?: boolean;
// // // }

// // // type ModalMode =
// // //   | { type: 'day' }
// // //   | { type: 'edit-day'; entry: TimelineEntry }
// // //   | { type: 'activity'; entry: TimelineEntry };

// // // type ActivityCategory = NonNullable<IItineraryActivity['category']>;

// // // const ACTIVITY_CATEGORIES: Array<{ value: ActivityCategory; label: string }> = [
// // //   { value: 'activity', label: 'Activity' },
// // //   { value: 'sightseeing', label: 'Sightseeing' },
// // //   { value: 'food', label: 'Dining / Food' },
// // //   { value: 'stay', label: 'Stay / Check-in' },
// // //   { value: 'transit', label: 'Transit' },
// // //   { value: 'shopping', label: 'Shopping' },
// // // ];

// // // const TOKEN_SELECT_STYLE: React.CSSProperties = {
// // //   minHeight: 'var(--token-semantic-sizes-touch-target-min)',
// // //   borderRadius: 'var(--token-semantic-radii-control)',
// // //   borderColor: 'var(--token-component-colors-input-border)',
// // //   backgroundColor: 'var(--token-component-colors-input-background)',
// // //   color: 'var(--token-component-colors-input-text)',
// // //   fontSize: 'var(--token-semantic-typography-body-size)',
// // //   outlineColor: 'var(--token-component-colors-input-focus)',
// // // };

// // // const NUMERIC_STYLE: React.CSSProperties = {
// // //   fontFamily: 'var(--token-semantic-typography-numeric-family)',
// // //   fontVariantNumeric: 'var(--token-semantic-typography-currency-variant)',
// // // };

// // // function dayNumberFromDate(date?: string, tripStartDate?: string): number | undefined {
// // //   if (!date || !tripStartDate) return undefined;
// // //   const dateValue = new Date(`${date.slice(0, 10)}T00:00:00Z`).getTime();
// // //   const startValue = new Date(`${tripStartDate.slice(0, 10)}T00:00:00Z`).getTime();
// // //   if (!Number.isFinite(dateValue) || !Number.isFinite(startValue)) return undefined;
// // //   return Math.max(1, Math.floor((dateValue - startValue) / 86_400_000) + 1);
// // // }

// // // function normalizePlace(value?: string): string {
// // //   return value?.trim().toLocaleLowerCase() ?? '';
// // // }

// // // function getActivityIcon(category?: IItineraryActivity['category']): string {
// // //   switch (category) {
// // //     case 'food':
// // //       return 'utensils';
// // //     case 'stay':
// // //       return 'hotel';
// // //     case 'transit':
// // //       return 'plane';
// // //     case 'sightseeing':
// // //       return 'camera';
// // //     case 'shopping':
// // //       return 'shopping-bag';
// // //     default:
// // //       return 'compass';
// // //   }
// // // }

// // // function getActivityCategoryLabel(category?: IItineraryActivity['category']): string {
// // //   const found = ACTIVITY_CATEGORIES.find((item) => item.value === category);
// // //   return found ? found.label : 'Activity';
// // // }

// // // function getEntryActivities(entry: TimelineEntry): IItineraryActivity[] {
// // //   const activities = entry.day?.activities ?? [];
// // //   if (activities.length) return activities;

// // //   const legacyActivities: IItineraryActivity[] = [];
// // //   if (entry.day?.morningActivity) {
// // //     legacyActivities.push({
// // //       time: 'Morning',
// // //       activity: entry.day.morningActivity,
// // //       category: 'activity',
// // //     });
// // //   }
// // //   if (entry.day?.afternoonActivity) {
// // //     legacyActivities.push({
// // //       time: 'Afternoon',
// // //       activity: entry.day.afternoonActivity,
// // //       category: 'activity',
// // //     });
// // //   }
// // //   if (entry.day?.sunsetActivity) {
// // //     legacyActivities.push({
// // //       time: 'Sunset',
// // //       activity: entry.day.sunsetActivity,
// // //       category: 'sightseeing',
// // //     });
// // //   }
// // //   if (entry.day?.eveningActivity) {
// // //     legacyActivities.push({
// // //       time: 'Evening',
// // //       activity: entry.day.eveningActivity,
// // //       category: 'food',
// // //     });
// // //   }

// // //   return legacyActivities;
// // // }

// // // export function TripItineraryTimeline({
// // //   tripId,
// // //   tripStartDate,
// // //   stops,
// // //   days,
// // //   transportDetails,
// // //   baseCurrency,
// // //   canEdit = true,
// // // }: TripItineraryTimelineProps) {
// // //   const router = useRouter();
// // //   const carouselRef = useRef<HTMLDivElement>(null);
// // //   const dayTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

// // //   const addDayMutation = useAddItineraryDay(tripId);
// // //   const updateDayMutation = useUpdateItineraryDay(tripId);
// // //   const deleteDayMutation = useDeleteItineraryDay(tripId);
// // //   const generateMutation = useGenerateItinerary(tripId);

// // //   const [selectedKey, setSelectedKey] = useState<string | null>(null);
// // //   const [modalMode, setModalMode] = useState<ModalMode | null>(null);
// // //   const [selectedStopId, setSelectedStopId] = useState('');
// // //   const [date, setDate] = useState(tripStartDate.slice(0, 10));
// // //   const [destination, setDestination] = useState('');
// // //   const [theme, setTheme] = useState('');
// // //   const [activityName, setActivityName] = useState('');
// // //   const [activityTime, setActivityTime] = useState('');
// // //   const [activityLocation, setActivityLocation] = useState('');
// // //   const [activityCategory, setActivityCategory] = useState<ActivityCategory>('activity');

// // //   const entries = useMemo(() => {
// // //     const orderedStops = [...stops].sort(
// // //       (a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER),
// // //     );
// // //     const entriesFromDays: TimelineEntry[] = days.map((day, index) => {
// // //       const stop = orderedStops.find((candidate) => {
// // //         if (day.stopId) return (candidate._id || candidate.id) === day.stopId;
// // //         const dayPlace = normalizePlace(day.destination || day.location);
// // //         return (
// // //           Boolean(dayPlace) &&
// // //           [candidate.name, candidate.city].some((place) => normalizePlace(place) === dayPlace)
// // //         );
// // //       });
// // //       return {
// // //         key: day._id || `${day.date || day.dayNumber || 'day'}-${index}`,
// // //         day,
// // //         stop,
// // //         dayNumber:
// // //           day.dayNumber ??
// // //           dayNumberFromDate(day.date, tripStartDate) ??
// // //           index + 1,
// // //         date: day.date,
// // //         destination: day.destination || day.location || stop?.city || stop?.name || 'Trip day',
// // //       };
// // //     });

// // //     const representedStops = new Set(
// // //       entriesFromDays
// // //         .map((entry) => entry.stop && (entry.stop._id || entry.stop.id))
// // //         .filter((id): id is string => Boolean(id)),
// // //     );
// // //     const entriesFromStops = orderedStops
// // //       .filter((stop) => !representedStops.has(stop._id || stop.id || ''))
// // //       .map((stop, index): TimelineEntry => ({
// // //         key: stop._id || stop.id || `stop-${index}`,
// // //         stop,
// // //         dayNumber:
// // //           dayNumberFromDate(stop.startDate, tripStartDate) ??
// // //           stop.order ??
// // //           entriesFromDays.length + index + 1,
// // //         date: stop.startDate,
// // //         destination: stop.city || stop.name,
// // //       }));

// // //     return [...entriesFromDays, ...entriesFromStops].sort((a, b) => {
// // //       if (a.date && b.date && a.date !== b.date) return a.date.localeCompare(b.date);
// // //       if (a.dayNumber !== b.dayNumber) return a.dayNumber - b.dayNumber;
// // //       return 0;
// // //     });
// // //   }, [days, stops, tripStartDate]);

// // //   const activeIndex = useMemo(() => {
// // //     if (entries.length === 0) return -1;
// // //     if (!selectedKey) return 0;
// // //     const found = entries.findIndex((entry) => entry.key === selectedKey);
// // //     return found >= 0 ? found : 0;
// // //   }, [entries, selectedKey]);

// // //   const activeEntry = activeIndex >= 0 ? entries[activeIndex] : null;
// // //   const nextEntry = activeIndex >= 0 && activeIndex < entries.length - 1 ? entries[activeIndex + 1] : null;

// // //   const activeActivities = useMemo(
// // //     () => (activeEntry ? getEntryActivities(activeEntry) : []),
// // //     [activeEntry],
// // //   );

// // //   const activeDayEstimatedCost = useMemo(
// // //     () => activeActivities.reduce((sum, item) => sum + (Number(item.cost) || 0), 0),
// // //     [activeActivities],
// // //   );

// // //   const activeStop =
// // //     stops.find((stop) => (stop._id || stop.id) === selectedStopId) ??
// // //     (modalMode?.type === 'activity' ? modalMode.entry.stop : undefined);
// // //   const isSaving = addDayMutation.isPending || updateDayMutation.isPending;

// // //   const selectDay = useCallback((entryKey: string) => {
// // //     setSelectedKey(entryKey);
// // //     const node = dayTabRefs.current[entryKey];
// // //     if (node) {
// // //       node.scrollIntoView({
// // //         behavior: 'smooth',
// // //         inline: 'center',
// // //         block: 'nearest',
// // //       });
// // //     }
// // //   }, []);

// // //   const scrollCarousel = (direction: 'prev' | 'next') => {
// // //     const el = carouselRef.current;
// // //     if (!el) return;
// // //     el.scrollBy({
// // //       left: direction === 'next' ? 280 : -280,
// // //       behavior: 'smooth',
// // //     });
// // //   };

// // //   const getTransportForLeg = (from: string, to: string, index: number) => {
// // //     const normalizedFrom = normalizePlace(from);
// // //     const normalizedTo = normalizePlace(to);
// // //     return (
// // //       transportDetails.find(
// // //         (transport) =>
// // //           normalizePlace(transport.from) === normalizedFrom &&
// // //           normalizePlace(transport.to) === normalizedTo,
// // //       ) ?? transportDetails[index]
// // //     );
// // //   };

// // //   const activeTransport =
// // //     activeEntry && nextEntry
// // //       ? getTransportForLeg(activeEntry.destination, nextEntry.destination, activeIndex)
// // //       : undefined;

// // //   const openNewDay = (stop?: IStop) => {
// // //     setSelectedStopId(stop?._id || stop?.id || '');
// // //     setDate(stop?.startDate?.slice(0, 10) || tripStartDate.slice(0, 10));
// // //     setDestination(stop?.city || stop?.name || '');
// // //     setTheme('');
// // //     setActivityName('');
// // //     setActivityTime('');
// // //     setActivityLocation('');
// // //     setActivityCategory('activity');
// // //     setModalMode({ type: 'day' });
// // //   };

// // //   const openAddActivity = (entry: TimelineEntry) => {
// // //     setSelectedStopId(entry.stop?._id || entry.stop?.id || '');
// // //     setDate(entry.date?.slice(0, 10) || tripStartDate.slice(0, 10));
// // //     setDestination(entry.destination);
// // //     setTheme(entry.day?.theme || '');
// // //     setActivityName('');
// // //     setActivityTime('');
// // //     setActivityLocation('');
// // //     setActivityCategory('activity');
// // //     setModalMode({ type: 'activity', entry });
// // //   };

// // //   const openEditDay = (entry: TimelineEntry) => {
// // //     setSelectedStopId(entry.stop?._id || entry.stop?.id || '');
// // //     setDate(entry.date?.slice(0, 10) || tripStartDate.slice(0, 10));
// // //     setDestination(entry.destination);
// // //     setTheme(entry.day?.theme || '');
// // //     setActivityName('');
// // //     setActivityTime('');
// // //     setActivityLocation('');
// // //     setActivityCategory('activity');
// // //     setModalMode({ type: 'edit-day', entry });
// // //   };

// // //   const handleDeleteDay = (entry: TimelineEntry) => {
// // //     const dayId = entry.day?._id;
// // //     if (!dayId) return;
// // //     showConfirmDialog({
// // //       title: 'Delete itinerary day',
// // //       message: `Remove Day ${String(entry.dayNumber).padStart(2, '0')} (${entry.destination}) from the itinerary?`,
// // //       confirmLabel: 'Delete',
// // //       destructive: true,
// // //       onConfirm: () => {
// // //         void deleteDayMutation
// // //           .mutateAsync(dayId)
// // //           .then(() => {
// // //             showToast.success('Day removed', 'Itinerary updated.');
// // //           })
// // //           .catch((error) => {
// // //             showToast.fromError(error, 'Could not remove day');
// // //           });
// // //       },
// // //     });
// // //   };

// // //   const closeModal = () => setModalMode(null);

// // //   const handleGenerate = async () => {
// // //     try {
// // //       await generateMutation.mutateAsync();
// // //       showToast.success('Itinerary created', 'Your day-by-day plan is ready to review.');
// // //     } catch (error) {
// // //       showToast.fromError(error, 'Could not generate itinerary');
// // //     }
// // //   };

// // //   const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
// // //     event.preventDefault();
// // //     const activity: IItineraryActivity | undefined = activityName.trim()
// // //       ? {
// // //           time: activityTime.trim(),
// // //           activity: activityName.trim(),
// // //           category: activityCategory,
// // //           ...(activityLocation.trim() ? { location: activityLocation.trim() } : {}),
// // //         }
// // //       : undefined;

// // //     try {
// // //       if (modalMode?.type === 'edit-day' && modalMode.entry.day?._id) {
// // //         await updateDayMutation.mutateAsync({
// // //           dayId: modalMode.entry.day._id,
// // //           data: {
// // //             date: date || undefined,
// // //             destination:
// // //               activeStop?.city ||
// // //               activeStop?.name ||
// // //               destination.trim() ||
// // //               modalMode.entry.destination,
// // //             ...(activeStop?._id || activeStop?.id
// // //               ? { stopId: activeStop._id || activeStop.id }
// // //               : {}),
// // //             theme: theme.trim(),
// // //           },
// // //         });
// // //       } else if (modalMode?.type === 'activity' && modalMode.entry.day?._id) {
// // //         const existingActivities = modalMode.entry.day.activities ?? [];
// // //         await updateDayMutation.mutateAsync({
// // //           dayId: modalMode.entry.day._id,
// // //           data: {
// // //             activities: activity
// // //               ? [...existingActivities, activity]
// // //               : existingActivities,
// // //           },
// // //         });
// // //       } else {
// // //         const stop = activeStop;
// // //         const dayDate = date || tripStartDate.slice(0, 10);
// // //         const dayNumber =
// // //           dayNumberFromDate(dayDate, tripStartDate) ??
// // //           (modalMode?.type === 'activity'
// // //             ? modalMode.entry.dayNumber
// // //             : entries.length + 1);
// // //         const dayDestination =
// // //           stop?.city ||
// // //           stop?.name ||
// // //           destination.trim() ||
// // //           (modalMode?.type === 'activity' ? modalMode.entry.destination : '');

// // //         await addDayMutation.mutateAsync({
// // //           dayNumber,
// // //           date: dayDate,
// // //           destination: dayDestination,
// // //           ...(stop?._id || stop?.id ? { stopId: stop._id || stop.id } : {}),
// // //           ...(theme.trim() ? { theme: theme.trim() } : {}),
// // //           activities: activity ? [activity] : [],
// // //         });
// // //       }

// // //       closeModal();
// // //       showToast.success(
// // //         modalMode?.type === 'activity'
// // //           ? 'Activity added'
// // //           : modalMode?.type === 'edit-day'
// // //             ? 'Itinerary day updated'
// // //             : 'Itinerary day added',
// // //         'Your trip plan has been updated.',
// // //       );
// // //     } catch (error) {
// // //       showToast.fromError(error, 'Could not save itinerary');
// // //     }
// // //   };

// // //   const activeCountryLabel =
// // //     activeEntry?.stop?.countryCode ||
// // //     (/^[a-z]{2}$/i.test(activeEntry?.stop?.country || '')
// // //       ? activeEntry?.stop?.country
// // //       : activeEntry?.stop?.country || '');

// // //   return (
// // //     <section
// // //       className="overflow-hidden border"
// // //       style={{
// // //         borderRadius: 'var(--token-semantic-radii-card)',
// // //         borderColor: 'var(--token-semantic-colors-border-subtle)',
// // //         backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// // //         boxShadow: 'var(--token-semantic-shadows-card)',
// // //       }}
// // //       aria-label="Trip itinerary timeline"
// // //     >
// // //       {/* Top Section Header */}
// // //       <div
// // //         className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-6"
// // //         style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
// // //       >
// // //         <div className="flex min-w-0 items-center gap-3">
// // //           <span
// // //             className="grid h-9 w-9 shrink-0 place-items-center border"
// // //             style={{
// // //               borderRadius: 'var(--token-semantic-radii-control)',
// // //               borderColor: 'var(--token-semantic-colors-border-subtle)',
// // //               backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
// // //               color: 'var(--token-semantic-colors-interaction-primary-default)',
// // //             }}
// // //           >
// // //             <AppIcon name="map" size={17} />
// // //           </span>
// // //           <div className="min-w-0">
// // //             <h2
// // //               className="truncate text-base font-bold"
// // //               style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // //             >
// // //               Day-by-Day Itinerary
// // //             </h2>
// // //             <p
// // //               className="truncate text-xs"
// // //               style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// // //             >
// // //               {entries.length} {entries.length === 1 ? 'day' : 'days'} planned across your route
// // //             </p>
// // //           </div>
// // //         </div>

// // //         {canEdit ? (
// // //           <div className="flex flex-wrap items-center gap-2">
// // //             {days.length === 0 && stops.length > 0 ? (
// // //               <Button
// // //                 variant="outline"
// // //                 size="sm"
// // //                 isLoading={generateMutation.isPending}
// // //                 onClick={() => void handleGenerate()}
// // //                 leftIcon={<AppIcon name="sparkles" size={14} />}
// // //               >
// // //                 Generate plan
// // //               </Button>
// // //             ) : null}
// // //             <Button
// // //               variant="primary"
// // //               size="sm"
// // //               onClick={() => openNewDay()}
// // //               leftIcon={<AppIcon name="plus" size={14} />}
// // //             >
// // //               Add day
// // //             </Button>
// // //           </div>
// // //         ) : null}
// // //       </div>

// // //       {entries.length === 0 ? (
// // //         <div className="px-5 py-10 text-center sm:px-7">
// // //           <span
// // //             className="mx-auto grid h-12 w-12 place-items-center rounded-full border"
// // //             style={{
// // //               borderColor: 'var(--token-semantic-colors-border-subtle)',
// // //               backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
// // //               color: 'var(--token-semantic-colors-text-secondary)',
// // //             }}
// // //           >
// // //             <AppIcon name="calendar" size={20} />
// // //           </span>
// // //           <h3
// // //             className="mt-3 text-sm font-bold"
// // //             style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // //           >
// // //             Your itinerary is ready to take shape
// // //           </h3>
// // //           <p
// // //             className="mx-auto mt-1 max-w-sm text-xs sm:text-sm"
// // //             style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// // //           >
// // //             Add a day and start collecting the places and activities your group wants to visit.
// // //           </p>
// // //           {canEdit ? (
// // //             <div className="mt-4 flex flex-wrap justify-center gap-2">
// // //               <Button
// // //                 variant="primary"
// // //                 size="sm"
// // //                 onClick={() => openNewDay()}
// // //                 leftIcon={<AppIcon name="plus" size={14} />}
// // //               >
// // //                 Add your first day
// // //               </Button>
// // //               <Button
// // //                 variant="outline"
// // //                 size="sm"
// // //                 onClick={() => router.push(`/trips/${tripId}/stops/add`)}
// // //                 leftIcon={<AppIcon name="map-pin" size={14} />}
// // //               >
// // //                 Add a destination
// // //               </Button>
// // //             </div>
// // //           ) : null}
// // //         </div>
// // //       ) : (
// // //         <div className="space-y-5 p-4 sm:p-6">
// // //           {/* 1. Horizontal Days Carousel Strip */}
// // //           <div className="space-y-2">
// // //             <div className="flex items-center justify-between gap-2">
// // //               <span
// // //                 className="font-mono font-bold uppercase"
// // //                 style={{
// // //                   fontSize: 'var(--token-semantic-typography-overline-size)',
// // //                   letterSpacing: 'var(--token-primitive-letter-spacing-label)',
// // //                   color: 'var(--token-semantic-colors-text-tertiary)',
// // //                 }}
// // //               >
// // //                 DAYS ({entries.length})
// // //               </span>
// // //               {entries.length > 3 ? (
// // //                 <div className="hidden items-center gap-1 sm:flex">
// // //                   <button
// // //                     type="button"
// // //                     onClick={() => scrollCarousel('prev')}
// // //                     aria-label="Scroll days left"
// // //                     className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border transition-colors hover:bg-surface-muted"
// // //                     style={{
// // //                       borderColor: 'var(--token-semantic-colors-border-default)',
// // //                       backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// // //                       color: 'var(--token-semantic-colors-text-secondary)',
// // //                     }}
// // //                   >
// // //                     <AppIcon name="chevron-left" size={14} />
// // //                   </button>
// // //                   <button
// // //                     type="button"
// // //                     onClick={() => scrollCarousel('next')}
// // //                     aria-label="Scroll days right"
// // //                     className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border transition-colors hover:bg-surface-muted"
// // //                     style={{
// // //                       borderColor: 'var(--token-semantic-colors-border-default)',
// // //                       backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// // //                       color: 'var(--token-semantic-colors-text-secondary)',
// // //                     }}
// // //                   >
// // //                     <AppIcon name="chevron-right" size={14} />
// // //                   </button>
// // //                 </div>
// // //               ) : null}
// // //             </div>

// // //             <div
// // //               ref={carouselRef}
// // //               role="tablist"
// // //               aria-label="Select itinerary day"
// // //               className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 scrollbar-none"
// // //               style={{ overscrollBehaviorX: 'contain' }}
// // //             >
// // //               {entries.map((entry, idx) => {
// // //                 const isSelected = activeEntry?.key === entry.key;
// // //                 const count = getEntryActivities(entry).length;
// // //                 return (
// // //                   <button
// // //                     key={entry.key}
// // //                     ref={(el) => {
// // //                       dayTabRefs.current[entry.key] = el;
// // //                     }}
// // //                     type="button"
// // //                     role="tab"
// // //                     aria-selected={isSelected}
// // //                     onClick={() => selectDay(entry.key)}
// // //                     onKeyDown={(e) => {
// // //                       if (e.key === 'ArrowRight' && idx < entries.length - 1) {
// // //                         e.preventDefault();
// // //                         selectDay(entries[idx + 1].key);
// // //                       } else if (e.key === 'ArrowLeft' && idx > 0) {
// // //                         e.preventDefault();
// // //                         selectDay(entries[idx - 1].key);
// // //                       }
// // //                     }}
// // //                     className="flex min-w-[152px] shrink-0 snap-start cursor-pointer items-center gap-2.5 border p-2.5 text-left transition-all sm:min-w-[178px]"
// // //                     style={{
// // //                       borderRadius: 'var(--token-semantic-radii-control)',
// // //                       borderColor: isSelected
// // //                         ? 'var(--token-semantic-colors-interaction-primary-default)'
// // //                         : 'var(--token-semantic-colors-border-subtle)',
// // //                       backgroundColor: isSelected
// // //                         ? 'var(--token-semantic-colors-interaction-primary-soft)'
// // //                         : 'var(--token-semantic-colors-surface-sunken)',
// // //                       boxShadow: isSelected ? 'var(--token-semantic-shadows-card)' : undefined,
// // //                     }}
// // //                   >
// // //                     <span
// // //                       className="grid h-10 w-10 shrink-0 place-items-center text-base font-bold"
// // //                       style={{
// // //                         borderRadius: 'var(--token-semantic-radii-control)',
// // //                         backgroundColor: isSelected
// // //                           ? 'var(--token-semantic-colors-interaction-primary-default)'
// // //                           : 'var(--token-semantic-colors-surface-raised)',
// // //                         color: isSelected
// // //                           ? 'var(--token-semantic-colors-interaction-on-primary)'
// // //                           : 'var(--token-semantic-colors-text-primary)',
// // //                         border: isSelected
// // //                           ? 'none'
// // //                           : '1px solid var(--token-semantic-colors-border-subtle)',
// // //                       }}
// // //                     >
// // //                       {entry.stop?.emoji || String(entry.dayNumber).padStart(2, '0')}
// // //                     </span>

// // //                     <div className="min-w-0 flex-1">
// // //                       <p
// // //                         className="truncate font-mono text-[11px] font-bold"
// // //                         style={{
// // //                           color: isSelected
// // //                             ? 'var(--token-semantic-colors-interaction-primary-default)'
// // //                             : 'var(--token-semantic-colors-text-primary)',
// // //                         }}
// // //                       >
// // //                         Day {entry.dayNumber}
// // //                         {entry.date ? ` · ${formatShortDate(entry.date)}` : ''}
// // //                       </p>
// // //                       <p
// // //                         className="truncate text-xs font-semibold"
// // //                         style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // //                       >
// // //                         {entry.destination}
// // //                       </p>
// // //                       <p
// // //                         className="truncate text-[11px]"
// // //                         style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
// // //                       >
// // //                         {count} {count === 1 ? 'place' : 'places'}
// // //                       </p>
// // //                     </div>
// // //                   </button>
// // //                 );
// // //               })}

// // //               {canEdit ? (
// // //                 <button
// // //                   type="button"
// // //                   onClick={() => openNewDay()}
// // //                   className="flex min-w-[120px] shrink-0 snap-start cursor-pointer flex-col items-center justify-center gap-1 border border-dashed p-2.5 text-center transition-colors hover:bg-surface-muted"
// // //                   style={{
// // //                     borderRadius: 'var(--token-semantic-radii-control)',
// // //                     borderColor: 'var(--token-semantic-colors-border-default)',
// // //                     backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// // //                     color: 'var(--token-semantic-colors-text-secondary)',
// // //                   }}
// // //                 >
// // //                   <AppIcon name="plus" size={16} />
// // //                   <span className="text-xs font-semibold">Add Day</span>
// // //                 </button>
// // //               ) : null}
// // //             </div>
// // //           </div>

// // //           {/* 2. Selected Day Overview Card */}
// // //           {activeEntry ? (
// // //             <div role="tabpanel" className="space-y-4">
// // //               <div
// // //                 className="space-y-4 border p-4 sm:p-5"
// // //                 style={{
// // //                   borderRadius: 'var(--token-semantic-radii-card)',
// // //                   borderColor: 'var(--token-semantic-colors-border-subtle)',
// // //                   backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
// // //                 }}
// // //               >
// // //                 <div className="flex flex-wrap items-start justify-between gap-3">
// // //                   <div className="flex min-w-0 items-start gap-3.5">
// // //                     <span
// // //                       className="grid h-14 w-14 shrink-0 place-items-center border text-2xl"
// // //                       style={{
// // //                         borderRadius: 'var(--token-semantic-radii-control)',
// // //                         borderColor: 'var(--token-semantic-colors-border-default)',
// // //                         backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// // //                       }}
// // //                     >
// // //                       {activeEntry.stop?.emoji || '📍'}
// // //                     </span>

// // //                     <div className="min-w-0 space-y-1">
// // //                       <div className="flex flex-wrap items-center gap-2">
// // //                         <Badge variant="info" size="sm">
// // //                           Day {String(activeEntry.dayNumber).padStart(2, '0')}
// // //                         </Badge>
// // //                         {activeEntry.date ? (
// // //                           <span
// // //                             className="text-xs font-medium"
// // //                             style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
// // //                           >
// // //                             {formatShortDate(activeEntry.date)}
// // //                           </span>
// // //                         ) : null}
// // //                         {activeCountryLabel ? (
// // //                           <Badge variant="neutral" size="sm">
// // //                             {activeCountryLabel}
// // //                           </Badge>
// // //                         ) : null}
// // //                       </div>

// // //                       <h3
// // //                         className="truncate text-lg font-bold sm:text-xl"
// // //                         style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // //                       >
// // //                         Day {activeEntry.dayNumber} · {activeEntry.destination}
// // //                       </h3>

// // //                       <div className="flex flex-wrap items-center gap-2 pt-0.5">
// // //                         <span
// // //                           className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium"
// // //                           style={{
// // //                             borderColor: 'var(--token-semantic-colors-border-subtle)',
// // //                             backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// // //                             color: 'var(--token-semantic-colors-text-secondary)',
// // //                           }}
// // //                         >
// // //                           <AppIcon name="map-pin" size={12} />
// // //                           {activeActivities.length}{' '}
// // //                           {activeActivities.length === 1 ? 'stop' : 'stops'}
// // //                         </span>
// // //                         {activeDayEstimatedCost > 0 ? (
// // //                           <span
// // //                             className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums"
// // //                             style={{
// // //                               ...NUMERIC_STYLE,
// // //                               borderColor: 'var(--token-semantic-colors-border-subtle)',
// // //                               backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// // //                               color: 'var(--token-semantic-colors-text-primary)',
// // //                             }}
// // //                           >
// // //                             Est. {formatCurrency(activeDayEstimatedCost, baseCurrency)}
// // //                           </span>
// // //                         ) : null}
// // //                       </div>
// // //                     </div>
// // //                   </div>

// // //                   {/* Day Actions */}
// // //                   <div className="flex flex-wrap items-center gap-1.5">
// // //                     {canEdit && activeEntry.day?._id ? (
// // //                       <>
// // //                         <Button
// // //                           variant="outline"
// // //                           size="sm"
// // //                           onClick={() => openEditDay(activeEntry)}
// // //                           leftIcon={<AppIcon name="pencil" size={13} />}
// // //                         >
// // //                           Edit
// // //                         </Button>
// // //                         <Button
// // //                           variant="ghost"
// // //                           size="sm"
// // //                           isLoading={deleteDayMutation.isPending}
// // //                           onClick={() => handleDeleteDay(activeEntry)}
// // //                           leftIcon={<AppIcon name="trash-2" size={13} />}
// // //                         >
// // //                           Delete
// // //                         </Button>
// // //                       </>
// // //                     ) : null}
// // //                     {activeEntry.stop?._id || activeEntry.stop?.id ? (
// // //                       <Button
// // //                         variant="outline"
// // //                         size="sm"
// // //                         onClick={() =>
// // //                           router.push(
// // //                             `/trips/${tripId}/stops/${activeEntry.stop?._id || activeEntry.stop?.id}`,
// // //                           )
// // //                         }
// // //                         rightIcon={<AppIcon name="arrow-right" size={13} />}
// // //                       >
// // //                         Stop details
// // //                       </Button>
// // //                     ) : null}
// // //                   </div>
// // //                 </div>

// // //                 {/* Metadata Strip (Status, Destination, Next Transit Leg) */}
// // //                 <div
// // //                   className="grid grid-cols-1 gap-3 border-t pt-3.5 sm:grid-cols-3"
// // //                   style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
// // //                 >
// // //                   <div className="min-w-0">
// // //                     <p
// // //                       className="text-[11px] font-medium"
// // //                       style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
// // //                     >
// // //                       Itinerary status
// // //                     </p>
// // //                     <p
// // //                       className="mt-0.5 text-xs font-bold"
// // //                       style={{
// // //                         color:
// // //                           activeActivities.length > 0
// // //                             ? 'var(--token-semantic-colors-feedback-success-text)'
// // //                             : 'var(--token-semantic-colors-text-secondary)',
// // //                       }}
// // //                     >
// // //                       {activeActivities.length > 0 ? 'Active' : 'Needs activities'}
// // //                     </p>
// // //                   </div>

// // //                   <div className="min-w-0">
// // //                     <p
// // //                       className="text-[11px] font-medium"
// // //                       style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
// // //                     >
// // //                       Base destination
// // //                     </p>
// // //                     <p
// // //                       className="mt-0.5 truncate text-xs font-bold"
// // //                       style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // //                     >
// // //                       {activeEntry.destination}
// // //                     </p>
// // //                   </div>

// // //                   <div className="min-w-0">
// // //                     <p
// // //                       className="text-[11px] font-medium"
// // //                       style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
// // //                     >
// // //                       Next leg
// // //                     </p>
// // //                     {nextEntry ? (
// // //                       <button
// // //                         type="button"
// // //                         onClick={() => selectDay(nextEntry.key)}
// // //                         className="mt-0.5 inline-flex max-w-full cursor-pointer items-center gap-1 truncate text-xs font-bold hover:underline"
// // //                         style={{ color: 'var(--token-semantic-colors-text-link)' }}
// // //                       >
// // //                         <AppIcon
// // //                           name={
// // //                             activeTransport?.type === 'train'
// // //                               ? 'navigation'
// // //                               : activeTransport?.type === 'flight'
// // //                                 ? 'plane'
// // //                                 : activeTransport
// // //                                   ? 'car'
// // //                                   : 'arrow-right'
// // //                           }
// // //                           size={12}
// // //                         />
// // //                         <span className="truncate">
// // //                           {nextEntry.destination}
// // //                           {activeTransport?.time ? ` · ${activeTransport.time}` : ''}
// // //                         </span>
// // //                       </button>
// // //                     ) : (
// // //                       <p
// // //                         className="mt-0.5 text-xs font-semibold"
// // //                         style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// // //                       >
// // //                         Final day of route
// // //                       </p>
// // //                     )}
// // //                   </div>
// // //                 </div>
// // //               </div>

// // //               {/* 3. Day Theme / Tip Callout */}
// // //               {activeEntry.day?.theme ? (
// // //                 <div
// // //                   className="flex items-start gap-2.5 border border-l-4 px-3.5 py-2.5 text-xs"
// // //                   style={{
// // //                     borderRadius: 'var(--token-semantic-radii-control)',
// // //                     borderColor: 'var(--token-semantic-colors-border-subtle)',
// // //                     borderLeftColor: 'var(--token-semantic-colors-interaction-primary-default)',
// // //                     backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
// // //                     color: 'var(--token-semantic-colors-text-primary)',
// // //                   }}
// // //                 >
// // //                   <AppIcon
// // //                     name="sparkles"
// // //                     size={14}
// // //                     color="var(--token-semantic-colors-interaction-primary-default)"
// // //                     className="mt-0.5 shrink-0"
// // //                   />
// // //                   <span>
// // //                     <strong>Day focus:</strong> {activeEntry.day.theme}
// // //                   </span>
// // //                 </div>
// // //               ) : null}

// // //               {/* 4. Visit Log (Numbered Vertical Timeline) */}
// // //               <div className="space-y-3 pt-1">
// // //                 <div className="flex flex-wrap items-center justify-between gap-2">
// // //                   <div className="flex items-center gap-2">
// // //                     <h4
// // //                       className="text-sm font-bold"
// // //                       style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // //                     >
// // //                       Visit Log
// // //                     </h4>
// // //                     <Badge variant="neutral" size="sm">
// // //                       {activeActivities.length}{' '}
// // //                       {activeActivities.length === 1 ? 'place' : 'places'}
// // //                     </Badge>
// // //                   </div>

// // //                   {canEdit ? (
// // //                     <Button
// // //                       variant="outline"
// // //                       size="sm"
// // //                       onClick={() => openAddActivity(activeEntry)}
// // //                       leftIcon={<AppIcon name="plus" size={14} />}
// // //                     >
// // //                       Add activity
// // //                     </Button>
// // //                   ) : null}
// // //                 </div>

// // //                 {activeActivities.length === 0 ? (
// // //                   <div
// // //                     className="flex flex-col items-center justify-center gap-2 border border-dashed px-4 py-8 text-center"
// // //                     style={{
// // //                       borderRadius: 'var(--token-semantic-radii-card)',
// // //                       borderColor: 'var(--token-semantic-colors-border-default)',
// // //                       backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
// // //                     }}
// // //                   >
// // //                     <AppIcon
// // //                       name="compass"
// // //                       size={22}
// // //                       color="var(--token-semantic-colors-text-tertiary)"
// // //                     />
// // //                     <p
// // //                       className="text-sm font-semibold"
// // //                       style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // //                     >
// // //                       No activities planned for Day {activeEntry.dayNumber}
// // //                     </p>
// // //                     <p
// // //                       className="max-w-xs text-xs"
// // //                       style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// // //                     >
// // //                       Add transit, dining, sightseeing, or check-in stops to build this day&apos;s
// // //                       schedule.
// // //                     </p>
// // //                     {canEdit ? (
// // //                       <Button
// // //                         variant="primary"
// // //                         size="sm"
// // //                         onClick={() => openAddActivity(activeEntry)}
// // //                         leftIcon={<AppIcon name="plus" size={14} />}
// // //                       >
// // //                         Add first activity
// // //                       </Button>
// // //                     ) : null}
// // //                   </div>
// // //                 ) : (
// // //                   <ol className="relative space-y-3">
// // //                     {activeActivities.map((activity, idx) => {
// // //                       const isLast = idx === activeActivities.length - 1;
// // //                       return (
// // //                         <li
// // //                           key={activity._id || `${activity.activity}-${idx}`}
// // //                           className="relative flex items-stretch gap-3 sm:gap-4"
// // //                         >
// // //                           {/* Left Number + Time Rail */}
// // //                           <div className="relative flex w-14 shrink-0 flex-col items-center pt-1 sm:w-18">
// // //                             {!isLast ? (
// // //                               <span
// // //                                 aria-hidden="true"
// // //                                 className="absolute top-8 bottom-[-16px] left-1/2 w-px -translate-x-1/2"
// // //                                 style={{
// // //                                   backgroundColor: 'var(--token-semantic-colors-border-default)',
// // //                                 }}
// // //                               />
// // //                             ) : null}
// // //                             <span
// // //                               className="relative z-10 grid h-7 w-7 place-items-center rounded-full border text-xs font-bold tabular-nums"
// // //                               style={{
// // //                                 borderColor: 'var(--token-semantic-colors-border-default)',
// // //                                 backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
// // //                                 color: 'var(--token-semantic-colors-text-primary)',
// // //                               }}
// // //                             >
// // //                               {idx + 1}
// // //                             </span>
// // //                             {activity.time ? (
// // //                               <span
// // //                                 className="mt-1.5 text-center font-mono text-[10px] font-semibold leading-tight"
// // //                                 style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
// // //                               >
// // //                                 {activity.time}
// // //                               </span>
// // //                             ) : null}
// // //                           </div>

// // //                           {/* Right Activity Card */}
// // //                           <div
// // //                             className="flex min-w-0 flex-1 items-center gap-3 border p-3 transition-colors hover:bg-surface-muted sm:gap-4 sm:p-3.5"
// // //                             style={{
// // //                               borderRadius: 'var(--token-semantic-radii-control)',
// // //                               borderColor: 'var(--token-semantic-colors-border-subtle)',
// // //                               backgroundColor: 'var(--token-semantic-colors-surface-raised)',
// // //                             }}
// // //                           >
// // //                             <span
// // //                               className="grid h-12 w-12 shrink-0 place-items-center border"
// // //                               style={{
// // //                                 borderRadius: 'var(--token-semantic-radii-control)',
// // //                                 borderColor: 'var(--token-semantic-colors-border-subtle)',
// // //                                 backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
// // //                                 color: 'var(--token-semantic-colors-interaction-primary-default)',
// // //                               }}
// // //                             >
// // //                               <AppIcon name={getActivityIcon(activity.category)} size={20} />
// // //                             </span>

// // //                             <div className="min-w-0 flex-1 space-y-0.5">
// // //                               <p
// // //                                 className="truncate text-sm font-bold"
// // //                                 style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // //                               >
// // //                                 {activity.activity}
// // //                               </p>
// // //                               <p
// // //                                 className="truncate text-xs"
// // //                                 style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// // //                               >
// // //                                 {[
// // //                                   getActivityCategoryLabel(activity.category),
// // //                                   activity.location,
// // //                                 ]
// // //                                   .filter(Boolean)
// // //                                   .join(' · ')}
// // //                               </p>
// // //                               {activity.notes ? (
// // //                                 <p
// // //                                   className="line-clamp-2 text-xs"
// // //                                   style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
// // //                                 >
// // //                                   {activity.notes}
// // //                                 </p>
// // //                               ) : null}
// // //                             </div>

// // //                             {activity.cost ? (
// // //                               <div className="shrink-0 text-right">
// // //                                 <span
// // //                                   className="text-xs font-bold tabular-nums sm:text-sm"
// // //                                   style={{
// // //                                     ...NUMERIC_STYLE,
// // //                                     color: 'var(--token-semantic-colors-text-primary)',
// // //                                   }}
// // //                                 >
// // //                                   {formatCurrency(activity.cost, activity.currency || baseCurrency)}
// // //                                 </span>
// // //                               </div>
// // //                             ) : null}
// // //                           </div>
// // //                         </li>
// // //                       );
// // //                     })}
// // //                   </ol>
// // //                 )}
// // //               </div>
// // //             </div>
// // //           ) : null}
// // //         </div>
// // //       )}

// // //       {/* Add / Edit Day or Activity Modal */}
// // //       <Modal
// // //         isOpen={modalMode !== null}
// // //         onClose={closeModal}
// // //         title={
// // //           modalMode?.type === 'activity'
// // //             ? 'Add an activity'
// // //             : modalMode?.type === 'edit-day'
// // //               ? 'Edit itinerary day'
// // //               : 'Add an itinerary day'
// // //         }
// // //         description="Build a day-by-day plan for everyone on the trip."
// // //         footer={
// // //           <div className="flex justify-end gap-2">
// // //             <Button variant="outline" size="sm" onClick={closeModal}>
// // //               Cancel
// // //             </Button>
// // //             <Button
// // //               variant="primary"
// // //               size="sm"
// // //               type="submit"
// // //               form="itinerary-entry-form"
// // //               isLoading={isSaving}
// // //             >
// // //               Save
// // //             </Button>
// // //           </div>
// // //         }
// // //       >
// // //         <form
// // //           id="itinerary-entry-form"
// // //           onSubmit={(event) => void handleSave(event)}
// // //           className="space-y-4"
// // //         >
// // //           {stops.length > 0 ? (
// // //             <label
// // //               className="flex flex-col gap-1.5 text-xs font-semibold"
// // //               style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// // //             >
// // //               Destination
// // //               <select
// // //                 value={selectedStopId}
// // //                 onChange={(event) => {
// // //                   setSelectedStopId(event.target.value);
// // //                   const selected = stops.find(
// // //                     (stop) => (stop._id || stop.id) === event.target.value,
// // //                   );
// // //                   if (selected) {
// // //                     setDestination(selected.city || selected.name);
// // //                     if (modalMode?.type === 'day' && selected.startDate) {
// // //                       setDate(selected.startDate.slice(0, 10));
// // //                     }
// // //                   }
// // //                 }}
// // //                 required={modalMode?.type === 'day'}
// // //                 className="w-full border px-3 py-2 font-medium"
// // //                 style={TOKEN_SELECT_STYLE}
// // //               >
// // //                 <option value="">Choose a destination</option>
// // //                 {stops.map((stop) => (
// // //                   <option key={stop._id || stop.id} value={stop._id || stop.id}>
// // //                     {stop.city || stop.name}
// // //                   </option>
// // //                 ))}
// // //               </select>
// // //             </label>
// // //           ) : (
// // //             <Input
// // //               label="Destination"
// // //               placeholder="City or place"
// // //               value={destination}
// // //               onChangeText={setDestination}
// // //               required={modalMode?.type === 'day'}
// // //             />
// // //           )}

// // //           {modalMode?.type === 'day' || modalMode?.type === 'edit-day' ? (
// // //             <>
// // //               <Input
// // //                 label="Date"
// // //                 type="date"
// // //                 value={date}
// // //                 onChangeText={setDate}
// // //                 required
// // //               />
// // //               <Input
// // //                 label="Day focus / tip (optional)"
// // //                 placeholder="e.g. Visit Senso-ji early before 9 AM for a quiet walk"
// // //                 value={theme}
// // //                 onChangeText={setTheme}
// // //               />
// // //             </>
// // //           ) : null}

// // //           {modalMode?.type !== 'edit-day' ? (
// // //             <div
// // //               className="border-t pt-4"
// // //               style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
// // //             >
// // //               <p
// // //                 className="mb-3 text-sm font-bold"
// // //                 style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // //               >
// // //                 {modalMode?.type === 'activity' ? 'Activity details' : 'First activity (optional)'}
// // //               </p>
// // //               <div className="space-y-3">
// // //                 <Input
// // //                   label="Activity"
// // //                   placeholder="e.g. Visit Meiji Jingu Shrine"
// // //                   value={activityName}
// // //                   onChangeText={setActivityName}
// // //                   required={modalMode?.type === 'activity'}
// // //                 />

// // //                 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
// // //                   <label
// // //                     className="flex flex-col gap-1.5 text-xs font-semibold"
// // //                     style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// // //                   >
// // //                     Category
// // //                     <select
// // //                       value={activityCategory}
// // //                       onChange={(e) => setActivityCategory(e.target.value as ActivityCategory)}
// // //                       className="w-full border px-3 py-2 font-medium"
// // //                       style={TOKEN_SELECT_STYLE}
// // //                     >
// // //                       {ACTIVITY_CATEGORIES.map((cat) => (
// // //                         <option key={cat.value} value={cat.value}>
// // //                           {cat.label}
// // //                         </option>
// // //                       ))}
// // //                     </select>
// // //                   </label>

// // //                   <Input
// // //                     label="Time (optional)"
// // //                     type="time"
// // //                     value={activityTime}
// // //                     onChangeText={setActivityTime}
// // //                   />
// // //                 </div>

// // //                 <Input
// // //                   label="Location (optional)"
// // //                   placeholder="Address or venue"
// // //                   value={activityLocation}
// // //                   onChangeText={setActivityLocation}
// // //                 />
// // //               </div>
// // //             </div>
// // //           ) : null}
// // //         </form>
// // //       </Modal>
// // //     </section>
// // //   );
// // // }

// // // export default TripItineraryTimeline;
// // // // 'use client';

// // // // import React, { useMemo, useState } from 'react';
// // // // import { useRouter } from 'next/navigation';
// // // // import {
// // // //   useAddItineraryDay,
// // // //   useDeleteItineraryDay,
// // // //   useGenerateItinerary,
// // // //   useUpdateItineraryDay,
// // // // } from '@/hooks/useTravelPlan';
// // // // import { formatCurrency, formatShortDate } from '@/lib/formatters';
// // // // import { showConfirmDialog } from '@/stores/dialog.store';
// // // // import { showToast } from '@/stores/toast.store';
// // // // import type { IItineraryActivity, IItineraryDay, ITransportDetail } from '@/types/travelPlan.types';
// // // // import type { IStop } from '@/types/trip.types';
// // // // import { AppIcon } from '@/design-system/components/AppIcon';
// // // // import { Button } from '@/design-system/components/Button';
// // // // import { Input } from '@/design-system/components/Input';
// // // // import { Modal } from '@/design-system/components/Modal';

// // // // interface TimelineEntry {
// // // //   key: string;
// // // //   day?: IItineraryDay;
// // // //   stop?: IStop;
// // // //   dayNumber: number;
// // // //   date?: string;
// // // //   destination: string;
// // // // }

// // // // interface TripItineraryTimelineProps {
// // // //   tripId: string;
// // // //   tripStartDate: string;
// // // //   stops: IStop[];
// // // //   days: IItineraryDay[];
// // // //   transportDetails: ITransportDetail[];
// // // //   baseCurrency: string;
// // // //   canEdit?: boolean;
// // // // }

// // // // type ModalMode =
// // // //   | { type: 'day' }
// // // //   | { type: 'edit-day'; entry: TimelineEntry }
// // // //   | { type: 'activity'; entry: TimelineEntry };

// // // // function dayNumberFromDate(date?: string, tripStartDate?: string): number | undefined {
// // // //   if (!date || !tripStartDate) return undefined;
// // // //   const dateValue = new Date(`${date.slice(0, 10)}T00:00:00Z`).getTime();
// // // //   const startValue = new Date(`${tripStartDate.slice(0, 10)}T00:00:00Z`).getTime();
// // // //   if (!Number.isFinite(dateValue) || !Number.isFinite(startValue)) return undefined;
// // // //   return Math.max(1, Math.floor((dateValue - startValue) / 86_400_000) + 1);
// // // // }

// // // // function normalizePlace(value?: string): string {
// // // //   return value?.trim().toLocaleLowerCase() ?? '';
// // // // }

// // // // function getActivityIcon(category?: IItineraryActivity['category']): string {
// // // //   switch (category) {
// // // //     case 'food':
// // // //       return 'utensils';
// // // //     case 'stay':
// // // //       return 'hotel';
// // // //     case 'transit':
// // // //       return 'plane';
// // // //     case 'sightseeing':
// // // //       return 'camera';
// // // //     case 'shopping':
// // // //       return 'shopping-bag';
// // // //     default:
// // // //       return 'compass';
// // // //   }
// // // // }

// // // // function getEntryActivities(entry: TimelineEntry): IItineraryActivity[] {
// // // //   const activities = entry.day?.activities ?? [];
// // // //   if (activities.length) return activities;

// // // //   const legacyActivities: IItineraryActivity[] = [];
// // // //   if (entry.day?.morningActivity) {
// // // //     legacyActivities.push({
// // // //       time: 'Morning',
// // // //       activity: entry.day.morningActivity,
// // // //       category: 'activity',
// // // //     });
// // // //   }
// // // //   if (entry.day?.afternoonActivity) {
// // // //     legacyActivities.push({
// // // //       time: 'Afternoon',
// // // //       activity: entry.day.afternoonActivity,
// // // //       category: 'activity',
// // // //     });
// // // //   }
// // // //   if (entry.day?.sunsetActivity) {
// // // //     legacyActivities.push({
// // // //       time: 'Sunset',
// // // //       activity: entry.day.sunsetActivity,
// // // //       category: 'sightseeing',
// // // //     });
// // // //   }
// // // //   if (entry.day?.eveningActivity) {
// // // //     legacyActivities.push({
// // // //       time: 'Evening',
// // // //       activity: entry.day.eveningActivity,
// // // //       category: 'food',
// // // //     });
// // // //   }

// // // //   return legacyActivities;
// // // // }

// // // // export function TripItineraryTimeline({
// // // //   tripId,
// // // //   tripStartDate,
// // // //   stops,
// // // //   days,
// // // //   transportDetails,
// // // //   baseCurrency,
// // // //   canEdit = true,
// // // // }: TripItineraryTimelineProps) {
// // // //   const router = useRouter();
// // // //   const addDayMutation = useAddItineraryDay(tripId);
// // // //   const updateDayMutation = useUpdateItineraryDay(tripId);
// // // //   const deleteDayMutation = useDeleteItineraryDay(tripId);
// // // //   const generateMutation = useGenerateItinerary(tripId);
// // // //   const [expandedKey, setExpandedKey] = useState<string | null>(null);
// // // //   const [modalMode, setModalMode] = useState<ModalMode | null>(null);
// // // //   const [selectedStopId, setSelectedStopId] = useState('');
// // // //   const [date, setDate] = useState(tripStartDate.slice(0, 10));
// // // //   const [destination, setDestination] = useState('');
// // // //   const [theme, setTheme] = useState('');
// // // //   const [activityName, setActivityName] = useState('');
// // // //   const [activityTime, setActivityTime] = useState('');
// // // //   const [activityLocation, setActivityLocation] = useState('');

// // // //   const entries = useMemo(() => {
// // // //     const orderedStops = [...stops].sort(
// // // //       (a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER),
// // // //     );
// // // //     const entriesFromDays: TimelineEntry[] = days.map((day, index) => {
// // // //       const stop = orderedStops.find((candidate) => {
// // // //         if (day.stopId) return (candidate._id || candidate.id) === day.stopId;
// // // //         const dayPlace = normalizePlace(day.destination || day.location);
// // // //         return Boolean(dayPlace) && [candidate.name, candidate.city].some(
// // // //           (place) => normalizePlace(place) === dayPlace,
// // // //         );
// // // //       });
// // // //       return {
// // // //         key: day._id || `${day.date || day.dayNumber || 'day'}-${index}`,
// // // //         day,
// // // //         stop,
// // // //         dayNumber:
// // // //           day.dayNumber ??
// // // //           dayNumberFromDate(day.date, tripStartDate) ??
// // // //           index + 1,
// // // //         date: day.date,
// // // //         destination: day.destination || day.location || stop?.city || stop?.name || 'Trip day',
// // // //       };
// // // //     });

// // // //     const representedStops = new Set(
// // // //       entriesFromDays
// // // //         .map((entry) => entry.stop && (entry.stop._id || entry.stop.id))
// // // //         .filter((id): id is string => Boolean(id)),
// // // //     );
// // // //     const entriesFromStops = orderedStops
// // // //       .filter((stop) => !representedStops.has(stop._id || stop.id || ''))
// // // //       .map((stop, index): TimelineEntry => ({
// // // //         key: stop._id || stop.id || `stop-${index}`,
// // // //         stop,
// // // //         dayNumber:
// // // //           dayNumberFromDate(stop.startDate, tripStartDate) ??
// // // //           stop.order ??
// // // //           entriesFromDays.length + index + 1,
// // // //         date: stop.startDate,
// // // //         destination: stop.city || stop.name,
// // // //       }));

// // // //     return [...entriesFromDays, ...entriesFromStops].sort((a, b) => {
// // // //       if (a.date && b.date && a.date !== b.date) return a.date.localeCompare(b.date);
// // // //       if (a.dayNumber !== b.dayNumber) return a.dayNumber - b.dayNumber;
// // // //       return 0;
// // // //     });
// // // //   }, [days, stops, tripStartDate]);

// // // //   const activeStop =
// // // //     stops.find((stop) => (stop._id || stop.id) === selectedStopId) ??
// // // //     (modalMode?.type === 'activity' ? modalMode.entry.stop : undefined);
// // // //   const isSaving = addDayMutation.isPending || updateDayMutation.isPending;

// // // //   const openNewDay = (stop?: IStop) => {
// // // //     setSelectedStopId(stop?._id || stop?.id || '');
// // // //     setDate(stop?.startDate?.slice(0, 10) || tripStartDate.slice(0, 10));
// // // //     setDestination(stop?.city || stop?.name || '');
// // // //     setTheme('');
// // // //     setActivityName('');
// // // //     setActivityTime('');
// // // //     setActivityLocation('');
// // // //     setModalMode({ type: 'day' });
// // // //   };

// // // //   const openAddActivity = (entry: TimelineEntry) => {
// // // //     setSelectedStopId(entry.stop?._id || entry.stop?.id || '');
// // // //     setDate(entry.date?.slice(0, 10) || tripStartDate.slice(0, 10));
// // // //     setDestination(entry.destination);
// // // //     setTheme(entry.day?.theme || '');
// // // //     setActivityName('');
// // // //     setActivityTime('');
// // // //     setActivityLocation('');
// // // //     setModalMode({ type: 'activity', entry });
// // // //   };

// // // //   const openEditDay = (entry: TimelineEntry) => {
// // // //     setSelectedStopId(entry.stop?._id || entry.stop?.id || '');
// // // //     setDate(entry.date?.slice(0, 10) || tripStartDate.slice(0, 10));
// // // //     setDestination(entry.destination);
// // // //     setTheme(entry.day?.theme || '');
// // // //     setActivityName('');
// // // //     setActivityTime('');
// // // //     setActivityLocation('');
// // // //     setModalMode({ type: 'edit-day', entry });
// // // //   };

// // // //   const handleDeleteDay = (entry: TimelineEntry) => {
// // // //     const dayId = entry.day?._id;
// // // //     if (!dayId) return;
// // // //     showConfirmDialog({
// // // //       title: 'Delete itinerary day',
// // // //       message: `Remove Day ${String(entry.dayNumber).padStart(2, '0')} (${entry.destination}) from the itinerary?`,
// // // //       confirmLabel: 'Delete',
// // // //       destructive: true,
// // // //       onConfirm: () => {
// // // //         void deleteDayMutation
// // // //           .mutateAsync(dayId)
// // // //           .then(() => {
// // // //             showToast.success('Day removed', 'Itinerary updated.');
// // // //           })
// // // //           .catch((error) => {
// // // //             showToast.fromError(error, 'Could not remove day');
// // // //           });
// // // //       },
// // // //     });
// // // //   };

// // // //   const closeModal = () => setModalMode(null);

// // // //   const handleGenerate = async () => {
// // // //     try {
// // // //       await generateMutation.mutateAsync();
// // // //       showToast.success('Itinerary created', 'Your day-by-day plan is ready to review.');
// // // //     } catch (error) {
// // // //       showToast.fromError(error, 'Could not generate itinerary');
// // // //     }
// // // //   };

// // // //   const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
// // // //     event.preventDefault();
// // // //     const activity: IItineraryActivity | undefined = activityName.trim()
// // // //       ? {
// // // //           time: activityTime.trim(),
// // // //           activity: activityName.trim(),
// // // //           category: 'activity',
// // // //           ...(activityLocation.trim() ? { location: activityLocation.trim() } : {}),
// // // //         }
// // // //       : undefined;

// // // //     try {
// // // //       if (modalMode?.type === 'edit-day' && modalMode.entry.day?._id) {
// // // //         await updateDayMutation.mutateAsync({
// // // //           dayId: modalMode.entry.day._id,
// // // //           data: {
// // // //             date: date || undefined,
// // // //             destination:
// // // //               activeStop?.city ||
// // // //               activeStop?.name ||
// // // //               destination.trim() ||
// // // //               modalMode.entry.destination,
// // // //             ...(activeStop?._id || activeStop?.id
// // // //               ? { stopId: activeStop._id || activeStop.id }
// // // //               : {}),
// // // //             theme: theme.trim(),
// // // //           },
// // // //         });
// // // //       } else if (modalMode?.type === 'activity' && modalMode.entry.day?._id) {
// // // //         const existingActivities = modalMode.entry.day.activities ?? [];
// // // //         await updateDayMutation.mutateAsync({
// // // //           dayId: modalMode.entry.day._id,
// // // //           data: {
// // // //             activities: activity
// // // //               ? [...existingActivities, activity]
// // // //               : existingActivities,
// // // //           },
// // // //         });
// // // //       } else {
// // // //         const stop = activeStop;
// // // //         const dayDate = date || tripStartDate.slice(0, 10);
// // // //         const dayNumber =
// // // //           dayNumberFromDate(dayDate, tripStartDate) ??
// // // //           (modalMode?.type === 'activity'
// // // //             ? modalMode.entry.dayNumber
// // // //             : entries.length + 1);
// // // //         const dayDestination =
// // // //           stop?.city ||
// // // //           stop?.name ||
// // // //           destination.trim() ||
// // // //           (modalMode?.type === 'activity' ? modalMode.entry.destination : '');

// // // //         await addDayMutation.mutateAsync({
// // // //           dayNumber,
// // // //           date: dayDate,
// // // //           destination: dayDestination,
// // // //           ...(stop?._id || stop?.id ? { stopId: stop._id || stop.id } : {}),
// // // //           ...(theme.trim() ? { theme: theme.trim() } : {}),
// // // //           activities: activity ? [activity] : [],
// // // //         });
// // // //       }

// // // //       closeModal();
// // // //       showToast.success(
// // // //         modalMode?.type === 'activity'
// // // //           ? 'Activity added'
// // // //           : modalMode?.type === 'edit-day'
// // // //             ? 'Itinerary day updated'
// // // //             : 'Itinerary day added',
// // // //         'Your trip plan has been updated.',
// // // //       );
// // // //     } catch (error) {
// // // //       showToast.fromError(error, 'Could not save itinerary');
// // // //     }
// // // //   };

// // // //   const getTransportForLeg = (from: string, to: string, index: number) => {
// // // //     const normalizedFrom = normalizePlace(from);
// // // //     const normalizedTo = normalizePlace(to);
// // // //     return (
// // // //       transportDetails.find(
// // // //         (transport) =>
// // // //           normalizePlace(transport.from) === normalizedFrom &&
// // // //           normalizePlace(transport.to) === normalizedTo,
// // // //       ) ?? transportDetails[index]
// // // //     );
// // // //   };

// // // //   return (
// // // //     <section
// // // //       className="overflow-hidden rounded-[28px] border"
// // // //       style={{
// // // //         borderColor: 'var(--token-semantic-colors-border-subtle)',
// // // //         backgroundColor: 'var(--token-semantic-colors-surface-overlay)',
// // // //         boxShadow: 'var(--token-semantic-shadows-card)',
// // // //       }}
// // // //       aria-label="Trip itinerary timeline"
// // // //     >
// // // //       <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-7">
// // // //         <div>
// // // //           <div className="flex items-center gap-2">
// // // //             <span
// // // //               className="grid h-9 w-9 place-items-center rounded-full"
// // // //               style={{
// // // //                 backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
// // // //                 color: 'var(--token-semantic-colors-interaction-primary-default)',
// // // //               }}
// // // //             >
// // // //               <AppIcon name="map" size={18} />
// // // //             </span>
// // // //             <div>
// // // //               <h2
// // // //                 className="text-base font-bold"
// // // //                 style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // // //               >
// // // //                 Your itinerary
// // // //               </h2>
// // // //               <p
// // // //                 className="text-xs"
// // // //                 style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// // // //               >
// // // //                 {entries.length} {entries.length === 1 ? 'place' : 'places'} in your route
// // // //               </p>
// // // //             </div>
// // // //           </div>
// // // //         </div>
// // // //         {canEdit ? (
// // // //           <div className="flex items-center gap-2">
// // // //             {days.length === 0 && stops.length > 0 ? (
// // // //               <Button
// // // //                 variant="outline"
// // // //                 size="sm"
// // // //                 loading={generateMutation.isPending}
// // // //                 onClick={() => void handleGenerate()}
// // // //                 leftIcon={<AppIcon name="sparkles" size={15} />}
// // // //               >
// // // //                 Generate plan
// // // //               </Button>
// // // //             ) : null}
// // // //             <Button
// // // //               variant="primary"
// // // //               size="sm"
// // // //               onClick={() => openNewDay()}
// // // //               leftIcon={<AppIcon name="plus" size={15} />}
// // // //             >
// // // //               Add day
// // // //             </Button>
// // // //           </div>
// // // //         ) : null}
// // // //       </div>

// // // //       {entries.length === 0 ? (
// // // //         <div className="px-5 py-10 text-center sm:px-7">
// // // //           <span
// // // //             className="mx-auto grid h-12 w-12 place-items-center rounded-full"
// // // //             style={{
// // // //               backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
// // // //               color: 'var(--token-semantic-colors-text-secondary)',
// // // //             }}
// // // //           >
// // // //             <AppIcon name="calendar" size={21} />
// // // //           </span>
// // // //           <h3
// // // //             className="mt-3 text-sm font-bold"
// // // //             style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // // //           >
// // // //             Your itinerary is ready to take shape
// // // //           </h3>
// // // //           <p
// // // //             className="mx-auto mt-1 max-w-sm text-sm"
// // // //             style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// // // //           >
// // // //             Add a day and start collecting the places and activities your group wants to visit.
// // // //           </p>
// // // //           {canEdit ? (
// // // //             <div className="mt-4 flex flex-wrap justify-center gap-2">
// // // //               <Button
// // // //                 variant="primary"
// // // //                 size="sm"
// // // //                 onClick={() => openNewDay()}
// // // //                 leftIcon={<AppIcon name="plus" size={15} />}
// // // //               >
// // // //                 Add your first day
// // // //               </Button>
// // // //               <Button
// // // //                 variant="outline"
// // // //                 size="sm"
// // // //                 onClick={() => router.push(`/trips/${tripId}/stops/add`)}
// // // //                 leftIcon={<AppIcon name="map-pin" size={15} />}
// // // //               >
// // // //                 Add a destination
// // // //               </Button>
// // // //             </div>
// // // //           ) : null}
// // // //         </div>
// // // //       ) : (
// // // //         <div className="px-4 py-6 sm:px-7">
// // // //           <ol className="relative space-y-3 before:absolute before:bottom-8 before:left-[15px] before:top-8 before:border-l-2 before:border-dashed before:opacity-40 sm:before:left-[19px]">
// // // //             {entries.map((entry, index) => {
// // // //               const isExpanded = expandedKey === null ? index === 0 : expandedKey === entry.key;
// // // //               const activities = getEntryActivities(entry);
// // // //               const countryLabel =
// // // //                 entry.stop?.countryCode ||
// // // //                 (/^[a-z]{2}$/i.test(entry.stop?.country || '')
// // // //                   ? entry.stop?.country
// // // //                   : '');
// // // //               const nextEntry = entries[index + 1];
// // // //               const transport = nextEntry
// // // //                 ? getTransportForLeg(entry.destination, nextEntry.destination, index)
// // // //                 : undefined;

// // // //               return (
// // // //                 <li key={entry.key} className="relative pl-10 sm:pl-12">
// // // //                   <span
// // // //                     className="absolute left-0 top-5 z-10 grid h-8 w-8 place-items-center rounded-full border-[5px]"
// // // //                     style={{
// // // //                       borderColor: 'var(--token-component-colors-card-background)',
// // // //                       backgroundColor: 'var(--token-semantic-colors-interaction-primary-default)',
// // // //                       boxShadow: '0 0 0 1px var(--token-semantic-colors-border-subtle)',
// // // //                     }}
// // // //                     aria-hidden="true"
// // // //                   >
// // // //                     <span className="h-1.5 w-1.5 rounded-full bg-white" />
// // // //                   </span>
// // // //                   <article
// // // //                     className="overflow-hidden rounded-[20px] border transition-shadow"
// // // //                     style={{
// // // //                       borderColor: 'var(--token-semantic-colors-border-subtle)',
// // // //                       backgroundColor: 'var(--token-semantic-colors-surface-background)',
// // // //                       boxShadow: isExpanded ? 'var(--token-semantic-shadows-raised)' : undefined,
// // // //                     }}
// // // //                   >
// // // //                     <button
// // // //                       type="button"
// // // //                       onClick={() =>
// // // //                         setExpandedKey(isExpanded ? `collapsed-${entry.key}` : entry.key)
// // // //                       }
// // // //                       className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left sm:px-5"
// // // //                       aria-expanded={isExpanded}
// // // //                     >
// // // //                       <span className="flex min-w-0 items-center gap-2.5">
// // // //                         <span
// // // //                           className="shrink-0 rounded-full px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.16em]"
// // // //                           style={{
// // // //                             backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
// // // //                             color: 'var(--token-semantic-colors-interaction-primary-default)',
// // // //                           }}
// // // //                         >
// // // //                           Day {String(entry.dayNumber).padStart(2, '0')}
// // // //                         </span>
// // // //                         {countryLabel ? (
// // // //                           <span
// // // //                             className="shrink-0 text-[10px] font-bold uppercase tracking-wider"
// // // //                             style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
// // // //                           >
// // // //                             {countryLabel}
// // // //                           </span>
// // // //                         ) : null}
// // // //                         <span
// // // //                           className="truncate text-base font-bold"
// // // //                           style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // // //                         >
// // // //                           {entry.destination}
// // // //                         </span>
// // // //                         {entry.date ? (
// // // //                           <span
// // // //                             className="hidden shrink-0 text-xs sm:inline"
// // // //                             style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
// // // //                           >
// // // //                             {formatShortDate(entry.date)}
// // // //                           </span>
// // // //                         ) : null}
// // // //                       </span>
// // // //                       <span className="flex shrink-0 items-center gap-2">
// // // //                         {entry.stop ? (
// // // //                           <span
// // // //                             className="hidden text-xs font-medium sm:inline"
// // // //                             style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// // // //                           >
// // // //                             {activities.length} {activities.length === 1 ? 'activity' : 'activities'}
// // // //                           </span>
// // // //                         ) : null}
// // // //                         <AppIcon
// // // //                           name={isExpanded ? 'chevron-down' : 'chevron-right'}
// // // //                           size={18}
// // // //                           color="var(--token-semantic-colors-text-tertiary)"
// // // //                         />
// // // //                       </span>
// // // //                     </button>

// // // //                     {isExpanded ? (
// // // //                       <div className="space-y-2 px-4 pb-4 sm:px-5">
// // // //                         {entry.day?.theme ? (
// // // //                           <p
// // // //                             className="pb-1 text-xs"
// // // //                             style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// // // //                           >
// // // //                             {entry.day.theme}
// // // //                           </p>
// // // //                         ) : null}
// // // //                         {activities.map((activity, activityIndex) => (
// // // //                           <div
// // // //                             key={activity._id || `${activity.activity}-${activityIndex}`}
// // // //                             className="flex items-center gap-3 rounded-xl border px-3 py-2.5"
// // // //                             style={{
// // // //                               borderColor: 'var(--token-semantic-colors-border-subtle)',
// // // //                               backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
// // // //                             }}
// // // //                           >
// // // //                             <span
// // // //                               className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
// // // //                               style={{
// // // //                                 backgroundColor: 'var(--token-semantic-colors-surface-overlay)',
// // // //                                 color: 'var(--token-semantic-colors-interaction-primary-default)',
// // // //                               }}
// // // //                             >
// // // //                               <AppIcon name={getActivityIcon(activity.category)} size={15} />
// // // //                             </span>
// // // //                             <span className="min-w-0 flex-1">
// // // //                               <span
// // // //                                 className="block truncate text-sm font-semibold"
// // // //                                 style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // // //                               >
// // // //                                 {activity.activity}
// // // //                               </span>
// // // //                               <span
// // // //                                 className="block truncate text-xs"
// // // //                                 style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// // // //                               >
// // // //                                 {[activity.time, activity.location, activity.notes]
// // // //                                   .filter(Boolean)
// // // //                                   .join(' · ') || 'Planned activity'}
// // // //                               </span>
// // // //                             </span>
// // // //                             {activity.cost ? (
// // // //                               <span
// // // //                                 className="shrink-0 text-xs font-bold"
// // // //                                 style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // // //                               >
// // // //                                 {formatCurrency(activity.cost, activity.currency || baseCurrency)}
// // // //                               </span>
// // // //                             ) : null}
// // // //                           </div>
// // // //                         ))}
// // // //                         {activities.length === 0 ? (
// // // //                           <p
// // // //                             className="rounded-xl border border-dashed px-3 py-3 text-xs"
// // // //                             style={{
// // // //                               borderColor: 'var(--token-semantic-colors-border-default)',
// // // //                               color: 'var(--token-semantic-colors-text-secondary)',
// // // //                             }}
// // // //                           >
// // // //                             No activities planned for this day yet.
// // // //                           </p>
// // // //                         ) : null}
// // // //                         <div className="flex flex-wrap items-center gap-2 pt-1">
// // // //                           {canEdit ? (
// // // //                             <Button
// // // //                               variant="outline"
// // // //                               size="sm"
// // // //                               onClick={() => openAddActivity(entry)}
// // // //                               leftIcon={<AppIcon name="plus" size={14} />}
// // // //                             >
// // // //                               Add activity
// // // //                             </Button>
// // // //                           ) : null}
// // // //                           {canEdit && entry.day?._id ? (
// // // //                             <Button
// // // //                               variant="ghost"
// // // //                               size="sm"
// // // //                               onClick={() => openEditDay(entry)}
// // // //                               leftIcon={<AppIcon name="pencil" size={14} />}
// // // //                             >
// // // //                               Edit day
// // // //                             </Button>
// // // //                           ) : null}
// // // //                           {canEdit && entry.day?._id ? (
// // // //                             <Button
// // // //                               variant="ghost"
// // // //                               size="sm"
// // // //                               loading={deleteDayMutation.isPending}
// // // //                               onClick={() => handleDeleteDay(entry)}
// // // //                               leftIcon={<AppIcon name="trash-2" size={14} />}
// // // //                             >
// // // //                               Delete day
// // // //                             </Button>
// // // //                           ) : null}
// // // //                           {entry.stop?._id || entry.stop?.id ? (
// // // //                             <Button
// // // //                               variant="ghost"
// // // //                               size="sm"
// // // //                               onClick={() =>
// // // //                                 router.push(
// // // //                                   `/trips/${tripId}/stops/${entry.stop?._id || entry.stop?.id}`,
// // // //                                 )
// // // //                               }
// // // //                               rightIcon={<AppIcon name="arrow-right" size={14} />}
// // // //                             >
// // // //                               Stop details
// // // //                             </Button>
// // // //                           ) : null}
// // // //                         </div>
// // // //                       </div>
// // // //                     ) : null}
// // // //                   </article>
// // // //                   {nextEntry ? (
// // // //                     <div className="relative z-10 ml-1 mt-2 inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-medium"
// // // //                       style={{
// // // //                         borderColor: 'var(--token-semantic-colors-border-subtle)',
// // // //                         backgroundColor: 'var(--token-semantic-colors-surface-overlay)',
// // // //                         color: 'var(--token-semantic-colors-text-secondary)',
// // // //                       }}
// // // //                     >
// // // //                       <AppIcon
// // // //                         name={
// // // //                           transport?.type === 'train'
// // // //                             ? 'navigation'
// // // //                             : transport?.type === 'flight'
// // // //                               ? 'plane'
// // // //                               : transport
// // // //                                 ? 'car'
// // // //                                 : 'arrow-right'
// // // //                         }
// // // //                         size={13}
// // // //                       />
// // // //                       <span className="truncate">
// // // //                         {entry.destination} <span aria-hidden="true">→</span> {nextEntry.destination}
// // // //                         {transport?.operator ? ` · ${transport.operator}` : ''}
// // // //                         {transport?.time ? ` · ${transport.time}` : ''}
// // // //                       </span>
// // // //                     </div>
// // // //                   ) : null}
// // // //                 </li>
// // // //               );
// // // //             })}
// // // //           </ol>
// // // //         </div>
// // // //       )}

// // // //       <Modal
// // // //         isOpen={modalMode !== null}
// // // //         onClose={closeModal}
// // // //         title={
// // // //           modalMode?.type === 'activity'
// // // //             ? 'Add an activity'
// // // //             : modalMode?.type === 'edit-day'
// // // //               ? 'Edit itinerary day'
// // // //               : 'Add an itinerary day'
// // // //         }
// // // //         description="Build a day-by-day plan for everyone on the trip."
// // // //         footer={
// // // //           <>
// // // //             <Button variant="outline" size="sm" onClick={closeModal}>
// // // //               Cancel
// // // //             </Button>
// // // //             <Button
// // // //               variant="primary"
// // // //               size="sm"
// // // //               type="submit"
// // // //               form="itinerary-entry-form"
// // // //               loading={isSaving}
// // // //             >
// // // //               Save
// // // //             </Button>
// // // //           </>
// // // //         }
// // // //       >
// // // //         <form id="itinerary-entry-form" onSubmit={(event) => void handleSave(event)} className="space-y-4">
// // // //           {stops.length > 0 ? (
// // // //             <label
// // // //               className="flex flex-col gap-1.5 text-sm font-semibold"
// // // //               style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
// // // //             >
// // // //               Destination
// // // //               <select
// // // //                 value={selectedStopId}
// // // //                 onChange={(event) => {
// // // //                   setSelectedStopId(event.target.value);
// // // //                   const selected = stops.find((stop) => (stop._id || stop.id) === event.target.value);
// // // //                   if (selected) {
// // // //                     setDestination(selected.city || selected.name);
// // // //                     if (modalMode?.type === 'day' && selected.startDate) {
// // // //                       setDate(selected.startDate.slice(0, 10));
// // // //                     }
// // // //                   }
// // // //                 }}
// // // //                 required={modalMode?.type === 'day'}
// // // //                 className="min-h-11 rounded-xl border bg-transparent px-3 text-sm"
// // // //                 style={{
// // // //                   borderColor: 'var(--token-semantic-colors-border-default)',
// // // //                   color: 'var(--token-semantic-colors-text-primary)',
// // // //                 }}
// // // //               >
// // // //                 <option value="">Choose a destination</option>
// // // //                 {stops.map((stop) => (
// // // //                   <option key={stop._id || stop.id} value={stop._id || stop.id}>
// // // //                     {stop.city || stop.name}
// // // //                   </option>
// // // //                 ))}
// // // //               </select>
// // // //             </label>
// // // //           ) : (
// // // //             <Input
// // // //               label="Destination"
// // // //               placeholder="City or place"
// // // //               value={destination}
// // // //               onChangeText={setDestination}
// // // //               required={modalMode?.type === 'day'}
// // // //             />
// // // //           )}

// // // //           {modalMode?.type === 'day' || modalMode?.type === 'edit-day' ? (
// // // //             <>
// // // //               <Input
// // // //                 label="Date"
// // // //                 type="date"
// // // //                 value={date}
// // // //                 onChangeText={setDate}
// // // //                 required
// // // //               />
// // // //               <Input
// // // //                 label="Day title (optional)"
// // // //                 placeholder="e.g. Explore the old town"
// // // //                 value={theme}
// // // //                 onChangeText={setTheme}
// // // //               />
// // // //             </>
// // // //           ) : null}

// // // //           {modalMode?.type !== 'edit-day' ? (
// // // //             <div className="border-t pt-4" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
// // // //               <p
// // // //                 className="mb-3 text-sm font-bold"
// // // //                 style={{ color: 'var(--token-semantic-colors-text-primary)' }}
// // // //               >
// // // //                 {modalMode?.type === 'activity' ? 'Activity details' : 'First activity (optional)'}
// // // //               </p>
// // // //               <div className="space-y-3">
// // // //                 <Input
// // // //                   label="Activity"
// // // //                   placeholder="e.g. Visit the museum"
// // // //                   value={activityName}
// // // //                   onChangeText={setActivityName}
// // // //                   required={modalMode?.type === 'activity'}
// // // //                 />
// // // //                 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
// // // //                   <Input
// // // //                     label="Time (optional)"
// // // //                     type="time"
// // // //                     value={activityTime}
// // // //                     onChangeText={setActivityTime}
// // // //                   />
// // // //                   <Input
// // // //                     label="Location (optional)"
// // // //                     placeholder="Address or venue"
// // // //                     value={activityLocation}
// // // //                     onChangeText={setActivityLocation}
// // // //                   />
// // // //                 </div>
// // // //               </div>
// // // //             </div>
// // // //           ) : null}
// // // //         </form>
// // // //       </Modal>
// // // //     </section>
// // // //   );
// // // // }

// // // // export default TripItineraryTimeline;
