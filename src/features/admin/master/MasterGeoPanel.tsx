'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { masterAdminApi } from '@/api/master';
import {
  useMasterBootstrap,
  useMasterCities,
  useMasterCountries,
  useMasterStates,
} from '@/hooks/useLocal';
import { showToast } from '@/stores/toast.store';
import type { MasterCategory, MasterCity, MasterCountry, MasterState } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { Typography } from '@/design-system/components/Typography';
import { extractErrorMessage, invalidateAllMasterCaches } from './masterEntities.config';

interface MasterGeoPanelProps {
  categories: MasterCategory[];
  onPermissionError: (msg: string) => void;
}

type GeoModalKind = 'country' | 'state' | 'city';

export function MasterGeoPanel({
  categories,
  onPermissionError,
}: MasterGeoPanelProps) {
  const queryClient = useQueryClient();
  const { regionCode } = useMasterBootstrap();
  const countriesQuery = useMasterCountries();
  const countries: MasterCountry[] = useMemo(
    () => countriesQuery.data || [],
    [countriesQuery.data],
  );

  const [selectedIso2, setSelectedIso2] = useState<string>('IN');
  const effectiveIso2 = useMemo(() => {
    if (countries.some((c) => c.iso2 === selectedIso2)) return selectedIso2;
    return countries[0]?.iso2 || selectedIso2 || 'IN';
  }, [countries, selectedIso2]);

  const statesQuery = useMasterStates(effectiveIso2);
  const states: MasterState[] = useMemo(
    () => statesQuery.data || [],
    [statesQuery.data],
  );

  const [selectedStateCode, setSelectedStateCode] = useState<string>('');
  const effectiveStateCode = useMemo(() => {
    if (states.some((s) => s.stateCode === selectedStateCode)) {
      return selectedStateCode;
    }
    return states[0]?.stateCode || '';
  }, [states, selectedStateCode]);

  const citiesQuery = useMasterCities(effectiveIso2, effectiveStateCode);
  const cities: MasterCity[] = citiesQuery.data || [];

  const [countrySearch, setCountrySearch] = useState('');
  const [stateSearch, setStateSearch] = useState('');
  const [citySearch, setCitySearch] = useState('');

  const [modalKind, setModalKind] = useState<GeoModalKind | null>(null);
  const [geoName, setGeoName] = useState('');
  const [geoCode, setGeoCode] = useState('');
  const [geoCurrency, setGeoCurrency] = useState('INR');
  const [geoPhoneCode, setGeoPhoneCode] = useState('+91');
  const [geoRegion, setGeoRegion] = useState(regionCode || 'IN');
  const [geoLat, setGeoLat] = useState('0');
  const [geoLng, setGeoLng] = useState('0');

  const categoryIdBySlug = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((cat) => {
      if (cat.slug && cat.id) {
        map[cat.slug] = cat.id;
      }
    });
    return map;
  }, [categories]);

  const createGeoMutation = useMutation({
    mutationFn: async (kind: GeoModalKind) => {
      const targetCategorySlug =
        kind === 'country'
          ? 'geo_countries'
          : kind === 'state'
            ? 'geo_states'
            : 'geo_cities';
      const masterCategoryId = categoryIdBySlug[targetCategorySlug];
      if (!masterCategoryId) {
        throw new Error(
          `Master category "${targetCategorySlug}" was not found. Create it in the Categories tab first.`,
        );
      }

      const trimmedName = geoName.trim();
      const trimmedCode = geoCode.trim().toUpperCase();
      if (!trimmedName || !trimmedCode) {
        throw new Error('Name and code are required.');
      }

      const rawSlug =
        kind === 'country'
          ? trimmedCode.toLowerCase()
          : kind === 'state'
            ? `${effectiveIso2.toLowerCase()}_${trimmedCode.toLowerCase()}`
            : `${effectiveIso2.toLowerCase()}_${effectiveStateCode.toLowerCase()}_${trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;

      const metadata: Record<string, unknown> =
        kind === 'country'
          ? {
              iso2: trimmedCode,
              currency: geoCurrency.trim().toUpperCase() || 'INR',
              phoneCode: geoPhoneCode.trim() || '+91',
              marketplaceRegion: geoRegion.trim().toUpperCase() || trimmedCode,
            }
          : kind === 'state'
            ? {
                countryIso2: effectiveIso2,
                stateCode: trimmedCode,
              }
            : {
                countryIso2: effectiveIso2,
                stateCode: effectiveStateCode,
                lat: Number.parseFloat(geoLat || '0') || 0,
                lng: Number.parseFloat(geoLng || '0') || 0,
              };

      return masterAdminApi.createItem({
        masterCategoryId,
        slug: rawSlug.slice(0, 60),
        name: trimmedName,
        metadata,
        isActive: true,
        sortOrder: 0,
      });
    },
    onSuccess: () => {
      invalidateAllMasterCaches(queryClient);
      void countriesQuery.refetch();
      void statesQuery.refetch();
      void citiesQuery.refetch();
      setModalKind(null);
      setGeoName('');
      setGeoCode('');
      showToast.success('Geography Updated', 'New geo entry created and synced.');
    },
    onError: (err: unknown) => {
      const parsed = extractErrorMessage(err, 'Could not create geography entry.');
      if (parsed.isForbidden) {
        onPermissionError(parsed.message);
      }
      showToast.error('Create Failed', parsed.message);
    },
  });

  const filteredCountries = countries.filter((c) => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.iso2.toLowerCase().includes(q) ||
      c.currency.toLowerCase().includes(q)
    );
  });

  const filteredStates = states.filter((s) => {
    const q = stateSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.stateCode.toLowerCase().includes(q)
    );
  });

  const filteredCities = cities.filter((c) => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return true;
    return c.name.toLowerCase().includes(q);
  });

  const openModal = (kind: GeoModalKind) => {
    setGeoName('');
    setGeoCode('');
    setGeoLat('0');
    setGeoLng('0');
    setModalKind(kind);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Countries Column */}
        <Card variant="outlined" padding="md" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <Typography variant="h3" weight="bold" color="textPrimary">
                Countries ({countries.length})
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Currency, dial code & region mapping
              </Typography>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => openModal('country')}
              leftIcon={<AppIcon name="plus" size={14} />}
            >
              Add
            </Button>
          </div>

          <Input
            placeholder="Search country, ISO2, currency..."
            value={countrySearch}
            onChangeText={setCountrySearch}
          />

          <div className="max-h-96 space-y-1.5 overflow-y-auto pr-1">
            {filteredCountries.length === 0 ? (
              <EmptyState
                compact
                contained={false}
                icon="globe"
                title="No Countries"
                description="No matching countries."
              />
            ) : (
              filteredCountries.map((country) => {
                const selected = country.iso2 === effectiveIso2;
                return (
                  <button
                    key={country.iso2}
                    type="button"
                    onClick={() => {
                      setSelectedIso2(country.iso2);
                      setSelectedStateCode('');
                    }}
                    className="flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors"
                    style={{
                      minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                      borderColor: selected
                        ? 'var(--token-semantic-colors-accent)'
                        : 'var(--token-semantic-colors-border-light)',
                      backgroundColor: selected
                        ? 'var(--token-semantic-colors-surface-muted)'
                        : 'var(--token-semantic-colors-surface)',
                    }}
                  >
                    <div className="min-w-0">
                      <Typography variant="body" weight="semibold" color="textPrimary">
                        {country.emoji ? `${country.emoji} ` : ''}
                        {country.name}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {country.iso2} · {country.phoneCode} · {country.currency}
                      </Typography>
                    </div>
                    <Badge variant={selected ? 'info' : 'neutral'} size="sm">
                      {country.marketplaceRegion || country.iso2}
                    </Badge>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* States Column */}
        <Card variant="outlined" padding="md" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <Typography variant="h3" weight="bold" color="textPrimary">
                States · {effectiveIso2} ({states.length})
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Provinces and federal territories
              </Typography>
            </div>
            <Button
              size="sm"
              variant="outline"
              disabled={!effectiveIso2}
              onClick={() => openModal('state')}
              leftIcon={<AppIcon name="plus" size={14} />}
            >
              Add
            </Button>
          </div>

          <Input
            placeholder="Search state or code..."
            value={stateSearch}
            onChangeText={setStateSearch}
          />

          <div className="max-h-96 space-y-1.5 overflow-y-auto pr-1">
            {filteredStates.length === 0 ? (
              <EmptyState
                compact
                contained={false}
                icon="map"
                title="No States"
                description={`No state list returned for ${effectiveIso2}.`}
              />
            ) : (
              filteredStates.map((st) => {
                const selected = st.stateCode === effectiveStateCode;
                return (
                  <button
                    key={`${st.countryIso2}-${st.stateCode}`}
                    type="button"
                    onClick={() => setSelectedStateCode(st.stateCode)}
                    className="flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors"
                    style={{
                      minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                      borderColor: selected
                        ? 'var(--token-semantic-colors-accent)'
                        : 'var(--token-semantic-colors-border-light)',
                      backgroundColor: selected
                        ? 'var(--token-semantic-colors-surface-muted)'
                        : 'var(--token-semantic-colors-surface)',
                    }}
                  >
                    <Typography variant="body" weight="semibold" color="textPrimary">
                      {st.name}
                    </Typography>
                    <Badge variant={selected ? 'info' : 'neutral'} size="sm">
                      {st.stateCode}
                    </Badge>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* Cities Column */}
        <Card variant="outlined" padding="md" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <Typography variant="h3" weight="bold" color="textPrimary">
                Cities · {effectiveStateCode || '—'} ({cities.length})
              </Typography>
              <Typography variant="caption" color="textSecondary">
                GPS coordinates & discovery hubs
              </Typography>
            </div>
            <Button
              size="sm"
              variant="outline"
              disabled={!effectiveIso2 || !effectiveStateCode}
              onClick={() => openModal('city')}
              leftIcon={<AppIcon name="plus" size={14} />}
            >
              Add
            </Button>
          </div>

          <Input
            placeholder="Search city..."
            value={citySearch}
            onChangeText={setCitySearch}
          />

          <div className="max-h-96 space-y-1.5 overflow-y-auto pr-1">
            {filteredCities.length === 0 ? (
              <EmptyState
                compact
                contained={false}
                icon="map-pin"
                title="No Cities"
                description={
                  effectiveStateCode
                    ? `No cities found in ${effectiveStateCode}.`
                    : 'Select a state to inspect cities.'
                }
              />
            ) : (
              filteredCities.map((city) => (
                <div
                  key={`${city.countryIso2}-${city.stateCode}-${city.name}`}
                  className="flex items-center justify-between rounded-xl border px-3 py-2"
                  style={{
                    minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                    borderColor: 'var(--token-semantic-colors-border-light)',
                  }}
                >
                  <div>
                    <Typography variant="body" weight="semibold" color="textPrimary">
                      {city.name}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" className="tabular-nums">
                      {Number(city.lat).toFixed(4)}, {Number(city.lng).toFixed(4)}
                    </Typography>
                  </div>
                  <Badge variant="neutral" size="sm">
                    {city.stateCode}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Add Geo Item Modal */}
      <Modal
        isOpen={Boolean(modalKind)}
        onClose={() => setModalKind(null)}
        title={
          modalKind === 'country'
            ? 'Add Master Country'
            : modalKind === 'state'
              ? `Add State in ${effectiveIso2}`
              : `Add City in ${effectiveIso2} · ${effectiveStateCode}`
        }
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalKind(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={createGeoMutation.isPending}
              onClick={() => modalKind && createGeoMutation.mutate(modalKind)}
            >
              Create Geo Entry
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Input
            label="Display Name *"
            placeholder={
              modalKind === 'country'
                ? 'Singapore'
                : modalKind === 'state'
                  ? 'Karnataka'
                  : 'Bengaluru'
            }
            value={geoName}
            onChangeText={setGeoName}
          />
          <Input
            label={
              modalKind === 'country'
                ? 'ISO2 Code *'
                : modalKind === 'state'
                  ? 'State Code *'
                  : 'City Key / Short Code *'
            }
            placeholder={
              modalKind === 'country'
                ? 'SG'
                : modalKind === 'state'
                  ? 'KA'
                  : 'BLR'
            }
            value={geoCode}
            onChangeText={(val) => setGeoCode(val.toUpperCase())}
          />

          {modalKind === 'country' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input
                label="Currency"
                value={geoCurrency}
                onChangeText={(v) => setGeoCurrency(v.toUpperCase())}
              />
              <Input
                label="Phone Code"
                value={geoPhoneCode}
                onChangeText={setGeoPhoneCode}
              />
              <Input
                label="Marketplace Region"
                value={geoRegion}
                onChangeText={(v) => setGeoRegion(v.toUpperCase())}
              />
            </div>
          )}

          {modalKind === 'city' && (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Latitude"
                type="number"
                value={geoLat}
                onChangeText={setGeoLat}
              />
              <Input
                label="Longitude"
                type="number"
                value={geoLng}
                onChangeText={setGeoLng}
              />
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
