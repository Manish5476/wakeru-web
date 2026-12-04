'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useDestinationBusinesses,
  useMasterDestinations,
  useNearbyBusinesses,
} from '@/hooks/useLocal';
import { formatCurrency } from '@/lib/formatters';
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

type CategoryFilter = 'ALL' | 'STAY' | 'DINING' | 'ACTIVITY' | 'RENTAL' | 'TRANSPORT';
type SortOption = 'recommended' | 'rating' | 'price_asc' | 'price_desc';

const CATEGORY_TABS: Array<{ key: CategoryFilter; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'STAY', label: 'Stays' },
  { key: 'DINING', label: 'Dining' },
  { key: 'ACTIVITY', label: 'Experiences' },
  { key: 'RENTAL', label: 'Rentals' },
  { key: 'TRANSPORT', label: 'Transport' },
];

const FALLBACK_COORDS = { lat: 15.2993, lng: 74.124 };

interface MasterDestItem {
  city?: string;
  name?: string;
  country?: string;
}

export default function DiscoverClientPage() {
  const router = useRouter();
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(FALLBACK_COORDS);
  const [selectedCity, setSelectedCity] = useState<string>('ALL');
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const favoriteIds = useWishlistStore((s) => s.favoriteIds);
  const toggleFavorite = useWishlistStore((s) => s.toggleFavorite);

  const { data: destinationsRaw } = useMasterDestinations();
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
    'India',
    category === 'ALL' ? undefined : category,
  );

  const destinations = useMemo<string[]>(() => {
    const raw = (destinationsRaw as { destinations?: MasterDestItem[] } | MasterDestItem[] | undefined);
    const list = Array.isArray(raw) ? raw : raw?.destinations || [];
    const names = list
      .map((d) => d.city || d.name || '')
      .filter((v): v is string => Boolean(v));
    const unique = Array.from(new Set(['ALL', ...names, 'Goa', 'Manali', 'Jaipur']));
    return unique;
  }, [destinationsRaw]);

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
    if (sortBy === 'rating') {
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
  }, [activeSource, verifiedOnly, searchQuery, sortBy]);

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
    <div className="mx-auto max-w-6xl space-y-6">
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <Input
                placeholder="Search stays, restaurants, tours, or cities..."
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </div>

            <div className="sm:col-span-3">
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

            <div className="sm:col-span-3">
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
                <option value="rating">Highest Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <ScrollableTabs<CategoryFilter>
              tabs={CATEGORY_TABS}
              activeKey={category}
              onChange={setCategory}
            />

            <Button
              size="sm"
              variant={verifiedOnly ? 'primary' : 'outline'}
              onClick={() => setVerifiedOnly((v) => !v)}
              leftIcon={<AppIcon name="shield" size={14} />}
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
            const startingCurrency = biz.services?.[0]?.currency || 'INR';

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
                    onClick={() => router.push(`/discover/business/${biz.id}`)}
                    className="block w-full text-left"
                  >
                    <Typography variant="h3" weight="bold" color="textPrimary">
                      {biz.businessName}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {biz.city}, {biz.country}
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
                      <Typography variant="body" weight="bold" color="textPrimary">
                        From {formatCurrency(startingMinor / 100, startingCurrency)}
                      </Typography>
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
                      onClick={() => router.push(`/discover/business/${biz.id}`)}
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
