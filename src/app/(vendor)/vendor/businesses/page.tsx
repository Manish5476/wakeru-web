'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useVendorBusinesses } from '@/hooks/useLocal';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { Typography } from '@/design-system/components/Typography';

export default function VendorBusinessesDirectoryPage() {
  const router = useRouter();
  const { data: businesses = [], isLoading } = useVendorBusinesses(true);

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

      {isLoading && businesses.length === 0 ? (
        <Skeleton height={220} />
      ) : businesses.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="briefcase"
            title="No Businesses Listed"
            description="Create your first venue or experience listing to begin accepting requests."
            actionLabel="Create Business"
            onAction={() => router.push('/vendor/businesses/create')}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {businesses.map((biz) => {
            const verified = String(biz.verificationStatus || '').toUpperCase() === 'VERIFIED';
            return (
              <Card key={biz.id} variant="outlined" padding="md" className="space-y-3">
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
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full"
                  onClick={() => router.push(`/vendor/businesses/${biz.id}`)}
                >
                  Open Management Portal
                </Button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
