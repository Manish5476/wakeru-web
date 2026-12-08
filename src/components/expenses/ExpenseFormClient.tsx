'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { locationApi, type LocationSearchItem } from '@/api/location';
import { useAuth } from '@/features/auth/AuthContext';
import {
  useCreateExpense,
  useExpense,
  useUpdateExpense,
} from '@/hooks/useExpenses';
import { useMyTrips, useTrip } from '@/hooks/useTrips';
import { formatCurrency, getInitials } from '@/lib/formatters';
import { splitByPercentage, splitEqual, toMajorUnits, toMinorUnits } from '@/lib/money';
import { showToast } from '@/stores/toast.store';
import type { ExpenseCategory, IExpense } from '@/types/expense.types';
import type { ITrip, ITripMember } from '@/types/trip.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { Typography } from '@/design-system/components/Typography';

type SplitMethod = 'equal' | 'percentage' | 'exact' | 'shares' | 'personal';
type IconName = React.ComponentProps<typeof AppIcon>['name'];

interface TripStopItem {
  _id: string;
  title?: string;
  city?: string;
  country?: string;
  order?: number;
  currency?: string;
  currentExchangeRate?: number;
}

type EditableExpense = IExpense & { tags?: string[] };

function getLocationLabel(location: LocationSearchItem): string {
  return (
    location.displayName ||
    location.name ||
    [location.city, location.state, location.country].filter(Boolean).join(', ') ||
    'Selected place'
  );
}

export interface ExpenseFormClientProps {
  mode: 'add' | 'edit';
  initialTripId?: string;
  expenseId?: string;
  presetTitle?: string;
  presetAmount?: string;
  presetCategory?: string;
  presetNotes?: string;
  presetStopId?: string;
}

interface SplitPreviewRow {
  userId: string;
  displayName: string;
  percentage?: number;
  shares?: number;
  amountLocal: number;
  amountBase: number;
}

const STEP_LABELS = ['Details', 'Split', 'Review'] as const;

const EXPENSE_CATEGORIES: Array<{ key: ExpenseCategory; label: string; icon: IconName }> = [
  { key: 'food', label: 'Food', icon: 'coffee' },
  { key: 'transport', label: 'Transport', icon: 'navigation' },
  { key: 'stay', label: 'Stay', icon: 'home' },
  { key: 'activity', label: 'Activity', icon: 'compass' },
  { key: 'shopping', label: 'Shopping', icon: 'shopping-bag' },
  { key: 'health', label: 'Health', icon: 'heart' },
  { key: 'other', label: 'Other', icon: 'tag' },
];

const QUICK_TAGS = ['booking', 'shared', 'essentials', 'transport', 'dining', 'urgent'];

const SPLIT_METHODS: Array<{ key: SplitMethod; label: string; description: string }> = [
  { key: 'equal', label: 'Equal', description: 'Split evenly among selected members' },
  { key: 'percentage', label: 'Percent %', description: 'Assign percentage shares totaling 100%' },
  { key: 'exact', label: 'Exact', description: 'Specify exact local amounts per person' },
  { key: 'shares', label: 'Shares', description: 'Weight split by share units (1x, 2x, etc.)' },
  { key: 'personal', label: 'Personal', description: 'Paid & kept solely by the payer' },
];

function formatDateInputValue(dateLike?: string | Date): string {
  const date = dateLike ? new Date(dateLike) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

function normalizeCategory(value?: string): ExpenseCategory {
  const lower = (value || '').toLowerCase();
  if (lower === 'groceries') return 'food';
  if (lower === 'entertainment') return 'activity';
  const matched = EXPENSE_CATEGORIES.find((cat) => cat.key === lower);
  return matched ? matched.key : 'other';
}

function normalizeSplitMethod(value?: string): SplitMethod {
  const lower = (value || '').toLowerCase();
  if (
    lower === 'equal' ||
    lower === 'percentage' ||
    lower === 'exact' ||
    lower === 'shares' ||
    lower === 'personal'
  ) {
    return lower;
  }
  return 'equal';
}

function computeShareMinorSplits(
  totalMinor: number,
  members: Array<{ userId: string; displayName: string; shares: number }>,
): Array<{ userId: string; displayName: string; shares: number; amountMinor: number }> {
  const totalShares = members.reduce((sum, m) => sum + (m.shares > 0 ? m.shares : 0), 0);
  if (totalShares <= 0 || members.length === 0) {
    return members.map((m) => ({ ...m, amountMinor: 0 }));
  }

  const rawRows = members.map((m) => {
    const exact = (totalMinor * Math.max(0, m.shares)) / totalShares;
    const floored = Math.floor(exact);
    return {
      ...m,
      amountMinor: floored,
      fraction: exact - floored,
    };
  });

  const allocated = rawRows.reduce((sum, r) => sum + r.amountMinor, 0);
  const remainder = totalMinor - allocated;
  const order = rawRows
    .map((row, idx) => ({ idx, fraction: row.fraction }))
    .sort((a, b) => b.fraction - a.fraction);

  for (let i = 0; i < Math.abs(remainder); i += 1) {
    const target = order[i % order.length];
    if (target) {
      rawRows[target.idx].amountMinor += remainder >= 0 ? 1 : -1;
    }
  }

  return rawRows.map(({ userId, displayName, shares, amountMinor }) => ({
    userId,
    displayName,
    shares,
    amountMinor,
  }));
}

interface InnerFormProps {
  mode: 'add' | 'edit';
  trip: ITrip | null;
  availableTrips: ITrip[];
  selectedTripId: string;
  onSelectTrip: (tripId: string) => void;
  expenseToEdit?: EditableExpense;
  presetTitle?: string;
  presetAmount?: string;
  presetCategory?: string;
  presetNotes?: string;
  presetStopId?: string;
}

function getMemberName(member: ITripMember): string {
  return member.displayName || member.userId;
}

function ExpenseFormInner({
  mode,
  trip,
  availableTrips,
  selectedTripId,
  onSelectTrip,
  expenseToEdit,
  presetTitle,
  presetAmount,
  presetCategory,
  presetNotes,
  presetStopId,
}: InnerFormProps) {
  const router = useRouter();
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const { mutate: createExpense, isPending: isCreating } = useCreateExpense();
  const { mutate: updateExpense, isPending: isUpdating } = useUpdateExpense();

  const activeMembers = useMemo<ITripMember[]>(
    () => (trip?.members || []).filter((m) => m.isActive !== false),
    [trip],
  );

  const stops = useMemo<TripStopItem[]>(() => {
    const raw = (trip?.stops || []) as TripStopItem[];
    if (raw.length > 0) return raw;
    if (!selectedTripId) return [];
    return [
      {
        _id: `stop_${selectedTripId}`,
        title: 'General',
        city: '',
        country: '',
        order: 0,
        currency: trip?.baseCurrency || 'INR',
        currentExchangeRate: 1,
      },
    ];
  }, [trip, selectedTripId]);

  const [currentStep, setCurrentStep] = useState<number>(0);
  const [showTripModal, setShowTripModal] = useState(false);

  const [title, setTitle] = useState<string>(
    () => expenseToEdit?.title ?? presetTitle ?? '',
  );
  const [category, setCategory] = useState<ExpenseCategory>(() =>
    normalizeCategory(expenseToEdit?.category ?? presetCategory),
  );
  const [amountLocal, setAmountLocal] = useState<string>(() => {
    if (expenseToEdit?.amountLocal !== undefined) {
      return String(expenseToEdit.amountLocal);
    }
    return presetAmount ?? '';
  });
  const [stopId, setStopId] = useState<string>(() => {
    if (expenseToEdit?.stopId) return expenseToEdit.stopId;
    if (presetStopId && stops.some((s) => s._id === presetStopId)) {
      return presetStopId;
    }
    return stops[0]?._id ?? '';
  });
  const [paidBy, setPaidBy] = useState<string>(() => {
    if (expenseToEdit?.paidBy) return expenseToEdit.paidBy;
    if (user?._id && activeMembers.some((m) => m.userId === user._id)) {
      return user._id;
    }
    return activeMembers[0]?.userId ?? user?._id ?? '';
  });
  const [dateStr, setDateStr] = useState<string>(() =>
    formatDateInputValue(expenseToEdit?.date),
  );
  const [notes, setNotes] = useState<string>(
    () => expenseToEdit?.notes ?? presetNotes ?? '',
  );
  const [tags, setTags] = useState<string[]>(() => {
    if (expenseToEdit?.tags?.length) return expenseToEdit.tags;
    if (presetTitle) return ['booking', 'vendor'];
    return [];
  });
  const [tagDraft, setTagDraft] = useState('');
  const [latitude, setLatitude] = useState<string>(() => {
    const lat = expenseToEdit?.location?.latitude ?? expenseToEdit?.location?.lat;
    return lat !== undefined ? String(lat) : '';
  });
  const [longitude, setLongitude] = useState<string>(() => {
    const lng = expenseToEdit?.location?.longitude ?? expenseToEdit?.location?.lng;
    return lng !== undefined ? String(lng) : '';
  });
  const [showCoordinates, setShowCoordinates] = useState(
    () =>
      expenseToEdit?.location?.latitude !== undefined ||
      expenseToEdit?.location?.lat !== undefined ||
      expenseToEdit?.location?.longitude !== undefined ||
      expenseToEdit?.location?.lng !== undefined,
  );
  const [isLocating, setIsLocating] = useState(false);
  const [locationName, setLocationName] = useState<string>(
    () => expenseToEdit?.location?.name ?? expenseToEdit?.location?.placeName ?? '',
  );
  const [locationMeta, setLocationMeta] = useState<{
    address?: string;
    placeName?: string;
    city?: string;
    country?: string;
    source?: 'gps' | 'manual' | 'unavailable';
  }>(() => ({
    address: expenseToEdit?.location?.address,
    placeName: expenseToEdit?.location?.placeName,
    city: expenseToEdit?.location?.city,
    country: expenseToEdit?.location?.country,
    source: expenseToEdit?.location?.source,
  }));
  const [locationSuggestions, setLocationSuggestions] = useState<LocationSearchItem[]>([]);
  const [isSearchingLocations, setIsSearchingLocations] = useState(false);
  const [locationSearchError, setLocationSearchError] = useState(false);
  const [hasSearchedLocations, setHasSearchedLocations] = useState(false);

  const [splitMethod, setSplitMethod] = useState<SplitMethod>(() =>
    normalizeSplitMethod(expenseToEdit?.splitMethod),
  );

  const [equalMemberIds, setEqualMemberIds] = useState<string[]>(() => {
    if (expenseToEdit?.splitMethod === 'equal' && expenseToEdit.splits?.length) {
      return expenseToEdit.splits.map((s) => s.userId);
    }
    return activeMembers.map((m) => m.userId);
  });

  const [percentageByMember, setPercentageByMember] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    const existing = new Map(
      (expenseToEdit?.splits || []).map((s) => [s.userId, s.percentage]),
    );
    const evenPct =
      activeMembers.length > 0 ? (100 / activeMembers.length).toFixed(2) : '0';
    activeMembers.forEach((m) => {
      const val = existing.get(m.userId);
      map[m.userId] = val !== undefined ? String(val) : expenseToEdit ? '0' : evenPct;
    });
    return map;
  });

  const [exactByMember, setExactByMember] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    const existing = new Map(
      (expenseToEdit?.splits || []).map((s) => [s.userId, s.amountLocal]),
    );
    activeMembers.forEach((m) => {
      const val = existing.get(m.userId);
      map[m.userId] = val !== undefined ? String(val) : '0';
    });
    return map;
  });

  const [sharesByMember, setSharesByMember] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    const existing = new Map(
      (expenseToEdit?.splits || []).map((s) => [s.userId, s.shares]),
    );
    activeMembers.forEach((m) => {
      const val = existing.get(m.userId);
      map[m.userId] = val !== undefined ? String(val) : '1';
    });
    return map;
  });

  useEffect(() => {
    const query = locationName.trim();
    if (
      query.length < 3 ||
      latitude.trim().length > 0 ||
      longitude.trim().length > 0
    ) {
      return;
    }

    const controller = new AbortController();
    let requestTimeoutId: number | undefined;
    const timeoutId = window.setTimeout(() => {
      setIsSearchingLocations(true);
      setLocationSearchError(false);
      requestTimeoutId = window.setTimeout(() => {
        setIsSearchingLocations(false);
        setLocationSearchError(true);
        setHasSearchedLocations(true);
        controller.abort();
      }, 6_000);
      void locationApi
        .searchLocations(query, controller.signal)
        .then((response) => {
          if (controller.signal.aborted) return;
          setLocationSuggestions(
            (response.data || []).filter(
              (location) =>
                Number.isFinite(location.lat) && Number.isFinite(location.lng),
            ),
          );
          setHasSearchedLocations(true);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setLocationSuggestions([]);
          setLocationSearchError(true);
          setHasSearchedLocations(true);
        })
        .finally(() => {
          if (requestTimeoutId !== undefined) {
            window.clearTimeout(requestTimeoutId);
          }
          if (!controller.signal.aborted) setIsSearchingLocations(false);
        });
    }, 350);

    return () => {
      window.clearTimeout(timeoutId);
      if (requestTimeoutId !== undefined) {
        window.clearTimeout(requestTimeoutId);
      }
      controller.abort();
    };
  }, [locationName, latitude, longitude]);

  const selectedStop = stops.find((s) => s._id === stopId) || stops[0];
  const currency = selectedStop?.currency || trip?.baseCurrency || 'INR';
  const baseCurrency = trip?.baseCurrency || 'INR';
  const exchangeRate = selectedStop?.currentExchangeRate || 1;
  const parsedAmount = Number.parseFloat(amountLocal) || 0;
  const isSubmitting = isCreating || isUpdating;

  const currentUserMember = activeMembers.find((m) => m.userId === user?._id);
  const currentUserRole = currentUserMember?.role;

  const previewSplits = useMemo<SplitPreviewRow[]>(() => {
    if (parsedAmount <= 0) return [];
    const totalMinor = toMinorUnits(parsedAmount, currency);

    switch (splitMethod) {
      case 'personal': {
        const payer = activeMembers.find((m) => m.userId === paidBy);
        const amtBase = toMajorUnits(Math.round(totalMinor * exchangeRate), baseCurrency);
        return [
          {
            userId: paidBy,
            displayName: payer?.displayName || 'You',
            amountLocal: toMajorUnits(totalMinor, currency),
            amountBase: amtBase,
          },
        ];
      }
      case 'equal': {
        const selected = activeMembers.filter((m) => equalMemberIds.includes(m.userId));
        return splitEqual(
          totalMinor,
          selected.map((m) => ({ userId: m.userId, displayName: getMemberName(m) })),
        ).map((row) => ({
          userId: row.userId,
          displayName: row.displayName,
          amountLocal: toMajorUnits(row.amountMinor, currency),
          amountBase: toMajorUnits(Math.round(row.amountMinor * exchangeRate), baseCurrency),
        }));
      }
      case 'percentage': {
        const rows = activeMembers.map((m) => ({
          userId: m.userId,
          displayName: getMemberName(m),
          percentage: Number.parseFloat(percentageByMember[m.userId] || '0') || 0,
        }));
        return splitByPercentage(totalMinor, rows).map((row) => {
          const pct = Number.parseFloat(percentageByMember[row.userId] || '0') || 0;
          return {
            userId: row.userId,
            displayName: row.displayName,
            percentage: pct,
            amountLocal: toMajorUnits(row.amountMinor, currency),
            amountBase: toMajorUnits(Math.round(row.amountMinor * exchangeRate), baseCurrency),
          };
        });
      }
      case 'exact': {
        return activeMembers.map((m) => {
          const val = Number.parseFloat(exactByMember[m.userId] || '0') || 0;
          const minor = toMinorUnits(val, currency);
          return {
            userId: m.userId,
            displayName: getMemberName(m),
            amountLocal: toMajorUnits(minor, currency),
            amountBase: toMajorUnits(Math.round(minor * exchangeRate), baseCurrency),
          };
        });
      }
      case 'shares': {
        const rows = activeMembers.map((m) => ({
          userId: m.userId,
          displayName: getMemberName(m),
          shares: Math.max(0, Number.parseInt(sharesByMember[m.userId] || '1', 10) || 0),
        }));
        return computeShareMinorSplits(totalMinor, rows).map((row) => ({
          userId: row.userId,
          displayName: row.displayName,
          shares: row.shares,
          amountLocal: toMajorUnits(row.amountMinor, currency),
          amountBase: toMajorUnits(Math.round(row.amountMinor * exchangeRate), baseCurrency),
        }));
      }
      default:
        return [];
    }
  }, [
    parsedAmount,
    currency,
    baseCurrency,
    exchangeRate,
    splitMethod,
    activeMembers,
    paidBy,
    equalMemberIds,
    percentageByMember,
    exactByMember,
    sharesByMember,
  ]);

  if (currentUserRole === 'viewer') {
    return (
      <Card variant="outlined" padding="lg">
        <EmptyState
          icon="shield"
          title="View-Only Access"
          description="You do not have permission to add or edit expenses on this trip."
          actionLabel="Go Back"
          onAction={() => router.back()}
        />
      </Card>
    );
  }

  const handleToggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const handleAddCustomTag = () => {
    const cleaned = tagDraft.trim().toLowerCase();
    if (!cleaned) return;
    if (!tags.includes(cleaned)) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagDraft('');
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast.warning(
        'Location Unavailable',
        'Your browser does not support current location.',
      );
      return;
    }

    setIsLocating(true);
    setLocationSuggestions([]);
    setIsSearchingLocations(false);
    setLocationSearchError(false);
    setHasSearchedLocations(false);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const { latitude: lat, longitude: lng } = coords;
        setLatitude(String(lat));
        setLongitude(String(lng));
        setShowCoordinates(true);

        try {
          const response = await locationApi.getLocationInfo(lat, lng);
          const nestedData = response.data?.data;
          const locationDetails =
            nestedData && typeof nestedData === 'object' && !Array.isArray(nestedData)
              ? (nestedData as Record<string, unknown>)
              : response.data;
          const resolvedName = [
            locationDetails?.displayName,
            locationDetails?.name,
            locationDetails?.city,
            locationDetails?.address,
          ].find((value): value is string => typeof value === 'string' && value.trim().length > 0);

          if (resolvedName) setLocationName(resolvedName);
          setLocationMeta({
            address:
              typeof locationDetails?.address === 'string'
                ? locationDetails.address
                : undefined,
            placeName:
              (typeof locationDetails?.displayName === 'string' && locationDetails.displayName) ||
              (typeof locationDetails?.name === 'string' && locationDetails.name) ||
              resolvedName,
            city: typeof locationDetails?.city === 'string' ? locationDetails.city : undefined,
            country:
              typeof locationDetails?.country === 'string' ? locationDetails.country : undefined,
            source: 'gps',
          });
          if (response.success) {
            showToast.success(
              'Location Added',
              resolvedName
                ? 'Your place and coordinates are ready.'
                : 'Your coordinates are ready.',
            );
          } else {
            showToast.warning(
              'Coordinates Added',
              'Your coordinates are ready, but we could not resolve a place name.',
            );
          }
        } catch {
          setLocationMeta((prev) => ({ ...prev, source: 'gps' }));
          showToast.warning(
            'Coordinates Added',
            'Your coordinates are ready, but we could not resolve a place name.',
          );
        } finally {
          setIsLocating(false);
        }
      },
      (error) => {
        setIsLocating(false);
        const message =
          error.code === error.PERMISSION_DENIED
            ? 'Allow location access in your browser to use this feature.'
            : error.code === error.POSITION_UNAVAILABLE
              ? 'Your device could not determine its current location.'
              : 'Finding your location took too long. Please try again.';
        showToast.warning('Could Not Get Location', message);
      },
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 10_000 },
    );
  };

  const handleToggleEqualMember = (userId: string) => {
    setEqualMemberIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const handleNext = () => {
    if (currentStep === 0) {
      if (!selectedTripId) {
        showToast.warning(
          'Select a Trip First',
          'Choose a trip or create a new one before logging an expense.',
        );
        return;
      }
      if (!title.trim()) {
        showToast.warning('Missing Title', 'Please enter what this expense was for.');
        return;
      }
      if (!amountLocal || parsedAmount <= 0) {
        showToast.warning('Invalid Amount', 'Please enter a valid expense amount.');
        return;
      }
      if (stops.length === 0) {
        showToast.warning(
          'No Stops Found',
          'This trip has no stops. Please add a stop from the trip dashboard first.',
        );
        return;
      }
      if (!stopId) {
        showToast.warning('No Stop Selected', 'Please select a location/stop.');
        return;
      }
    } else if (currentStep === 1) {
      if (splitMethod === 'equal' && equalMemberIds.length === 0) {
        showToast.warning(
          'Select Members',
          'Please select at least one member to split this expense with.',
        );
        return;
      }
      if (splitMethod === 'percentage') {
        const totalPercent = activeMembers.reduce(
          (sum, m) => sum + (Number.parseFloat(percentageByMember[m.userId] || '0') || 0),
          0,
        );
        if (Math.abs(totalPercent - 100) > 0.05) {
          showToast.warning(
            'Invalid Percentage',
            `Percentages must add up to 100%. (Current total: ${totalPercent.toFixed(2)}%)`,
          );
          return;
        }
      }
      if (splitMethod === 'exact') {
        const totalExact = activeMembers.reduce(
          (sum, m) => sum + (Number.parseFloat(exactByMember[m.userId] || '0') || 0),
          0,
        );
        if (Math.abs(totalExact - parsedAmount) > 0.05) {
          showToast.warning(
            'Amount Mismatch',
            `Split amounts must sum to ${parsedAmount.toFixed(2)}. (Current sum: ${totalExact.toFixed(2)})`,
          );
          return;
        }
      }
      if (splitMethod === 'shares') {
        const totalShares = activeMembers.reduce(
          (sum, m) => sum + (Number.parseInt(sharesByMember[m.userId] || '0', 10) || 0),
          0,
        );
        if (totalShares <= 0) {
          showToast.warning('Invalid Shares', 'Assign at least 1 share before continuing.');
          return;
        }
      }
    }

    setCurrentStep((prev) => Math.min(2, prev + 1));
  };

  const handleSubmit = () => {
    if (isSubmitting) return;
    if (!selectedTripId) {
      showToast.warning(
        'Select a Trip First',
        'Choose a trip or create one before saving this expense.',
      );
      return;
    }

    if (!title.trim()) {
      showToast.warning('Missing Title', 'Please enter what this expense was for.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      showToast.warning('Invalid Amount', 'Please enter a valid expense amount greater than 0.');
      return;
    }

    let splitPayload: Record<string, unknown>;
    if (splitMethod === 'equal') {
      splitPayload = { method: 'equal', memberIds: equalMemberIds };
    } else if (splitMethod === 'personal') {
      splitPayload = { method: 'personal' };
    } else if (splitMethod === 'percentage') {
      splitPayload = {
        method: 'percentage',
        members: activeMembers.map((m) => ({
          userId: m.userId,
          displayName: m.displayName,
          percentage: Number.parseFloat(percentageByMember[m.userId] || '0') || 0,
        })),
      };
    } else if (splitMethod === 'exact') {
      splitPayload = {
        method: 'exact',
        members: activeMembers.map((m) => ({
          userId: m.userId,
          displayName: m.displayName,
          amountLocal: Number.parseFloat(exactByMember[m.userId] || '0') || 0,
        })),
      };
    } else {
      splitPayload = {
        method: 'shares',
        members: activeMembers.map((m) => ({
          userId: m.userId,
          displayName: m.displayName,
          shares: Math.max(0, Number.parseInt(sharesByMember[m.userId] || '1', 10) || 0),
        })),
      };
    }

    const parsedLat = Number.parseFloat(latitude);
    const parsedLng = Number.parseFloat(longitude);
    const hasLocation = Number.isFinite(parsedLat) && Number.isFinite(parsedLng);

    const locationPayload = hasLocation
      ? {
          latitude: parsedLat,
          longitude: parsedLng,
          ...(locationName.trim() ? { name: locationName.trim() } : {}),
          ...(locationMeta.address ? { address: locationMeta.address } : {}),
          ...(locationMeta.placeName || locationName.trim()
            ? { placeName: locationMeta.placeName || locationName.trim() }
            : {}),
          ...(locationMeta.city ? { city: locationMeta.city } : {}),
          ...(locationMeta.country ? { country: locationMeta.country } : {}),
          source: locationMeta.source || 'manual',
        }
      : undefined;

    if (mode === 'edit' && expenseToEdit?._id) {
      const updatePayload: Record<string, unknown> = {
        title: title.trim(),
        category,
        amountLocal: parsedAmount,
        paidBy,
        date: new Date(`${dateStr}T12:00:00.000Z`).toISOString(),
        split: splitPayload,
      };
      if (notes.trim()) updatePayload.notes = notes.trim();
      if (tags.length > 0) updatePayload.tags = tags;
      if (locationPayload) updatePayload.location = locationPayload;

      updateExpense(
        {
          expenseId: expenseToEdit._id,
          data: updatePayload,
          tripId: expenseToEdit.tripId || selectedTripId,
          stopId: expenseToEdit.stopId || stopId,
        },
        {
          onSuccess: () => {
            showToast.success('Updated', 'Expense updated successfully.');
            router.push(`/expenses/${expenseToEdit._id}`);
          },
          onError: (err: unknown) => {
            const msg = err instanceof Error ? err.message : 'Failed to update expense';
            showToast.error('Update Failed', msg);
          },
        },
      );
      return;
    }

    const createPayload: Record<string, unknown> = {
      stopId,
      title: title.trim(),
      category,
      amountLocal: parsedAmount,
      paidBy,
      date: new Date(`${dateStr}T12:00:00.000Z`).toISOString(),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      ...(tags.length > 0 ? { tags } : {}),
      ...(locationPayload ? { location: locationPayload } : {}),
      split: splitPayload,
    };

    createExpense(createPayload, {
      onSuccess: () => {
        showToast.success('Expense Added', 'Expense logged to trip ledger.');
        router.push(`/trips/${selectedTripId}/expenses`);
      },
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Failed to create expense';
        showToast.error('Create Failed', msg);
      },
    });
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            leftIcon={<AppIcon name="x" size={18} />}
          >
            Cancel
          </Button>
          <div className="min-w-0">
            <Typography variant="h1" weight="bold" color="textPrimary">
              {mode === 'edit' ? 'Edit Expense' : 'Add Expense'}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Add the details, choose how to split it, then review before saving.
            </Typography>
          </div>
        </div>

        {mode === 'add' && (
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              router.push(
                selectedTripId
                  ? `/receipts/upload?tripId=${encodeURIComponent(selectedTripId)}`
                  : '/receipts/upload',
              )
            }
            leftIcon={<AppIcon name="camera" size={16} />}
            className="self-start sm:self-auto"
          >
            Scan Receipt
          </Button>
        )}
      </header>

      <Card variant="outlined" padding="sm">
        <div className="mb-3 flex items-center justify-between gap-3">
          <Typography variant="caption" weight="semibold" color="textSecondary">
            STEP {currentStep + 1} OF {STEP_LABELS.length}
          </Typography>
          <Typography variant="caption" weight="bold" color="textPrimary">
            {STEP_LABELS[currentStep]}
          </Typography>
        </div>
        <div className="flex items-center gap-2 sm:gap-3" aria-label="Expense progress">
          {STEP_LABELS.map((label, idx) => {
            const isActive = idx === currentStep;
            const isDone = idx < currentStep;
            return (
              <React.Fragment key={label}>
                <button
                  type="button"
                  disabled={idx > currentStep}
                  aria-current={isActive ? 'step' : undefined}
                  aria-label={`${label}${isDone ? ', completed' : isActive ? ', current step' : ''}`}
                  onClick={() => {
                    if (idx < currentStep) setCurrentStep(idx);
                  }}
                  className="flex min-w-0 shrink-0 items-center gap-2 text-left disabled:cursor-default"
                >
                  <motion.span
                    layout
                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
                    style={{
                      backgroundColor: isDone
                        ? 'var(--token-semantic-colors-positive)'
                        : isActive
                          ? 'var(--token-semantic-colors-accent)'
                          : 'var(--token-semantic-colors-surface-muted)',
                      color:
                        isDone || isActive
                          ? 'var(--token-semantic-colors-accent-on)'
                          : 'var(--token-semantic-colors-text-secondary)',
                    }}
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  >
                    {isDone ? <AppIcon name="check" size={14} /> : idx + 1}
                  </motion.span>
                  <Typography
                    variant="caption"
                    weight={isActive ? 'bold' : 'medium'}
                    color={isActive ? 'textPrimary' : 'textSecondary'}
                    className="hidden sm:block"
                  >
                    {label}
                  </Typography>
                </button>
                {idx < STEP_LABELS.length - 1 && (
                  <div
                    className="relative h-1 min-w-2 flex-1 overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--token-semantic-colors-border-light)' }}
                  >
                    <motion.div
                      className="absolute inset-y-0 left-0 rounded-full"
                      style={{ backgroundColor: 'var(--token-semantic-colors-positive)' }}
                      initial={false}
                      animate={{ width: isDone ? '100%' : '0%' }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.24 }}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </Card>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={currentStep}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: 'easeOut' }}
        >
      {currentStep === 0 && (
        <div className="space-y-3">
          {/* Trip Selector Banner */}
          <aside className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Card variant="outlined" padding="md">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: 'var(--token-semantic-colors-accent-soft)',
                      color: 'var(--token-semantic-colors-accent)',
                    }}
                  >
                    <AppIcon name="briefcase" size={18} />
                  </span>
                  <div className="min-w-0">
                    <Typography variant="caption" color="textSecondary">
                      Adding to trip
                    </Typography>
                    <Typography variant="body" weight="semibold" color="textPrimary" truncate>
                      {trip?.title || 'Select a trip'}
                    </Typography>
                  </div>
                </div>

                {mode === 'add' && availableTrips.length > 1 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowTripModal(true)}
                    rightIcon={<AppIcon name="chevron-down" size={16} />}
                  >
                    Change
                  </Button>
                )}
              </div>
            </Card>

            <GlassCard variant="prominent" padding="sm">
              <div className="space-y-3 text-center">
                <div className="flex items-center justify-center gap-2">
                  <AppIcon
                    name="wallet"
                    size={15}
                    color="var(--token-semantic-colors-accent)"
                  />
                  <Typography variant="caption" weight="semibold" color="textSecondary">
                    TOTAL AMOUNT · {currency}
                  </Typography>
                </div>
                <Input
                  label="Local Amount"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={amountLocal}
                  onChangeText={setAmountLocal}
                  required
                  className="text-center text-2xl font-bold tabular-nums"
                />
                {currency !== baseCurrency && parsedAmount > 0 && (
                  <Typography variant="caption" color="textSecondary" className="tabular-nums">
                    ≈ {formatCurrency(parsedAmount * exchangeRate, baseCurrency)} in base currency
                  </Typography>
                )}
              </div>
            </GlassCard>

            <Card variant="outlined" padding="md">
              <div className="flex items-center gap-3">
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                  style={{
                    backgroundColor: 'var(--token-semantic-colors-surface-muted)',
                    color: 'var(--token-semantic-colors-accent)',
                  }}
                >
                  <AppIcon name="users" size={17} />
                </span>
                <div>
                  <Typography variant="bodySm" weight="semibold" color="textPrimary">
                    {activeMembers.length} trip {activeMembers.length === 1 ? 'member' : 'members'}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Configure who shares this expense in the next step.
                  </Typography>
                </div>
              </div>
            </Card>
          </aside>

          <Card variant="outlined" padding="md" className="min-w-0 space-y-4">
            <div>
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Expense details
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Tell your group what this payment was for.
              </Typography>
            </div>

            <Input
              label="What was this for?"
              placeholder="e.g. Dinner at Fisherman's Wharf"
              value={title}
              onChangeText={setTitle}
              required
            />

            <div className="space-y-2">
              <Typography variant="caption" weight="semibold" color="textSecondary">
                Category
              </Typography>
              <div
                className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                role="group"
                aria-label="Expense category"
              >
                {EXPENSE_CATEGORIES.map((cat) => {
                  const selected = category === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setCategory(cat.key)}
                      aria-pressed={selected}
                      className="flex min-h-12 min-w-0 items-center gap-2 rounded-xl border px-2.5 text-left text-xs font-semibold transition-all hover:-translate-y-0.5"
                      style={{
                        borderColor: selected
                          ? 'var(--token-semantic-colors-accent)'
                          : 'var(--token-semantic-colors-border)',
                        backgroundColor: selected
                          ? 'var(--token-semantic-colors-accent-soft)'
                          : 'var(--token-semantic-colors-surface)',
                        color: selected
                          ? 'var(--token-semantic-colors-accent)'
                          : 'var(--token-semantic-colors-text-secondary)',
                      }}
                    >
                      <span
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-lg"
                        style={{
                          backgroundColor: selected
                            ? 'var(--token-semantic-colors-accent)'
                            : 'var(--token-semantic-colors-surface-muted)',
                          color: selected
                            ? 'var(--token-semantic-colors-accent-on)'
                            : 'var(--token-semantic-colors-text-secondary)',
                        }}
                      >
                        <AppIcon name={cat.icon} size={14} />
                      </span>
                      <span className="truncate">{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-text-secondary">
                  Stop / Currency
                </label>
                <select
                  value={stopId}
                  onChange={(e) => setStopId(e.target.value)}
                  required
                  className="w-full rounded-xl border px-3 py-2.5 text-sm"
                  style={{
                    borderColor: 'var(--token-semantic-colors-border)',
                    backgroundColor: 'var(--token-semantic-colors-surface)',
                    color: 'var(--token-semantic-colors-text-primary)',
                  }}
                >
                  {stops.map((stop) => (
                    <option key={stop._id} value={stop._id}>
                      {stop.title || stop.city || 'General'} ({stop.currency || baseCurrency})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-text-secondary">
                  Paid By
                </label>
                <select
                  value={paidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                  required
                  className="w-full rounded-xl border px-3 py-2.5 text-sm"
                  style={{
                    borderColor: 'var(--token-semantic-colors-border)',
                    backgroundColor: 'var(--token-semantic-colors-surface)',
                    color: 'var(--token-semantic-colors-text-primary)',
                  }}
                >
                  {activeMembers.map((member) => (
                    <option key={member.userId} value={member.userId}>
                      {member.displayName}
                      {member.userId === user?._id ? ' (You)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Date"
                type="date"
                value={dateStr}
                onChangeText={setDateStr}
              />
              <div className="relative grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
                <Input
                  label="Location Name (Optional)"
                  placeholder="e.g. Old Quarter, Hanoi"
                  value={locationName}
                  onChangeText={(value) => {
                    setLocationName(value);
                    setLatitude('');
                    setLongitude('');
                    setLocationMeta({ source: 'manual' });
                    setLocationSuggestions([]);
                    setIsSearchingLocations(false);
                    setLocationSearchError(false);
                    setHasSearchedLocations(false);
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  title="Use current location"
                  aria-label="Use current location"
                  loading={isLocating}
                  onClick={handleUseCurrentLocation}
                  leftIcon={<AppIcon name="map-pin" size={15} />}
                  className="shrink-0"
                >
                  Use GPS
                </Button>
                {(locationSuggestions.length > 0 ||
                  isSearchingLocations ||
                  locationSearchError ||
                  hasSearchedLocations) && (
                  <div
                    role="group"
                    aria-label="Location suggestions"
                    className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border shadow-lg"
                    style={{
                      borderColor: 'var(--token-semantic-colors-border)',
                      backgroundColor: 'var(--token-semantic-colors-surface)',
                    }}
                  >
                    {isSearchingLocations && (
                      <p
                        className="px-3 py-2 text-xs"
                        style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                      >
                        Searching places…
                      </p>
                    )}
                    {locationSuggestions.map((location, index) => {
                      const locationLabel = getLocationLabel(location);
                      const placeDetails = [
                        location.city,
                        location.state,
                        location.country,
                      ]
                        .filter(Boolean)
                        .join(', ');

                      return (
                        <button
                          key={`${locationLabel}-${location.lat}-${location.lng}-${index}`}
                          type="button"
                          onClick={() => {
                            setLocationName(locationLabel);
                            setLatitude(String(location.lat));
                            setLongitude(String(location.lng));
                            setLocationMeta({
                              address: placeDetails || locationLabel,
                              placeName: locationLabel,
                              city: location.city,
                              country: location.country,
                              source: 'manual',
                            });
                            setShowCoordinates(true);
                            setLocationSuggestions([]);
                            setLocationSearchError(false);
                            setHasSearchedLocations(false);
                          }}
                          className="flex w-full items-start gap-2 border-b px-3 py-2.5 text-left text-sm last:border-b-0 hover:bg-black/5"
                          style={{
                            borderColor: 'var(--token-semantic-colors-border-light)',
                            color: 'var(--token-semantic-colors-text-primary)',
                          }}
                        >
                          <AppIcon
                            name="map-pin"
                            size={15}
                            color="var(--token-semantic-colors-accent)"
                          />
                          <span className="min-w-0">
                            <span className="block truncate font-medium">
                              {locationLabel}
                            </span>
                            {placeDetails && placeDetails !== locationLabel && (
                              <span
                                className="block truncate text-xs"
                                style={{
                                  color: 'var(--token-semantic-colors-text-secondary)',
                                }}
                              >
                                {placeDetails}
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                    {locationSearchError && (
                      <p
                        role="status"
                        className="px-3 py-2 text-xs"
                        style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                      >
                        Place search is unavailable. You can still use GPS or enter coordinates.
                      </p>
                    )}
                    {hasSearchedLocations &&
                      !isSearchingLocations &&
                      !locationSearchError &&
                      locationSuggestions.length === 0 && (
                        <p
                          role="status"
                          className="px-3 py-2 text-xs"
                          style={{
                            color: 'var(--token-semantic-colors-text-secondary)',
                          }}
                        >
                          No matching places found.
                        </p>
                      )}
                  </div>
                )}
              </div>
            </div>

            <details
              open={showCoordinates}
              onToggle={(event) => setShowCoordinates(event.currentTarget.open)}
              className="rounded-xl border p-3"
              style={{
                borderColor: 'var(--token-semantic-colors-border-light)',
                backgroundColor: 'var(--token-semantic-colors-surface)',
              }}
            >
              <summary
                className="cursor-pointer text-sm font-semibold"
                style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
              >
                Precise map coordinates
              </summary>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Latitude (Optional)"
                  type="number"
                  step="any"
                  placeholder="e.g. 21.0285"
                  value={latitude}
                  onChangeText={(value) => {
                    setLatitude(value);
                    setLocationMeta((prev) => ({ ...prev, source: 'manual' }));
                    setLocationSuggestions([]);
                    setIsSearchingLocations(false);
                    setLocationSearchError(false);
                    setHasSearchedLocations(false);
                  }}
                />
                <Input
                  label="Longitude (Optional)"
                  type="number"
                  step="any"
                  placeholder="e.g. 105.8542"
                  value={longitude}
                  onChangeText={(value) => {
                    setLongitude(value);
                    setLocationMeta((prev) => ({ ...prev, source: 'manual' }));
                    setLocationSuggestions([]);
                    setIsSearchingLocations(false);
                    setLocationSearchError(false);
                    setHasSearchedLocations(false);
                  }}
                />
              </div>
            </details>

            <Input
              label="Notes (Optional)"
              placeholder="Receipt number, table note, or context..."
              value={notes}
              onChangeText={setNotes}
            />

            {/* Tags */}
            <div className="space-y-2">
              <Typography variant="caption" weight="semibold" color="textSecondary">
                Tags
              </Typography>
              <div className="flex flex-wrap gap-2">
                {QUICK_TAGS.map((tag) => {
                  const active = tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleToggleTag(tag)}
                      className="rounded-full border px-3 py-1 text-xs font-medium"
                      style={{
                        borderColor: active
                          ? 'var(--token-semantic-colors-accent)'
                          : 'var(--token-semantic-colors-border)',
                        backgroundColor: active
                          ? 'var(--token-semantic-colors-accent-soft)'
                          : 'var(--token-semantic-colors-surface)',
                        color: active
                          ? 'var(--token-semantic-colors-accent)'
                          : 'var(--token-semantic-colors-text-secondary)',
                      }}
                    >
                      #{tag}
                    </button>
                  );
                })}
                {tags
                  .filter((tag) => !QUICK_TAGS.includes(tag))
                  .map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleToggleTag(tag)}
                      className="rounded-full border px-3 py-1 text-xs font-medium"
                      style={{
                        borderColor: 'var(--token-semantic-colors-accent)',
                        backgroundColor: 'var(--token-semantic-colors-accent-soft)',
                        color: 'var(--token-semantic-colors-accent)',
                      }}
                    >
                      #{tag} ×
                    </button>
                  ))}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="min-w-0 flex-1">
                  <Input
                    placeholder="Add custom tag..."
                    value={tagDraft}
                    onChangeText={setTagDraft}
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAddCustomTag}
                  className="self-start sm:self-auto"
                >
                  Add Tag
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Step 2: Split Configuration */}
      {currentStep === 1 && (
        <div className="mx-auto w-full max-w-6xl space-y-4">
          <Card variant="outlined" padding="md" className="space-y-3">
            <div>
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Choose how to split
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Select a method, then adjust the members or amounts below.
              </Typography>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
              {SPLIT_METHODS.map((item) => {
                const selected = splitMethod === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSplitMethod(item.key)}
                    aria-pressed={selected}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-center text-xs font-semibold transition-colors"
                    style={{
                      borderColor: selected
                        ? 'var(--token-semantic-colors-accent)'
                        : 'var(--token-semantic-colors-border)',
                      backgroundColor: selected
                        ? 'var(--token-semantic-colors-accent-soft)'
                        : 'var(--token-semantic-colors-surface)',
                      color: selected
                        ? 'var(--token-semantic-colors-accent)'
                        : 'var(--token-semantic-colors-text-secondary)',
                    }}
                  >
                    {item.label}
                    {selected ? <AppIcon name="check" size={14} /> : null}
                  </button>
                );
              })}
            </div>
            <Typography variant="caption" color="textSecondary">
              {SPLIT_METHODS.find((m) => m.key === splitMethod)?.description}
            </Typography>
          </Card>

          <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-12">
            <Card variant="outlined" padding="md" className="min-w-0 space-y-3 lg:col-span-7">
              {splitMethod === 'personal' && (
                <Typography variant="body" color="textSecondary">
                Recorded as a personal expense paid and owed solely by{' '}
                <strong className="text-text-primary">
                  {activeMembers.find((m) => m.userId === paidBy)?.displayName || 'the payer'}
                </strong>
                .
                </Typography>
              )}

              {splitMethod === 'equal' && (
                <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Typography variant="caption" weight="semibold" color="textSecondary">
                    Select Members ({equalMemberIds.length}/{activeMembers.length})
                  </Typography>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setEqualMemberIds(
                        equalMemberIds.length === activeMembers.length
                          ? []
                          : activeMembers.map((m) => m.userId),
                      )
                    }
                  >
                    {equalMemberIds.length === activeMembers.length
                      ? 'Deselect All'
                      : 'Select All'}
                  </Button>
                </div>
                {activeMembers.map((member) => {
                  const checked = equalMemberIds.includes(member.userId);
                  return (
                    <button
                      key={member.userId}
                      type="button"
                      onClick={() => handleToggleEqualMember(member.userId)}
                      className="flex w-full items-center justify-between rounded-xl border p-3 text-left"
                      style={{
                        borderColor: checked
                          ? 'var(--token-semantic-colors-accent)'
                          : 'var(--token-semantic-colors-border-light)',
                        backgroundColor: checked
                          ? 'var(--token-semantic-colors-accent-soft)'
                          : 'var(--token-semantic-colors-surface)',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
                          style={{
                            backgroundColor: 'var(--token-semantic-colors-surface-muted)',
                            color: 'var(--token-semantic-colors-text-primary)',
                          }}
                        >
                          {getInitials(member.displayName)}
                        </span>
                        <Typography variant="body" weight="medium" color="textPrimary">
                          {member.displayName}
                        </Typography>
                      </div>
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full"
                        style={{
                          backgroundColor: checked
                            ? 'var(--token-semantic-colors-accent)'
                            : 'var(--token-semantic-colors-surface-muted)',
                          color: checked
                            ? 'var(--token-semantic-colors-accent-on)'
                            : 'var(--token-semantic-colors-text-tertiary)',
                        }}
                      >
                        <AppIcon name="check" size={14} />
                      </span>
                    </button>
                  );
                })}
                </div>
              )}

              {splitMethod === 'percentage' && (
                <div className="space-y-3">
                <Typography variant="caption" weight="semibold" color="textSecondary">
                  Member Percentages (Target: 100%)
                </Typography>
                {activeMembers.map((member) => (
                  <div
                    key={member.userId}
                    className="flex items-center justify-between gap-3 rounded-xl border p-3"
                    style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                  >
                    <Typography variant="body" weight="medium" color="textPrimary">
                      {member.displayName}
                    </Typography>
                    <div className="w-28">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={percentageByMember[member.userId] ?? '0'}
                        onChangeText={(val) =>
                          setPercentageByMember((prev) => ({
                            ...prev,
                            [member.userId]: val,
                          }))
                        }
                      />
                    </div>
                  </div>
                ))}
                </div>
              )}

              {splitMethod === 'exact' && (
                <div className="space-y-3">
                <Typography variant="caption" weight="semibold" color="textSecondary">
                  Exact Local Amounts (Target: {formatCurrency(parsedAmount, currency)})
                </Typography>
                {activeMembers.map((member) => (
                  <div
                    key={member.userId}
                    className="flex items-center justify-between gap-3 rounded-xl border p-3"
                    style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                  >
                    <Typography variant="body" weight="medium" color="textPrimary">
                      {member.displayName}
                    </Typography>
                    <div className="w-32">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={exactByMember[member.userId] ?? '0'}
                        onChangeText={(val) =>
                          setExactByMember((prev) => ({
                            ...prev,
                            [member.userId]: val,
                          }))
                        }
                      />
                    </div>
                  </div>
                ))}
                </div>
              )}

              {splitMethod === 'shares' && (
                <div className="space-y-3">
                <Typography variant="caption" weight="semibold" color="textSecondary">
                  Share Units Per Member
                </Typography>
                {activeMembers.map((member) => (
                  <div
                    key={member.userId}
                    className="flex items-center justify-between gap-3 rounded-xl border p-3"
                    style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                  >
                    <Typography variant="body" weight="medium" color="textPrimary">
                      {member.displayName}
                    </Typography>
                    <div className="w-24">
                      <Input
                        type="number"
                        step="1"
                        min="0"
                        value={sharesByMember[member.userId] ?? '1'}
                        onChangeText={(val) =>
                          setSharesByMember((prev) => ({
                            ...prev,
                            [member.userId]: val,
                          }))
                        }
                      />
                    </div>
                  </div>
                ))}
                </div>
              )}
            </Card>

          {previewSplits.length > 0 && (
            <GlassCard variant="subtle" padding="md" className="min-w-0 space-y-2 lg:col-span-5">
              <div className="space-y-2">
                <div>
                  <Typography variant="subtitle" weight="bold" color="textPrimary">
                    Split preview
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {previewSplits.length} {previewSplits.length === 1 ? 'person' : 'people'} ·{' '}
                    {splitMethod}
                  </Typography>
                </div>
                {previewSplits.map((row) => (
                  <div
                    key={row.userId}
                    className="flex min-w-0 items-center justify-between gap-3 border-b py-2 last:border-b-0"
                    style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                  >
                    <div className="min-w-0">
                      <Typography variant="bodySm" weight="medium" color="textPrimary" truncate>
                        {row.displayName}
                      </Typography>
                      {row.percentage !== undefined && (
                        <Typography variant="caption" color="textSecondary">
                          {row.percentage}% share
                        </Typography>
                      )}
                      {row.shares !== undefined && (
                        <Typography variant="caption" color="textSecondary">
                          {row.shares} {row.shares === 1 ? 'share' : 'shares'}
                        </Typography>
                      )}
                    </div>
                    <div className="text-right tabular-nums">
                      <Typography variant="body" weight="semibold" color="textPrimary">
                        {formatCurrency(row.amountLocal, currency)}
                      </Typography>
                      {currency !== baseCurrency && (
                        <Typography variant="caption" color="textSecondary">
                          ≈ {formatCurrency(row.amountBase, baseCurrency)}
                        </Typography>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
          </div>
        </div>
      )}

      {/* Step 3: Review & Save */}
      {currentStep === 2 && (
        <div className="mx-auto grid w-full max-w-6xl min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-12">
          <GlassCard variant="prominent" padding="lg" className="min-w-0 space-y-4 lg:col-span-7">
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <Badge variant="default" size="sm">
                    {category.toUpperCase()}
                  </Badge>
                  <Typography variant="h2" weight="bold" color="textPrimary" className="mt-2 break-words">
                    {title}
                  </Typography>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <Typography variant="h2" weight="bold" color="textPrimary">
                    {formatCurrency(parsedAmount, currency)}
                  </Typography>
                  {currency !== baseCurrency && (
                    <Typography variant="caption" color="textSecondary">
                      ≈ {formatCurrency(parsedAmount * exchangeRate, baseCurrency)}
                    </Typography>
                  )}
                </div>
              </div>

              <div
                className="grid grid-cols-1 gap-3 border-t pt-4 sm:grid-cols-3"
                style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
              >
                <div className="min-w-0">
                  <Typography variant="caption" color="textTertiary">
                    TRIP &amp; STOP
                  </Typography>
                  <Typography variant="bodySm" weight="semibold" color="textPrimary" truncate>
                    {trip?.title || 'Trip'} · {selectedStop?.title || selectedStop?.city || 'General'}
                  </Typography>
                </div>
                <div className="min-w-0">
                  <Typography variant="caption" color="textTertiary">
                    PAID BY
                  </Typography>
                  <Typography variant="bodySm" weight="semibold" color="textPrimary" truncate>
                    {activeMembers.find((member) => member.userId === paidBy)?.displayName || 'Payer'}
                  </Typography>
                </div>
                <div className="min-w-0">
                  <Typography variant="caption" color="textTertiary">
                    DATE
                  </Typography>
                  <Typography variant="bodySm" weight="semibold" color="textPrimary">
                    {dateStr}
                  </Typography>
                </div>
              </div>

              {locationName ? (
                <Typography variant="bodySm" color="textSecondary">
                  <AppIcon name="map-pin" size={14} /> {locationName}
                </Typography>
              ) : null}

              {notes && (
                <Typography variant="body" color="textSecondary">
                  {notes}
                </Typography>
              )}

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((t) => (
                    <Badge key={t} variant="info" size="sm">
                      #{t}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </GlassCard>

          <Card variant="outlined" padding="md" className="min-w-0 space-y-3 lg:col-span-5">
            <div>
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Split summary
              </Typography>
              <Typography variant="caption" color="textSecondary">
                {splitMethod} split · {previewSplits.length}{' '}
                {previewSplits.length === 1 ? 'person' : 'people'}
              </Typography>
            </div>
            {previewSplits.map((row) => (
              <div
                key={row.userId}
                className="flex min-w-0 items-center justify-between gap-3 border-b py-2 last:border-b-0"
                style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
              >
                <Typography variant="bodySm" weight="medium" color="textPrimary" truncate>
                  {row.displayName}
                </Typography>
                <Typography variant="bodySm" weight="bold" color="textPrimary" className="shrink-0 tabular-nums">
                  {formatCurrency(row.amountLocal, currency)}
                </Typography>
              </div>
            ))}
          </Card>
        </div>
      )}
        </motion.div>
      </AnimatePresence>

      {/* Footer Actions */}
      <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <Button
          variant="outline"
          className="w-full sm:w-auto"
          onClick={() => (currentStep === 0 ? router.back() : setCurrentStep((s) => s - 1))}
          leftIcon={<AppIcon name="chevron-left" size={16} />}
        >
          {currentStep === 0 ? 'Cancel' : 'Previous'}
        </Button>

        {currentStep < 2 ? (
          <Button
            variant="primary"
            className="w-full sm:w-auto"
            onClick={handleNext}
            rightIcon={<AppIcon name="chevron-right" size={16} />}
          >
            Continue
          </Button>
        ) : (
          <Button
            variant="primary"
            className="w-full sm:w-auto"
            onClick={handleSubmit}
            isLoading={isSubmitting}
            leftIcon={<AppIcon name="check" size={16} />}
          >
            {mode === 'edit' ? 'Save Changes' : 'Save Expense'}
          </Button>
        )}
      </div>

      {/* Trip Selector Modal */}
      <Modal
        isOpen={showTripModal}
        onClose={() => setShowTripModal(false)}
        title="Select Trip"
        description="Choose which trip ledger should receive this expense."
      >
        <div className="space-y-2">
          {availableTrips.map((item) => {
            const active = item._id === selectedTripId;
            return (
              <button
                key={item._id}
                type="button"
                onClick={() => {
                  onSelectTrip(item._id);
                  setShowTripModal(false);
                }}
                className="flex w-full items-center justify-between rounded-xl border p-3 text-left"
                style={{
                  borderColor: active
                    ? 'var(--token-semantic-colors-accent)'
                    : 'var(--token-semantic-colors-border-light)',
                  backgroundColor: active
                    ? 'var(--token-semantic-colors-accent-soft)'
                    : 'var(--token-semantic-colors-surface)',
                }}
              >
                <div>
                  <Typography variant="body" weight="semibold" color="textPrimary">
                    {item.title}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {item.members?.length || 0} members · {item.baseCurrency || 'INR'}
                  </Typography>
                </div>
                {active && <AppIcon name="check" size={18} color="var(--token-semantic-colors-accent)" />}
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}

export function ExpenseFormClient(props: ExpenseFormClientProps) {
  const router = useRouter();
  const { data: myTripsPages, isLoading: tripsLoading } = useMyTrips();
  const availableTrips = useMemo<ITrip[]>(
    () => myTripsPages?.pages.flatMap((page) => page?.trips || []) ?? [],
    [myTripsPages],
  );

  const [selectedTripIdState, setSelectedTripIdState] = useState<string>(
    props.initialTripId || '',
  );

  const resolvedTripId =
    selectedTripIdState || props.initialTripId || availableTrips[0]?._id || '';

  const {
    data: tripFromHook,
    isLoading: tripLoading,
    isError: tripError,
    refetch: refetchTrip,
  } = useTrip(resolvedTripId);

  const {
    data: expenseToEdit,
    isLoading: expenseLoading,
    isError: expenseError,
    refetch: refetchExpense,
  } = useExpense(props.mode === 'edit' ? props.expenseId || '' : '');

  const trip = useMemo<ITrip | null>(() => {
    if (tripFromHook) return tripFromHook;
    return availableTrips.find((t) => t._id === resolvedTripId) ?? null;
  }, [tripFromHook, availableTrips, resolvedTripId]);

  if (props.mode === 'edit' && !props.expenseId) {
    return (
      <Card variant="outlined" padding="lg">
        <EmptyState
          icon="alert-circle"
          title="Missing Expense ID"
          description="Select an expense from your trip or expenses tab before editing."
          actionLabel="Go to Expenses"
          onAction={() => router.push('/expenses')}
        />
      </Card>
    );
  }

  const isWaitingForTrip = !trip && (tripLoading || tripsLoading);
  const isWaitingForEdit = props.mode === 'edit' && expenseLoading && !expenseToEdit;

  if (isWaitingForTrip || isWaitingForEdit) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={180} />
        <Skeleton height={260} />
      </div>
    );
  }

  if (props.mode === 'edit' && (expenseError || !expenseToEdit)) {
    return (
      <RetryErrorState
        title="Unable to Load Expense"
        message="We couldn't fetch this expense for editing."
        onRetry={() => void refetchExpense()}
      />
    );
  }

  if (tripError && !trip && resolvedTripId) {
    return (
      <RetryErrorState
        title="Unable to Load Trip"
        message="We couldn't load the trip members and stops."
        onRetry={() => void refetchTrip()}
      />
    );
  }

  if (!trip && availableTrips.length === 0) {
    return (
      <Card variant="outlined" padding="lg">
        <EmptyState
          icon="briefcase"
          title="Create a Trip First"
          description="Expenses belong to a trip ledger. Start your first trip before adding an expense."
          actionLabel="Create Trip"
          onAction={() => router.push('/trips/create')}
        />
      </Card>
    );
  }

  const formKey = `${props.mode}_${resolvedTripId}_${expenseToEdit?._id ?? 'new'}`;

  return (
    <ExpenseFormInner
      key={formKey}
      mode={props.mode}
      trip={trip}
      availableTrips={availableTrips}
      selectedTripId={resolvedTripId}
      onSelectTrip={(nextId) => setSelectedTripIdState(nextId)}
      expenseToEdit={(expenseToEdit as EditableExpense | null) ?? undefined}
      presetTitle={props.presetTitle}
      presetAmount={props.presetAmount}
      presetCategory={props.presetCategory}
      presetNotes={props.presetNotes}
      presetStopId={props.presetStopId}
    />
  );
}
