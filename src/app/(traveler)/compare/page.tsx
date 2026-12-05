'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  useCompareBusinesses,
  useDestinationBusinesses,
  useMasterDestinations,
} from '@/hooks/useLocal';
import { formatCurrency } from '@/lib/formatters';
import { getRegionMeta, useRegionStore } from '@/stores/region.store';
import { RouteLoadingView } from '@/components/common/RouteBoundaries';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { Typography } from '@/design-system/components/Typography';

interface DestEntry {
  city?: string;
  name?: string;
  country?: string;
  regionCode?: string;
}

function CompareInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialIds = searchParams.get('ids') || '';
  const [idsInput, setIdsInput] = useState(initialIds);

  const regionCode = useRegionStore((s) => s.regionCode);
  const regionMeta = getRegionMeta(regionCode);
  const { data: destinationsRaw } = useMasterDestinations();

  const defaultSuggestTarget = useMemo(() => {
    const raw = destinationsRaw as { destinations?: DestEntry[] } | DestEntry[] | undefined;
    const list = Array.isArray(raw) ? raw : raw?.destinations || [];
    const firstRegional = list.find(
      (d) => !d.regionCode || d.regionCode.toUpperCase() === regionCode,
    );
    return {
      city: firstRegional?.city || firstRegional?.name || undefined,
      country: firstRegional?.country || regionMeta.label,
    };
  }, [destinationsRaw, regionCode, regionMeta.label]);

  const { data: comparedBusinesses = [], isLoading } = useCompareBusinesses(idsInput);
  const { data: suggestions = [] } = useDestinationBusinesses(
    defaultSuggestTarget.city,
    defaultSuggestTarget.country,
  );

  const idList = useMemo(
    () => idsInput.split(',').map((s) => s.trim()).filter(Boolean),
    [idsInput],
  );

  const removeBusiness = (removeId: string) => {
    const next = idList.filter((id) => id !== removeId).join(',');
    setIdsInput(next);
    router.replace(next ? `/compare?ids=${encodeURIComponent(next)}` : '/compare');
  };

  const addBusiness = (id: string) => {
    if (idList.includes(id)) return;
    const next = [...idList, id].slice(0, 4).join(',');
    setIdsInput(next);
    router.replace(`/compare?ids=${encodeURIComponent(next)}`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
              Compare Venues
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Side-by-side comparison across ratings, pricing, verification, and services.
            </Typography>
          </div>
        </div>

        <Button variant="outline" size="sm" onClick={() => router.push('/discover')}>
          Browse Explore
        </Button>
      </div>

      {isLoading ? (
        <Skeleton height={240} />
      ) : comparedBusinesses.length === 0 ? (
        <div className="space-y-6">
          <Card variant="outlined" padding="lg">
            <EmptyState
              icon="columns"
              title="No Venues Selected"
              description="Select venues from Explore or add suggestions below to compare side-by-side."
              actionLabel="Go to Explore"
              onAction={() => router.push('/discover')}
            />
          </Card>

          {suggestions.length > 0 && (
            <Card variant="outlined" padding="md" className="space-y-3">
              <Typography variant="h3" weight="bold" color="textPrimary">
                Quick Add Venues ({defaultSuggestTarget.city || regionMeta.label})
              </Typography>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {suggestions.slice(0, 6).map((b) => (
                  <Card key={b.id} variant="outlined" padding="sm">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <Typography variant="body" weight="semibold" color="textPrimary">
                          {b.businessName}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {b.city}
                        </Typography>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => addBusiness(b.id)}>
                        + Compare
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </Card>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {comparedBusinesses.map((biz) => {
            const prices = (biz.services || [])
              .map((s) => s.basePriceMinor ?? s.priceMinor ?? 0)
              .filter((p) => p > 0);
            const minMinor = prices.length > 0 ? Math.min(...prices) : 0;
            const bizCurrency =
              biz.currency ||
              biz.services?.[0]?.currency ||
              regionMeta.currency;

            return (
              <Card key={biz.id} variant="outlined" padding="md" className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <Typography variant="h3" weight="bold" color="textPrimary">
                    {biz.businessName}
                  </Typography>
                  <button
                    type="button"
                    onClick={() => removeBusiness(biz.id)}
                    aria-label="Remove from comparison"
                    style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
                  >
                    <AppIcon name="x" size={16} />
                  </button>
                </div>

                <div className="divide-y text-sm" style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}>
                  <div className="flex justify-between py-2">
                    <span className="text-text-secondary">Category</span>
                    <Badge variant="default" size="sm">
                      {String(biz.category).toUpperCase()}
                    </Badge>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-text-secondary">City</span>
                    <span className="font-medium text-text-primary">{biz.city}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-text-secondary">Rating</span>
                    <span className="font-bold text-text-primary tabular-nums">
                      {typeof biz.rating === 'number' && biz.rating > 0
                        ? `★ ${biz.rating.toFixed(1)}`
                        : 'New'}
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-text-secondary">Verified</span>
                    <Badge variant={biz.verificationStatus === 'VERIFIED' ? 'success' : 'default'} size="sm">
                      {biz.verificationStatus || 'PENDING'}
                    </Badge>
                  </div>
                  <div className="flex justify-between py-2 tabular-nums">
                    <span className="text-text-secondary">Starting Price</span>
                    <span className="font-bold text-text-primary">
                      {minMinor > 0 ? formatCurrency(minMinor / 100, bizCurrency) : 'Quote'}
                    </span>
                  </div>
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  className="w-full"
                  onClick={() => router.push(`/discover/business/${biz.id}`)}
                >
                  Inspect Venue
                </Button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<RouteLoadingView />}>
      <CompareInner />
    </Suspense>
  );
}
