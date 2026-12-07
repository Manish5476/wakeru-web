'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useDestinationBusinesses,
  useMasterBootstrap,
  useMasterDestinations,
  useNearbyBusinesses,
} from '@/hooks/useLocal';
import { useTranslation } from '@/lib/i18n';
import { formatCurrency } from '@/lib/formatters';
import { getRegionMeta, useRegionStore, type MarketplaceRegionCode } from '@/stores/region.store';
import { useWishlistStore } from '@/stores/wishlist.store';
import type { Business } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type CategoryFilter = string;
type SortOption = 'recommended' | 'distance' | 'rating' | 'price_asc' | 'price_desc';

function computeHaversineKm(
  lat1?: number,
  lng1?: number,
  lat2?: number,
  lng2?: number,
): number | undefined {
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number'
  ) {
    return undefined;
  }
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const FALLBACK_CATEGORY_TABS: Array<{ key: CategoryFilter; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'STAY', label: 'Stays' },
  { key: 'DINING', label: 'Dining' },
  { key: 'ACTIVITY', label: 'Experiences' },
  { key: 'RENTAL', label: 'Rentals' },
  { key: 'TRANSPORT', label: 'Transport' },
];

const REGION_DEFAULT_COORDS: Record<MarketplaceRegionCode, { lat: number; lng: number }> = {
  IN: { lat: 15.2993, lng: 74.124 },
  US: { lat: 40.7128, lng: -74.006 },
  EU: { lat: 48.8566, lng: 2.3522 },
  SEA: { lat: 1.3521, lng: 103.8198 },
};

interface MasterDestItem {
  city?: string;
  name?: string;
  country?: string;
  regionCode?: string;
  translations?: Record<string, string>;
}

export default function DiscoverClientPage() {
  const router = useRouter();
  const { tMaster } = useTranslation();
  const regionCode = useRegionStore((s) => s.regionCode);
  const regionMeta = getRegionMeta(regionCode);
  const [coordsOverride, setCoordsOverride] = useState<{ lat: number; lng: number } | null>(null);
  const coords = coordsOverride ?? REGION_DEFAULT_COORDS[regionCode];
  const setCoords = setCoordsOverride;
  const [selectedCity, setSelectedCity] = useState<string>('ALL');
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [checkInDate, setCheckInDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [guestsCount, setGuestsCount] = useState('2');
  const [groupSplitSize, setGroupSplitSize] = useState(1);

  const favoriteIds = useWishlistStore((s) => s.favoriteIds);
  const toggleFavorite = useWishlistStore((s) => s.toggleFavorite);

  const { data: destinationsRaw } = useMasterDestinations();
  const { activeBusinessCategories } = useMasterBootstrap(regionCode);

  const categoryTabs = useMemo<Array<{ key: CategoryFilter; label: string }>>(() => {
    if (activeBusinessCategories && activeBusinessCategories.length > 0) {
      return [
        { key: 'ALL', label: 'All' },
        ...activeBusinessCategories.map((cat) => ({
          key: cat.slug.toUpperCase(),
          label: tMaster(cat, cat.name),
        })),
      ];
    }
    return FALLBACK_CATEGORY_TABS;
  }, [activeBusinessCategories, tMaster]);

  const destinationRecords = useMemo<MasterDestItem[]>(() => {
    const raw = destinationsRaw as { destinations?: MasterDestItem[] } | MasterDestItem[] | undefined;
    const list = Array.isArray(raw) ? raw : raw?.destinations || [];
    const regional = list.filter(
      (item) => !item.regionCode || item.regionCode.toUpperCase() === regionCode,
    );
    return regional.length > 0 ? regional : list;
  }, [destinationsRaw, regionCode]);

  const selectedDestCountry = useMemo(() => {
    if (selectedCity === 'ALL') return regionMeta.label;
    const matched = destinationRecords.find(
      (d) => (d.city || d.name || '').toLowerCase() === selectedCity.toLowerCase(),
    );
    return matched?.country || regionMeta.label;
  }, [destinationRecords, regionMeta.label, selectedCity]);

  const {
    data: nearbyBusinesses = [],
    isLoading: loadingNearby,
    isError: nearbyError,
    refetch: refetchNearby,
  } = useNearbyBusinesses(
    coords.lat,
    coords.lng,
    undefined,
    category === 'ALL' ? undefined : category,
  );
  const {
    data: cityBusinesses = [],
    isLoading: loadingCity,
  } = useDestinationBusinesses(
    selectedCity === 'ALL' ? undefined : selectedCity,
    selectedDestCountry,
    category === 'ALL' ? undefined : category,
  );

  const destinations = useMemo<string[]>(() => {
    const names = destinationRecords
      .map((d) => tMaster(d, d.city || d.name || ''))
      .filter((v): v is string => Boolean(v));
    return Array.from(new Set(['ALL', ...names]));
  }, [destinationRecords, tMaster]);

  const activeSource = selectedCity === 'ALL' ? nearbyBusinesses : cityBusinesses;
  const isLoading =
    (selectedCity === 'ALL' ? loadingNearby : loadingCity) && activeSource.length === 0;

  const filteredBusinesses = useMemo<Business[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeSource.filter((b) => {
      if (verifiedOnly && b.verificationStatus !== 'VERIFIED') return false;
      if (!q) return true;
      return (
        (b.businessName || '').toLowerCase().includes(q) ||
        (b.city || '').toLowerCase().includes(q) ||
        (b.description || '').toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortBy === 'distance') {
      sorted.sort((a, b) => {
        const da =
          a.distanceKm ??
          computeHaversineKm(coords.lat, coords.lng, a.latitude, a.longitude) ??
          Number.MAX_SAFE_INTEGER;
        const db =
          b.distanceKm ??
          computeHaversineKm(coords.lat, coords.lng, b.latitude, b.longitude) ??
          Number.MAX_SAFE_INTEGER;
        return da - db;
      });
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    } else if (sortBy === 'price_asc') {
      sorted.sort(
        (a, b) =>
          (a.services?.[0]?.basePriceMinor ?? Number.MAX_SAFE_INTEGER) -
          (b.services?.[0]?.basePriceMinor ?? Number.MAX_SAFE_INTEGER),
      );
    } else if (sortBy === 'price_desc') {
      sorted.sort(
        (a, b) => (b.services?.[0]?.basePriceMinor ?? 0) - (a.services?.[0]?.basePriceMinor ?? 0),
      );
    }
    return sorted;
  }, [activeSource, verifiedOnly, searchQuery, sortBy, coords.lat, coords.lng]);

  const buildBusinessUrl = (bizId: string) => {
    const qp = new URLSearchParams();
    if (checkInDate) qp.set('checkIn', checkInDate);
    if (checkOutDate) qp.set('checkOut', checkOutDate);
    if (guestsCount && guestsCount !== '2') qp.set('guests', guestsCount);
    const qs = qp.toString();
    return qs ? `/discover/business/${bizId}?${qs}` : `/discover/business/${bizId}`;
  };

  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSelectedCity('ALL');
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        // Keep current fallback coords silently if permission denied
      },
      { timeout: 6000 },
    );
  };

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length >= 4
          ? [...prev.slice(1), id]
          : [...prev, id],
    );
  };

  return (
    <div className="w-full min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Explore Local Venues & Stays
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Discover curated hosts, compare options side-by-side, and link bookings directly to trips.
          </Typography>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleUseMyLocation}
            leftIcon={<AppIcon name="navigation" size={16} />}
          >
            Near Me
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/community')}
            leftIcon={<AppIcon name="compass" size={16} />}
          >
            Blueprints
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/bookings')}
            leftIcon={<AppIcon name="calendar" size={16} />}
          >
            Bookings
          </Button>
        </div>
      </div>

      {/* Filter Card */}
      <GlassCard variant="prominent" padding="md">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-6">
              <Input
                placeholder="Search stays, restaurants, tours, or cities..."
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full rounded-xl border px-3 py-2.5 text-sm"
                style={{
                  borderColor: 'var(--token-semantic-colors-border)',
                  backgroundColor: 'var(--token-semantic-colors-surface)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                {destinations.map((city) => (
                  <option key={city} value={city}>
                    {city === 'ALL' ? 'Nearby Venues' : city}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full rounded-xl border px-3 py-2.5 text-sm"
                style={{
                  borderColor: 'var(--token-semantic-colors-border)',
                  backgroundColor: 'var(--token-semantic-colors-surface)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                <option value="recommended">Recommended</option>
                <option value="distance">Nearest Distance</option>
                <option value="rating">Highest Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Bento Search Dates, Guests & Group Split Planning Bar */}
          <div
            className="grid grid-cols-1 gap-3 rounded-xl border p-3 sm:grid-cols-2 xl:grid-cols-4"
            style={{
              borderColor: 'var(--token-semantic-colors-border-light)',
              backgroundColor: 'var(--token-semantic-colors-surface)',
            }}
          >
            <Input
              label="Check-in"
              type="date"
              value={checkInDate}
              onChangeText={setCheckInDate}
            />
            <Input
              label="Check-out"
              type="date"
              value={checkOutDate}
              onChangeText={setCheckOutDate}
            />
            <Input
              label="Travelers"
              type="number"
              min="1"
              value={guestsCount}
              onChangeText={setGuestsCount}
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-secondary">
                Plan for Trip (Split)
              </label>
              <select
                value={String(groupSplitSize)}
                onChange={(e) =>
                  setGroupSplitSize(Math.max(1, Number.parseInt(e.target.value, 10) || 1))
                }
                className="w-full rounded-xl border px-3 py-2.5 text-sm"
                style={{
                  borderColor: 'var(--token-semantic-colors-border)',
                  backgroundColor: 'var(--token-semantic-colors-surface)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                <option value="1">Total Rate (1x)</option>
                <option value="2">Split by 2</option>
                <option value="4">Split by 4</option>
                <option value="6">Split by 6</option>
                <option value="8">Split by 8</option>
              </select>
            </div>
          </div>

          <div className="grid min-w-0 grid-cols-1 items-center gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <ScrollableTabs<CategoryFilter>
                tabs={categoryTabs}
                activeKey={category}
                onChange={setCategory}
                size="sm"
                compact
                ariaLabel="Venue categories"
              />
            </div>
            <Button
              size="sm"
              variant={verifiedOnly ? 'primary' : 'outline'}
              onClick={() => setVerifiedOnly((v) => !v)}
              leftIcon={<AppIcon name="shield" size={14} />}
              className="justify-self-start"
            >
              Verified Only
            </Button>
          </div>
        </div>
      </GlassCard>

      {compareIds.length > 0 && (
        <Card variant="outlined" padding="sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Typography variant="body" weight="semibold" color="textPrimary">
              {compareIds.length} venue{compareIds.length === 1 ? '' : 's'} selected to compare
            </Typography>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setCompareIds([])}>
                Clear
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  router.push(`/compare?ids=${encodeURIComponent(compareIds.join(','))}`)
                }
              >
                Compare Now
              </Button>
            </div>
          </div>
        </Card>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton height={240} />
          <Skeleton height={240} />
          <Skeleton height={240} />
        </div>
      ) : nearbyError && activeSource.length === 0 ? (
        <RetryErrorState
          title="Unable to Load Venues"
          message="Could not connect to the marketplace discovery feed."
          onRetry={() => void refetchNearby()}
        />
      ) : filteredBusinesses.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="compass"
            title="No Matching Venues"
            description="Try adjusting your category filter, city selection, or search query."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBusinesses.map((biz) => {
            const isSaved = favoriteIds.includes(biz.id);
            const isCompared = compareIds.includes(biz.id);
            const startingMinor = biz.services?.[0]?.basePriceMinor ?? biz.services?.[0]?.priceMinor;
            const startingCurrency = biz.services?.[0]?.currency || regionMeta.currency || 'INR';
            const computedDistance =
              biz.distanceKm ??
              computeHaversineKm(coords.lat, coords.lng, biz.latitude, biz.longitude);

            return (
              <Card key={biz.id} variant="outlined" padding="md" className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="default" size="sm">
                        {String(biz.category || 'VENUE').toUpperCase()}
                      </Badge>
                      {biz.verificationStatus === 'VERIFIED' && (
                        <Badge variant="success" size="sm">
                          Verified
                        </Badge>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(biz.id)}
                      aria-label={isSaved ? 'Remove from saved' : 'Save venue'}
                      className="p-1"
                      style={{
                        color: isSaved
                          ? 'var(--token-semantic-colors-negative)'
                          : 'var(--token-semantic-colors-text-tertiary)',
                      }}
                    >
                      <AppIcon name="heart" size={18} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => router.push(buildBusinessUrl(biz.id))}
                    className="block w-full text-left"
                  >
                    <Typography variant="h3" weight="bold" color="textPrimary">
                      {biz.businessName}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {biz.city}, {biz.country}
                      {typeof computedDistance === 'number'
                        ? ` · ${computedDistance.toFixed(1)} km`
                        : ''}
                      {typeof biz.rating === 'number' && biz.rating > 0
                        ? ` · ★ ${biz.rating.toFixed(1)}`
                        : ''}
                    </Typography>
                    {biz.description && (
                      <Typography variant="body" color="textSecondary" className="mt-2 line-clamp-2">
                        {biz.description}
                      </Typography>
                    )}
                  </button>
                </div>

                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
                  style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                >
                  <div className="tabular-nums">
                    {typeof startingMinor === 'number' && startingMinor > 0 ? (
                      <>
                        <Typography variant="body" weight="bold" color="textPrimary">
                          From {formatCurrency(startingMinor / 100, startingCurrency)}
                        </Typography>
                        {groupSplitSize > 1 && (
                          <Typography variant="caption" color="textSecondary">
                            ~{formatCurrency(startingMinor / 100 / groupSplitSize, startingCurrency)} / person
                          </Typography>
                        )}
                      </>
                    ) : (
                      <Typography variant="caption" color="textSecondary">
                        Request quote
                      </Typography>
                    )}
                  </div>

                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant={isCompared ? 'primary' : 'outline'}
                      onClick={() => handleToggleCompare(biz.id)}
                    >
                      {isCompared ? 'Compared' : 'Compare'}
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => router.push(buildBusinessUrl(biz.id))}
                    >
                      View
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
