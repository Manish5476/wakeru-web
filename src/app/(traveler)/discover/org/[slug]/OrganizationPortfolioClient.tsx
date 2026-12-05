'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useOrganizationPortfolio } from '@/hooks/useLocal';
import type { Business } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Typography } from '@/design-system/components/Typography';

interface PortfolioShape {
  displayName?: string;
  legalName?: string;
  legalStatus?: string;
  logoUrl?: string | null;
  bio?: string | null;
  aggregateRating?: number;
  totalVerifiedReviews?: number;
  yearsActive?: number;
  businessesCount?: number;
  description?: string;
  businesses?: Business[];
}

export function OrganizationPortfolioClient({ slug }: { slug: string }) {
  const router = useRouter();
  const { data, isLoading, isError, refetch } = useOrganizationPortfolio(slug);
  const org = data as PortfolioShape | null | undefined;
  const hasCached = Boolean(org);

  if (isLoading && !hasCached) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={180} />
        <Skeleton height={220} />
      </div>
    );
  }

  if (isError && !org) {
    return (
      <RetryErrorState
        title="Portfolio Unavailable"
        message="This vendor portfolio could not be loaded."
        onRetry={() => void refetch()}
      />
    );
  }

  if (!org) {
    return (
      <Card variant="outlined" padding="lg">
        <EmptyState
          icon="briefcase"
          title="Operator Portfolio Not Found"
          description="This hospitality group could not be found in the current region."
          actionLabel="Explore Venues"
          onAction={() => router.push('/discover')}
        />
      </Card>
    );
  }

  const verified = org.legalStatus === 'VERIFIED' || org.legalStatus === 'APPROVED';
  const businesses = org.businesses || [];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.back()}
        leftIcon={<AppIcon name="arrow-left" size={18} />}
      >
        Back
      </Button>

      <GlassCard variant="prominent" padding="lg">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            {org.logoUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={org.logoUrl}
                alt={org.displayName || slug}
                className="h-12 w-12 rounded-xl object-cover"
              />
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={verified ? 'success' : 'default'} size="sm">
                {verified ? 'Verified Operator' : org.legalStatus || 'Partner'}
              </Badge>
              {typeof org.aggregateRating === 'number' && org.aggregateRating > 0 && (
                <Badge variant="info" size="sm">
                  ★ {org.aggregateRating.toFixed(1)} ({org.totalVerifiedReviews ?? 0} reviews)
                </Badge>
              )}
              {typeof org.yearsActive === 'number' && org.yearsActive > 0 && (
                <Badge variant="neutral" size="sm">
                  {org.yearsActive}+ yrs active
                </Badge>
              )}
              <Badge variant="neutral" size="sm">
                {org.businessesCount ?? businesses.length} Properties
              </Badge>
            </div>
          </div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            {org.displayName || slug}
          </Typography>
          {org.legalName && (
            <Typography variant="caption" color="textSecondary">
              Registered entity: {org.legalName}
            </Typography>
          )}
          {(org.bio || org.description) && (
            <Typography variant="body" color="textPrimary">
              {org.bio || org.description}
            </Typography>
          )}
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {businesses.map((biz) => (
          <Card key={biz.id} variant="outlined" padding="md" className="space-y-3">
            <Badge variant="default" size="sm">
              {String(biz.category).toUpperCase()}
            </Badge>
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
              onClick={() => router.push(`/discover/business/${biz.id}`)}
            >
              View Property
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
