'use client';

import React, { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { locationApi } from '@/api/location';
import { LeafletMap } from '@/components/map/LeafletMap';
import {
  COUNTRY_CURRENCY_MAP,
  POPULAR_COUNTRY_CODES,
  SUPPORTED_CURRENCIES,
} from '@/constants/countries';
import { useEntitlements } from '@/hooks/useEntitlements';
import { useLocationService, useSupportedCountries } from '@/hooks/useLocationService';
import { useAddStop, useTrip, useUpdateStop } from '@/hooks/useTrips';
import { showToast } from '@/stores/toast.store';
import type { IStop } from '@/types/trip.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Typography } from '@/design-system/components/Typography';

interface PlaceSearchResult {
  name?: string;
  displayName?: string;
  address?: string;
  countryCode?: string;
  currency?: string;
  lat?: number;
  lng?: number;
  latitude?: number;
  longitude?: number;
}

const STOP_EMOJIS = ['📍', '🏖️', '🏔️', '🏙️', '🍜', '🏯', '🌋', '🏕️', '🏝️', '🚆'];

export function StopFormClient({
  tripId,
  mode,
}: {
  tripId: string;
  mode: 'add' | 'edit';
}) {
  const searchParams = useSearchParams();
  const stopId = searchParams.get('stopId') || '';

  const { data: trip, isLoading } = useTrip(tripId);
  const existingStop: IStop | undefined = useMemo(
    () =>
      mode === 'edit' && stopId
        ? trip?.stops?.find((s) => (s._id || s.id) === stopId)
        : undefined,
    [mode, stopId, trip],
  );

  const formKey = existingStop
    ? `${existingStop._id}-${existingStop.name}-${existingStop.currency}`
    : `${tripId}-${mode}`;

  if (isLoading && !trip) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Skeleton height={48} />
        <Skeleton height={380} />
      </div>
    );
  }

  return (
    <StopFormInner
      key={formKey}
      tripId={tripId}
      mode={mode}
      stopId={stopId}
      baseCurrency={trip?.baseCurrency || 'INR'}
      existingStop={existingStop}
      stopsCount={trip?.stops?.length ?? 0}
    />
  );
}

function StopFormInner({
  tripId,
  mode,
  stopId,
  baseCurrency,
  existingStop,
  stopsCount,
}: {
  tripId: string;
  mode: 'add' | 'edit';
  stopId: string;
  baseCurrency: string;
  existingStop?: IStop;
  stopsCount: number;
}) {
  const router = useRouter();
  const addStop = useAddStop();
  const updateStop = useUpdateStop();
  const { getLimitStatus } = useEntitlements();
  const stopsLimit = getLimitStatus('stopsPerTrip');

  const [name, setName] = useState(existingStop?.name || '');
  const [city, setCity] = useState(existingStop?.city || existingStop?.name || '');
  const [emoji, setEmoji] = useState(existingStop?.emoji || '📍');
  const [country, setCountry] = useState(existingStop?.country || '');
  const [countryCode, setCountryCode] = useState(existingStop?.countryCode || '');
  const [currency, setCurrency] = useState(
    existingStop?.currency || baseCurrency,
  );
  const [exchangeRate, setExchangeRate] = useState(
    existingStop?.currentExchangeRate
      ? String(existingStop.currentExchangeRate)
      : '1',
  );
  const [budget, setBudget] = useState(
    existingStop?.budget ? String(existingStop.budget) : '',
  );
  const [startDate, setStartDate] = useState(
    existingStop?.startDate ? existingStop.startDate.split('T')[0] : '',
  );
  const [endDate, setEndDate] = useState(
    existingStop?.endDate ? existingStop.endDate.split('T')[0] : '',
  );
  const [notes, setNotes] = useState(existingStop?.notes || '');
  const [lat, setLat] = useState<number>(existingStop?.location?.lat ?? 15.2993);
  const [lng, setLng] = useState<number>(existingStop?.location?.lng ?? 74.124);
  const [hasPin, setHasPin] = useState<boolean>(
    Boolean(
      typeof existingStop?.location?.lat === 'number' &&
        typeof existingStop?.location?.lng === 'number',
    ),
  );
  const [address, setAddress] = useState(
    existingStop?.location?.formattedAddress || '',
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PlaceSearchResult[]>([]);
  const [nearbyStopsWarning, setNearbyStopsWarning] = useState<string | null>(null);
  const [suggestedPlaceNote, setSuggestedPlaceNote] = useState<string | null>(null);

  const { data: supportedCountries = [] } = useSupportedCountries();
  const { checkNearbyStops, suggestStop, getCurrencyInfo } = useLocationService();

  const inspectCoordinates = async (targetLat: number, targetLng: number) => {
    setNearbyStopsWarning(null);
    setSuggestedPlaceNote(null);
    const [nearby, suggestion] = await Promise.all([
      checkNearbyStops(tripId, targetLat, targetLng).catch(() => null),
      suggestStop(tripId, targetLat, targetLng).catch(() => null),
    ]);
    if (Array.isArray(nearby) && nearby.length > 0) {
      const existingNames = nearby
        .map((n) => String(n.name || n.displayName || '').trim())
        .filter(Boolean)
        .slice(0, 3);
      if (existingNames.length > 0) {
        setNearbyStopsWarning(
          `Existing trip stop nearby: ${existingNames.join(', ')}`,
        );
      }
    }
    if (suggestion && typeof suggestion === 'object') {
      const rec = suggestion as Record<string, unknown>;
      const suggestedCity = String(rec.city || rec.name || rec.suggestedName || '').trim();
      const suggestedCountry = String(rec.country || '').trim();
      const suggestedCode = String(rec.countryCode || '').trim().toUpperCase();
      if (suggestedCity || suggestedCountry) {
        setSuggestedPlaceNote(
          `Suggested destination: ${[suggestedCity, suggestedCountry].filter(Boolean).join(', ')}`,
        );
      }
      if (!name.trim() && suggestedCity) setName(suggestedCity);
      if (!city.trim() && suggestedCity) setCity(suggestedCity);
      if (!country.trim() && suggestedCountry) setCountry(suggestedCountry);
      if (suggestedCode) {
        setCountryCode(suggestedCode);
        const curInfo = await getCurrencyInfo(suggestedCode).catch(() => null);
        const resolvedCurrency = String(
          (curInfo as Record<string, unknown> | null)?.currency ||
            (curInfo as Record<string, unknown> | null)?.code ||
            '',
        ).trim();
        if (resolvedCurrency) setCurrency(resolvedCurrency);
      }
    }
  };

  const handleCountrySelect = async (nextCountryName: string) => {
    setCountry(nextCountryName);
    const matched = supportedCountries.find(
      (c) =>
        String(c.name || '').toLowerCase() === nextCountryName.trim().toLowerCase() ||
        String(c.code || '').toLowerCase() === nextCountryName.trim().toLowerCase(),
    );
    const matchedCode = String(matched?.code || matched?.iso2 || '').trim().toUpperCase();
    if (!matchedCode) return;
    setCountryCode(matchedCode);
    const info = await getCurrencyInfo(matchedCode).catch(() => null);
    const resolvedCur = String(
      (info as Record<string, unknown> | null)?.currency ||
        (info as Record<string, unknown> | null)?.code ||
        '',
    ).trim();
    if (resolvedCur) {
      setCurrency(resolvedCur);
    }
  };

  const handlePlaceSearch = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    try {
      const res = await locationApi.searchLocations(q);
      setSearchResults(
        Array.isArray(res.data) ? (res.data as PlaceSearchResult[]) : [],
      );
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast.warning('Stop Name Required', 'Enter a destination name.');
      return;
    }

    if (
      mode === 'add' &&
      stopsLimit.total !== null &&
      stopsCount >= stopsLimit.total
    ) {
      showToast.warning(
        'Stop Limit Reached',
        'Upgrade your plan to add more stops to this trip.',
      );
      router.push('/plans');
      return;
    }

    const numericBudget = budget.trim() ? Number(budget) : undefined;
    const numericRate = exchangeRate.trim() ? Number(exchangeRate) : 1;

    const payload: Record<string, unknown> = {
      name: name.trim(),
      city: city.trim() || name.trim(),
      emoji,
      country: country.trim() || undefined,
      countryCode: countryCode.trim().toUpperCase() || undefined,
      currency,
      currentExchangeRate:
        Number.isFinite(numericRate) && numericRate > 0 ? numericRate : 1,
      budget:
        numericBudget && Number.isFinite(numericBudget) && numericBudget > 0
          ? numericBudget
          : undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      notes: notes.trim() || undefined,
      ...(hasPin
        ? {
            location: {
              lat,
              lng,
              formattedAddress: address.trim() || name.trim(),
            },
          }
        : {}),
    };

    try {
      if (mode === 'edit' && stopId) {
        await updateStop.mutateAsync({ tripId, stopId, data: payload });
      } else {
        await addStop.mutateAsync({ tripId, data: payload });
      }
      router.replace(`/trips/${tripId}`);
    } catch (err) {
      showToast.fromError(
        err,
        mode === 'edit' ? 'Failed to Update Stop' : 'Failed to Add Stop',
      );
    }
  };

  const isBusy = addStop.isPending || updateStop.isPending;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          leftIcon={<AppIcon name="arrow-left" size={18} />}
        >
          Back
        </Button>
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            {mode === 'edit' ? 'Edit Destination Stop' : 'Add Destination Stop'}
          </Typography>
          <Typography variant="bodySm" color="textSecondary">
            Pin a city, hotel hub, or leg with local currency conversion.
          </Typography>
        </div>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
        <GlassCard padding="lg" className="space-y-5">
          <div className="space-y-2">
            <Typography variant="caption" weight="semibold" color="textSecondary">
              Stop Icon
            </Typography>
            <div className="flex flex-wrap gap-2">
              {STOP_EMOJIS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setEmoji(item)}
                  className="rounded-xl border px-3 py-1.5 text-lg cursor-pointer"
                  style={{
                    borderColor:
                      emoji === item
                        ? 'var(--token-semantic-colors-interaction-primary-default)'
                        : 'var(--token-semantic-colors-border-default)',
                    backgroundColor:
                      emoji === item
                        ? 'var(--token-semantic-colors-interaction-primary-soft)'
                        : 'var(--token-semantic-colors-surface-elevated)',
                  }}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Destination Name"
              placeholder="e.g., Panaji, North Goa"
              value={name}
              onChangeText={setName}
              required
            />
            <Input
              label="City"
              placeholder="e.g., Panaji"
              value={city}
              onChangeText={setCity}
            />
          </div>

          <div className="space-y-2">
            <Typography variant="caption" weight="semibold" color="textSecondary">
              Quick Country Preset
            </Typography>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_COUNTRY_CODES.slice(0, 10).map((code) => {
                const c = COUNTRY_CURRENCY_MAP[code];
                if (!c) return null;
                return (
                  <Button
                    key={code}
                    type="button"
                    variant={country === c.name ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => {
                      setCountry(c.name);
                      setCountryCode(code);
                      setCurrency(c.currency);
                    }}
                  >
                    {c.emoji} {c.name}
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <Input
                label="Country"
                placeholder="India"
                list="stop-supported-countries"
                value={country}
                onChangeText={(val) => {
                  void handleCountrySelect(val);
                }}
              />
              <datalist id="stop-supported-countries">
                {supportedCountries.map((c, idx) => {
                  const label = String(c.name || c.country || c.code || '');
                  return label ? <option key={`${label}-${idx}`} value={label} /> : null;
                })}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="stop-currency"
                className="text-sm font-semibold block"
                style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
              >
                Local Currency
              </label>
              <select
                id="stop-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-xl border px-3 py-2.5 text-sm"
                style={{
                  backgroundColor: 'var(--token-component-colors-input-background)',
                  borderColor: 'var(--token-component-colors-input-border)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                {SUPPORTED_CURRENCIES.map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.code} ({cur.symbol.trim()})
                  </option>
                ))}
              </select>
            </div>

            <Input
              label={`1 ${currency} -> ${baseCurrency}`}
              type="number"
              step="0.0001"
              value={exchangeRate}
              onChangeText={setExchangeRate}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label={`Budget (${currency})`}
              type="number"
              min="0"
              placeholder="Optional"
              value={budget}
              onChangeText={setBudget}
            />
            <Input
              label="Arrival Date"
              type="date"
              value={startDate}
              onChangeText={setStartDate}
            />
            <Input
              label="Departure Date"
              type="date"
              value={endDate}
              onChangeText={setEndDate}
            />
          </div>

          <Input
            label="Notes (optional)"
            placeholder="Check-in info, neighbourhood notes, transit reminders..."
            value={notes}
            onChangeText={setNotes}
          />
        </GlassCard>

        <GlassCard padding="lg" className="space-y-4">
          <Typography variant="subtitle" weight="bold" color="textPrimary">
            Map Pin &amp; Address
          </Typography>
          <div className="flex gap-2">
            <Input
              placeholder="Search place or click directly on the map..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              leftIcon={<AppIcon name="search" size={16} />}
            />
            <Button
              type="button"
              variant="secondary"
              loading={searching}
              onClick={() => void handlePlaceSearch()}
            >
              Locate
            </Button>
          </div>

          {searchResults.length > 0 ? (
            <Card variant="outlined" padding="sm" className="divide-y">
              {searchResults.slice(0, 5).map((item, idx) => {
                const pLat = item.latitude ?? item.lat ?? 0;
                const pLng = item.longitude ?? item.lng ?? 0;
                const label = item.name || item.displayName || 'Location';
                return (
                  <button
                    key={`${label}-${idx}`}
                    type="button"
                    onClick={() => {
                      setLat(pLat);
                      setLng(pLng);
                      setHasPin(true);
                      if (!name.trim()) setName(label);
                      setAddress(item.address || label);
                      if (item.currency) setCurrency(item.currency);
                      if (item.countryCode) {
                        setCountryCode(item.countryCode);
                        void getCurrencyInfo(item.countryCode).then((curInfo) => {
                          const resolvedCur = String(
                            (curInfo as Record<string, unknown> | null)?.currency ||
                              (curInfo as Record<string, unknown> | null)?.code ||
                              '',
                          ).trim();
                          if (resolvedCur) setCurrency(resolvedCur);
                        }).catch(() => {});
                      }
                      void inspectCoordinates(pLat, pLng);
                      setSearchResults([]);
                    }}
                    className="w-full text-left py-2 px-2 cursor-pointer"
                  >
                    <Typography variant="bodySm" weight="semibold" color="textPrimary">
                      {label}
                    </Typography>
                    {item.address ? (
                      <Typography variant="caption" color="textSecondary">
                        {item.address}
                      </Typography>
                    ) : null}
                  </button>
                );
              })}
            </Card>
          ) : null}

          <LeafletMap
            height={260}
            initialRegion={{ latitude: lat, longitude: lng }}
            markers={
              hasPin
                ? [
                    {
                      id: 'stop-pin',
                      latitude: lat,
                      longitude: lng,
                      name: name || 'Selected Stop',
                      emoji,
                      type: 'stop',
                    },
                  ]
                : []
            }
            onMapPress={(coord) => {
              setLat(coord.latitude);
              setLng(coord.longitude);
              setHasPin(true);
              void inspectCoordinates(coord.latitude, coord.longitude);
            }}
          />

          {nearbyStopsWarning ? (
            <div
              className="rounded-xl border px-3 py-2 text-xs font-medium"
              style={{
                backgroundColor: 'var(--token-semantic-colors-feedback-warning-background)',
                borderColor: 'var(--token-semantic-colors-feedback-warning-border)',
                color: 'var(--token-semantic-colors-feedback-warning-text)',
              }}
            >
              {nearbyStopsWarning}
            </div>
          ) : null}

          {suggestedPlaceNote ? (
            <div
              className="rounded-xl border px-3 py-2 text-xs font-medium"
              style={{
                backgroundColor: 'var(--token-semantic-colors-feedback-info-background)',
                borderColor: 'var(--token-semantic-colors-feedback-info-border)',
                color: 'var(--token-semantic-colors-feedback-info-text)',
              }}
            >
              {suggestedPlaceNote}
            </div>
          ) : null}

          <Input
            label="Formatted Address"
            placeholder="Pinned map address"
            value={address}
            onChangeText={setAddress}
          />
        </GlassCard>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="lg" loading={isBusy}>
            {mode === 'edit' ? 'Save Stop Changes' : 'Add Stop to Trip'}
          </Button>
        </div>
      </form>
    </div>
  );
}
