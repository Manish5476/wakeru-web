'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useCreateVendorBusiness,
  useMasterBootstrap,
  useMasterCities,
  useMasterCountries,
  useMasterStates,
} from '@/hooks/useLocal';
import { useTranslation } from '@/lib/i18n';
import { getDefaultCountryIsoForRegion } from '@/lib/phone';
import { useRegionStore } from '@/stores/region.store';
import { showToast } from '@/stores/toast.store';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { PageHeader } from '@/design-system/components/CompactShellPrimitives';
import { Input } from '@/design-system/components/Input';
import { PhoneInput } from '@/design-system/components/PhoneInput';
import { Typography } from '@/design-system/components/Typography';

const FALLBACK_CATEGORIES = [
  { key: 'hotel', label: 'Hotel / Boutique Stay' },
  { key: 'resort', label: 'Resort' },
  { key: 'homestay', label: 'Homestay / Villa' },
  { key: 'hostel', label: 'Hostel' },
  { key: 'restaurant', label: 'Restaurant' },
  { key: 'cafe', label: 'Cafe / Bakery' },
  { key: 'cab', label: 'Cab / Transfers' },
  { key: 'bike_rental', label: 'Bike / Scooter Rental' },
  { key: 'car_rental', label: 'Car Rental' },
  { key: 'tour_operator', label: 'Guided Tour / Experience' },
  { key: 'activity_provider', label: 'Activity Provider' },
];

function extractCoordsFromGoogleMapsUrl(url: string): { lat?: number; lng?: number } {
  const patterns = [
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/,
    /[?&]ll=(-?\d+\.\d+),(-?\d+\.\d+)/,
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
  ];
  for (const re of patterns) {
    const m = url.match(re);
    if (m) {
      const lat = Number.parseFloat(m[1]);
      const lng = Number.parseFloat(m[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
    }
  }
  return {};
}

const selectStyle: React.CSSProperties = {
  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
  borderColor: 'var(--token-semantic-colors-border)',
  backgroundColor: 'var(--token-semantic-colors-surface)',
  color: 'var(--token-semantic-colors-text-primary)',
};

export default function VendorBusinessCreatePage() {
  const router = useRouter();
  const { tMaster } = useTranslation();
  const regionCode = useRegionStore((s) => s.regionCode);
  const { activeBusinessCategories } = useMasterBootstrap(regionCode);
  const createBusiness = useCreateVendorBusiness();

  const categoryOptions = useMemo(() => {
    if (activeBusinessCategories && activeBusinessCategories.length > 0) {
      return activeBusinessCategories.map((item) => ({
        key: item.slug,
        label: tMaster(item, item.name),
      }));
    }
    return FALLBACK_CATEGORIES;
  }, [activeBusinessCategories, tMaster]);

  const countriesQuery = useMasterCountries();
  const countries = useMemo(() => countriesQuery.data || [], [countriesQuery.data]);
  const defaultIso = getDefaultCountryIsoForRegion(regionCode);
  const [selectedCountryIso2, setSelectedCountryIso2] = useState(defaultIso);

  const statesQuery = useMasterStates(selectedCountryIso2);
  const states = useMemo(() => statesQuery.data || [], [statesQuery.data]);
  const [selectedStateCode, setSelectedStateCode] = useState('');

  const citiesQuery = useMasterCities(selectedCountryIso2, selectedStateCode);
  const cities = useMemo(() => citiesQuery.data || [], [citiesQuery.data]);

  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [customCountryName, setCustomCountryName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');

  const effectiveCategory =
    category && categoryOptions.some((c) => c.key === category)
      ? category
      : categoryOptions[0]?.key || 'hotel';

  const resolvedCountryObj = useMemo(
    () => countries.find((c) => c.iso2 === selectedCountryIso2),
    [countries, selectedCountryIso2],
  );
  const effectiveCountryName =
    customCountryName.trim() || resolvedCountryObj?.name || 'India';

  const matchedMasterCity = useMemo(
    () => cities.find((c) => c.name.toLowerCase() === city.trim().toLowerCase()),
    [cities, city],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !address.trim() || !city.trim()) {
      showToast.warning(
        'Missing Required Fields',
        'Business name, street address, and city are required.',
      );
      return;
    }

    const extracted = googleMapsUrl.trim()
      ? extractCoordsFromGoogleMapsUrl(googleMapsUrl)
      : {};
    const lat = extracted.lat ?? matchedMasterCity?.lat;
    const lng = extracted.lng ?? matchedMasterCity?.lng;

    createBusiness.mutate(
      {
        businessName: businessName.trim(),
        category: effectiveCategory,
        description: description.trim() || undefined,
        address: address.trim(),
        city: city.trim(),
        state: stateName.trim() || undefined,
        country: effectiveCountryName,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        googleMapsUrl: googleMapsUrl.trim() || undefined,
        latitude: lat,
        longitude: lng,
      },
      {
        onSuccess: (res) => {
          const newId =
            (res as { data?: { id?: string }; id?: string } | undefined)?.data?.id ||
            (res as { id?: string } | undefined)?.id;
          showToast.success('Created', 'Business listing registered cleanly.');
          if (newId) {
            router.push(`/vendor/businesses/${newId}`);
          } else {
            router.push('/vendor');
          }
        },
        onError: (err: unknown) => {
          showToast.error(
            'Create Failed',
            err instanceof Error ? err.message : 'Unable to create business listing.',
          );
        },
      },
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto grid max-w-6xl gap-4 pb-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
    >
      <PageHeader
        eyebrow="New Listing"
        title="Register Business"
        subtitle="Create a venue listing to publish services, offers, and receive bookings."
        backLabel="Vendor Hub"
        onBack={() => router.back()}
        className="lg:col-span-2"
      />

      <Card variant="soft" padding="md" className="space-y-3">
        <Typography variant="h3" weight="bold" color="textPrimary">
          1. Identity &amp; Category
        </Typography>

        <Input
          label="Business / Property Name *"
          placeholder="e.g. Palms Heritage Villa"
          value={businessName}
          onChangeText={setBusinessName}
        />

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-text-secondary">
            Category
          </label>
          <select
            value={effectiveCategory}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-sm"
            style={selectStyle}
          >
            {categoryOptions.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-text-secondary">
            Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Highlight atmosphere, amenities, group capacity..."
            className="w-full rounded-xl border p-3 text-sm"
            style={{
              borderColor: 'var(--token-semantic-colors-border)',
              backgroundColor: 'var(--token-semantic-colors-surface)',
              color: 'var(--token-semantic-colors-text-primary)',
            }}
          />
        </div>
      </Card>

      <Card variant="soft" padding="md" className="space-y-3">
        <Typography variant="h3" weight="bold" color="textPrimary">
          2. Location &amp; Contact
        </Typography>

        <Input
          label="Street Address *"
          placeholder="House / Street / Landmark"
          value={address}
          onChangeText={setAddress}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-text-secondary">
              Country *
            </label>
            {countries.length > 0 ? (
              <select
                value={selectedCountryIso2}
                onChange={(e) => {
                  const nextIso = e.target.value;
                  setSelectedCountryIso2(nextIso);
                  setSelectedStateCode('');
                  setStateName('');
                  setCity('');
                  const matched = countries.find((c) => c.iso2 === nextIso);
                  if (matched) setCustomCountryName(matched.name);
                }}
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={selectStyle}
              >
                {countries.map((c) => (
                  <option key={c.iso2} value={c.iso2}>
                    {c.emoji ? `${c.emoji} ` : ''}
                    {c.name}
                  </option>
                ))}
              </select>
            ) : (
              <Input value={effectiveCountryName} onChangeText={setCustomCountryName} />
            )}
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-text-secondary">
              State / Region
            </label>
            {states.length > 0 ? (
              <select
                value={selectedStateCode}
                onChange={(e) => {
                  const code = e.target.value;
                  setSelectedStateCode(code);
                  const matched = states.find((s) => s.stateCode === code);
                  setStateName(matched?.name || code);
                  setCity('');
                }}
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={selectStyle}
              >
                <option value="">Select state...</option>
                {states.map((st) => (
                  <option key={st.stateCode} value={st.stateCode}>
                    {st.name}
                  </option>
                ))}
              </select>
            ) : (
              <Input placeholder="State / Province" value={stateName} onChangeText={setStateName} />
            )}
          </div>

          <div className="space-y-1">
            {cities.length > 0 ? (
              <>
                <label className="block text-xs font-semibold text-text-secondary">
                  City *
                </label>
                <select
                  value={cities.some((c) => c.name === city) ? city : '__custom__'}
                  onChange={(e) => {
                    const v = e.target.value;
                    setCity(v === '__custom__' ? '' : v);
                  }}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={selectStyle}
                >
                  <option value="">Select city...</option>
                  {cities.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                  <option value="__custom__">Other city...</option>
                </select>
                {!cities.some((c) => c.name === city) ? (
                  <Input placeholder="Enter city name" value={city} onChangeText={setCity} />
                ) : null}
              </>
            ) : (
              <Input label="City *" placeholder="City" value={city} onChangeText={setCity} />
            )}
          </div>
        </div>

        <Input
          label="Map / Location Link (Optional — OpenStreetMap or Google Maps URL)"
          placeholder="https://www.openstreetmap.org/?mlat=15.2993&mlon=74.1240"
          value={googleMapsUrl}
          onChangeText={setGoogleMapsUrl}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <PhoneInput
            label="Phone (Optional)"
            value={phone}
            onChange={setPhone}
            defaultIso2={selectedCountryIso2}
          />
          <Input label="Contact Email (Optional)" type="email" value={email} onChangeText={setEmail} />
        </div>
      </Card>

      <div className="flex flex-wrap justify-end gap-2 lg:col-span-2">
        <Button type="button" variant="outline" size="sm" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" size="sm" isLoading={createBusiness.isPending}>
          Create Business
        </Button>
      </div>
    </form>
  );
}
