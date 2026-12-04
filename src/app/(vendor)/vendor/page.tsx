'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import {
  useActivateBusinessMode,
  useAllVendorBookingRequests,
  useUpdateBookingRequestStatus,
  useVendorBusinesses,
  useVendorDashboard,
  useVendorOrganization,
  useVendorSession,
  useVendorWallet,
} from '@/hooks/useLocal';
import { formatCurrency } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';
import type { BookingRequest, Business } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type BizFilter = 'ALL' | 'VERIFIED' | 'PENDING';

export default function VendorDashboardPage() {
  const router = useRouter();
  const { hasVendorAccount: authHasVendor } = useAuth();
  const [filter, setFilter] = useState<BizFilter>('ALL');

  const { data: sessionData, isLoading: sessionLoading, refetch: refetchSession } = useVendorSession();
  const hasVendor = Boolean(
    authHasVendor || (sessionData?.hasVendorAccount && sessionData?.vendor),
  );

  const { data: businesses = [], isLoading: bizLoading } = useVendorBusinesses(hasVendor);
  const { data: dashStats } = useVendorDashboard(hasVendor);
  const { data: org } = useVendorOrganization();
  const { data: wallet } = useVendorWallet();
  const { data: incomingBookings = [] } = useAllVendorBookingRequests({
    statusGroup: 'new',
    enabled: hasVendor,
  });

  const activateBusinessMode = useActivateBusinessMode();
  const updateStatus = useUpdateBookingRequestStatus();

  const filteredBusinesses = useMemo<Business[]>(() => {
    return businesses.filter((b) => {
      const st = String(b.verificationStatus || '').toUpperCase();
      if (filter === 'VERIFIED') return st === 'VERIFIED' || st === 'APPROVED';
      if (filter === 'PENDING') return st !== 'VERIFIED' && st !== 'APPROVED';
      return true;
    });
  }, [businesses, filter]);

  const verifiedCount = businesses.filter(
    (b) => String(b.verificationStatus || '').toUpperCase() === 'VERIFIED',
  ).length;

  const walletMinor = Number(wallet?.walletBalanceMinor ?? 0);
  const escrowMinor = Number(wallet?.pendingEscrowMinor ?? 0);

  if (sessionLoading || (hasVendor && bizLoading && businesses.length === 0)) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={160} />
        <Skeleton height={240} />
      </div>
    );
  }

  if (!hasVendor) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <GlassCard variant="prominent" padding="lg">
          <div className="space-y-4 text-center">
            <AppIcon
              name="briefcase"
              size={44}
              color="var(--token-semantic-colors-accent)"
            />
            <Typography variant="h1" weight="bold" color="textPrimary">
              Launch Your Partner Portal
            </Typography>
            <Typography variant="body" color="textSecondary">
              List stays, restaurants, transport fleets, or guided experiences and accept bookings directly from TripSplit itineraries.
            </Typography>
            <Button
              variant="primary"
              isLoading={activateBusinessMode.isPending}
              onClick={() =>
                activateBusinessMode.mutate(undefined, {
                  onSuccess: () => {
                    showToast.success('Activated', 'Partner account activated.');
                    void refetchSession();
                  },
                })
              }
            >
              Activate Vendor Account
            </Button>
          </div>
        </GlassCard>
      </div>
    );
  }

  const handleBookingAction = (requestId: string, status: 'ACCEPTED' | 'DECLINED') => {
    updateStatus.mutate(
      { requestId, status },
      {
        onSuccess: () => {
          showToast.success(
            status === 'ACCEPTED' ? 'Approved' : 'Declined',
            `Booking request ${status.toLowerCase()}.`,
          );
        },
      },
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Vendor Cockpit
          </Typography>
          <Typography variant="caption" color="textSecondary">
            {org?.displayName ? `${org.displayName} · ` : ''}
            Manage listings, live reservation requests, and escrow payouts.
          </Typography>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => router.push('/vendor/businesses/create')}
          leftIcon={<AppIcon name="plus" size={16} />}
        >
          Add New Business
        </Button>
      </div>

      {/* Executive KPIs */}
      <GlassCard variant="prominent" padding="lg">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 tabular-nums">
          <div>
            <Typography variant="caption" color="textSecondary">
              LISTINGS
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {businesses.length} ({verifiedCount} verified)
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              NEW REQUESTS
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {incomingBookings.length}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              AVAILABLE WALLET
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {formatCurrency(walletMinor / 100, 'INR')}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              ESCROW PENDING
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {formatCurrency(escrowMinor / 100, 'INR')}
            </Typography>
            {dashStats?.totalReviews !== undefined && (
              <Typography variant="caption" color="textSecondary">
                {dashStats.totalReviews} reviews
              </Typography>
            )}
          </div>
        </div>
      </GlassCard>

      {/* Pending Booking Queue Preview */}
      {incomingBookings.length > 0 && (
        <Card variant="outlined" padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <Typography variant="h3" weight="bold" color="textPrimary">
              Action Needed · Booking Requests ({incomingBookings.length})
            </Typography>
            <Button variant="ghost" size="sm" onClick={() => router.push('/vendor/bookings')}>
              View All
            </Button>
          </div>
          <div className="space-y-2.5">
            {incomingBookings.slice(0, 4).map((req: BookingRequest) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
                style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
              >
                <div>
                  <Typography variant="body" weight="semibold" color="textPrimary">
                    {req.businessName || 'Listing'} · Ref #{req.bookingReference || req.id.slice(-6)}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {req.guestCount ?? 1} guests ·{' '}
                    {formatCurrency((req.priceSnapshotMinor ?? 0) / 100, req.currency || 'INR')}
                  </Typography>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleBookingAction(req.id, 'DECLINED')}
                  >
                    Decline
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleBookingAction(req.id, 'ACCEPTED')}
                  >
                    Approve
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Businesses Portfolio */}
      <div className="space-y-4">
        <SegmentedTabs<BizFilter>
          tabs={[
            { key: 'ALL', label: `All (${businesses.length})` },
            { key: 'VERIFIED', label: `Verified (${verifiedCount})` },
            { key: 'PENDING', label: `Under Review (${businesses.length - verifiedCount})` },
          ]}
          activeKey={filter}
          onChange={setFilter}
        />

        {filteredBusinesses.length === 0 ? (
          <Card variant="outlined" padding="lg">
            <EmptyState
              icon="briefcase"
              title="No Listings Yet"
              description="Create your first stay, dining venue, or tour business to begin accepting bookings."
              actionLabel="Add Business"
              onAction={() => router.push('/vendor/businesses/create')}
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBusinesses.map((biz) => {
              const verified = String(biz.verificationStatus || '').toUpperCase() === 'VERIFIED';
              return (
                <Card key={biz.id} variant="outlined" padding="md" className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="default" size="sm">
                      {String(biz.category).toUpperCase()}
                    </Badge>
                    <Badge variant={verified ? 'success' : 'warning'} size="sm">
                      {biz.verificationStatus || 'PENDING'}
                    </Badge>
                  </div>
                  <div>
                    <Typography variant="h3" weight="bold" color="textPrimary">
                      {biz.businessName}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {biz.city}, {biz.country}
                    </Typography>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Button
                      variant="primary"
                      size="sm"
                      className="flex-1"
                      onClick={() => router.push(`/vendor/businesses/${biz.id}`)}
                    >
                      Manage Portal
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
