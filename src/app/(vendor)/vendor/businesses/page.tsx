'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useVendorBusinesses } from '@/hooks/useLocal';
import {
  lifecycleToneToBadgeVariant,
  resolveUnifiedBusinessLifecycle,
} from '@/features/vendor/statusModel';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import {
  ChipFilterStrip,
  FilterBar,
  PageHeader,
} from '@/design-system/components/CompactShellPrimitives';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { Typography } from '@/design-system/components/Typography';

type BusinessFilter = 'ALL' | 'VERIFIED' | 'PENDING';

export default function VendorBusinessesDirectoryPage() {
  const router = useRouter();
  const { data: businesses = [], isLoading } = useVendorBusinesses(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<BusinessFilter>('ALL');

  const filteredBusinesses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return businesses.filter((biz) => {
      const lifecycle = resolveUnifiedBusinessLifecycle(biz);
      if (statusFilter === 'VERIFIED' && !lifecycle.isLiveOrApproved) return false;
      if (statusFilter === 'PENDING' && lifecycle.isLiveOrApproved) return false;
      if (!q) return true;
      return (
        (biz.businessName || '').toLowerCase().includes(q) ||
        (biz.city || '').toLowerCase().includes(q) ||
        String(biz.category || '').toLowerCase().includes(q)
      );
    });
  }, [businesses, searchQuery, statusFilter]);

  const verifiedCount = useMemo(
    () => businesses.filter((b) => resolveUnifiedBusinessLifecycle(b).isLiveOrApproved).length,
    [businesses],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Portfolio"
        title="My Businesses"
        subtitle="Manage properties, services, media galleries, and verification status."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => router.push('/vendor/businesses/create')}
            leftIcon={<AppIcon name="plus" size={14} />}
          >
            Add Business
          </Button>
        }
      />

      {businesses.length > 0 ? (
        <FilterBar
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search name, city, category..."
          activeFilterCount={(statusFilter !== 'ALL' ? 1 : 0) + (searchQuery ? 1 : 0)}
          onResetFilters={() => {
            setStatusFilter('ALL');
            setSearchQuery('');
          }}
          sheetTitle="Filter Businesses"
        >
          <ChipFilterStrip<BusinessFilter>
            ariaLabel="Verification filter"
            options={[
              { key: 'ALL', label: 'All', count: businesses.length },
              { key: 'VERIFIED', label: 'Verified', count: verifiedCount },
              {
                key: 'PENDING',
                label: 'Pending',
                count: businesses.length - verifiedCount,
              },
            ]}
            activeKey={statusFilter}
            onChange={setStatusFilter}
          />
        </FilterBar>
      ) : null}

      {isLoading && businesses.length === 0 ? (
        <Skeleton height={180} />
      ) : filteredBusinesses.length === 0 ? (
        <Card variant="outlined" padding="md">
          <EmptyState
            compact
            contained={false}
            icon="briefcase"
            title={businesses.length === 0 ? 'No Businesses Listed' : 'No Matching Listings'}
            description={
              businesses.length === 0
                ? 'Create your first venue or experience listing to begin accepting requests.'
                : 'Try adjusting your search query or verification filter.'
            }
            actionLabel={businesses.length === 0 ? 'Create Business' : 'Reset Filters'}
            onAction={() => {
              if (businesses.length === 0) {
                router.push('/vendor/businesses/create');
              } else {
                setSearchQuery('');
                setStatusFilter('ALL');
              }
            }}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBusinesses.map((biz) => {
            const lifecycle = resolveUnifiedBusinessLifecycle(biz);
            const categoryLabel = String(biz.category || 'venue')
              .replace(/_/g, ' ')
              .replace(/\b\w/g, (l) => l.toUpperCase());
            return (
              <Card
                key={biz.id}
                variant="outlined"
                padding="sm"
                className="flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="default" size="sm">
                      {categoryLabel}
                    </Badge>
                    <Badge variant={lifecycleToneToBadgeVariant(lifecycle.tone)} size="sm">
                      {lifecycle.label}
                    </Badge>
                  </div>
                  <Typography variant="h3" weight="bold" color="textPrimary">
                    {biz.businessName}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {[biz.city, biz.state, biz.country].filter(Boolean).join(', ') || 'Location not set'}
                  </Typography>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/discover/business/${biz.id}?preview=vendor`)}
                  >
                    Preview
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    onClick={() => router.push(`/vendor/businesses/${biz.id}`)}
                  >
                    Manage
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
