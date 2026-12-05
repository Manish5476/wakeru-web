'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useVendorBusinesses } from '@/hooks/useLocal';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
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
      const verStatus = String(biz.verificationStatus || 'PENDING').toUpperCase();
      if (statusFilter === 'VERIFIED' && verStatus !== 'VERIFIED') return false;
      if (statusFilter === 'PENDING' && verStatus === 'VERIFIED') return false;
      if (!q) return true;
      return (
        (biz.businessName || '').toLowerCase().includes(q) ||
        (biz.city || '').toLowerCase().includes(q) ||
        String(biz.category || '').toLowerCase().includes(q)
      );
    });
  }, [businesses, searchQuery, statusFilter]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            My Businesses
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Manage properties, services, media galleries, and verification status.
          </Typography>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => router.push('/vendor/businesses/create')}
          leftIcon={<AppIcon name="plus" size={16} />}
        >
          Add Business
        </Button>
      </div>

      {businesses.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="sm:w-72">
            <Input
              placeholder="Search name, city, category..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              leftIcon={<AppIcon name="search" size={16} />}
            />
          </div>
          <SegmentedTabs<BusinessFilter>
            tabs={[
              { key: 'ALL', label: `All (${businesses.length})` },
              {
                key: 'VERIFIED',
                label: `Verified (${businesses.filter((b) => String(b.verificationStatus).toUpperCase() === 'VERIFIED').length})`,
              },
              {
                key: 'PENDING',
                label: `Pending (${businesses.filter((b) => String(b.verificationStatus).toUpperCase() !== 'VERIFIED').length})`,
              },
            ]}
            activeKey={statusFilter}
            onChange={setStatusFilter}
            size="sm"
          />
        </div>
      )}

      {isLoading && businesses.length === 0 ? (
        <Skeleton height={220} />
      ) : filteredBusinesses.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBusinesses.map((biz) => {
            const verified =
              String(biz.verificationStatus || '').toUpperCase() === 'VERIFIED';
            return (
              <Card
                key={biz.id}
                variant="outlined"
                padding="md"
                className="flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="default" size="sm">
                      {String(biz.category).toUpperCase()}
                    </Badge>
                    <Badge variant={verified ? 'success' : 'warning'} size="sm">
                      {biz.verificationStatus || 'PENDING'}
                    </Badge>
                  </div>
                  <Typography variant="h3" weight="bold" color="textPrimary">
                    {biz.businessName}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {biz.city}, {biz.country}
                  </Typography>
                </div>

                <div className="flex gap-2 pt-1">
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
