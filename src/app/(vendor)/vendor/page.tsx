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
import { formatCurrency, formatDateRange } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';
import type { BookingRequest, Business } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/design-system/components/Table';
import { Typography } from '@/design-system/components/Typography';

type BizFilter = 'ALL' | 'VERIFIED' | 'PENDING';

function isVerified(business: Business) {
  const status = String(business.verificationStatus || '').toUpperCase();
  return status === 'VERIFIED' || status === 'APPROVED';
}

function verificationVariant(status: string) {
  const normalized = status.toUpperCase();
  if (normalized === 'VERIFIED' || normalized === 'APPROVED') return 'success' as const;
  if (normalized === 'REJECTED' || normalized === 'REVOKED') return 'danger' as const;
  return 'warning' as const;
}

function businessStatusVariant(status: string) {
  const normalized = status.toLowerCase();
  if (normalized === 'active') return 'success' as const;
  if (normalized === 'suspended' || normalized === 'closed') return 'danger' as const;
  return 'neutral' as const;
}

function readableStatus(status: string) {
  return status.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function VendorDashboardPage() {
  const router = useRouter();
  const { hasVendorAccount: authHasVendor } = useAuth();
  const [filter, setFilter] = useState<BizFilter>('ALL');
  const [businessSearch, setBusinessSearch] = useState('');
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);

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

  const verifiedCount = businesses.filter(isVerified).length;
  const filteredBusinesses = useMemo<Business[]>(() => {
    const normalizedSearch = businessSearch.trim().toLowerCase();
    return businesses.filter((business) => {
      const verified = isVerified(business);
      if (filter === 'VERIFIED' && !verified) return false;
      if (filter === 'PENDING' && verified) return false;
      if (!normalizedSearch) return true;

      return [
        business.businessName,
        business.category,
        business.city,
        business.country,
        business.description,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalizedSearch));
    });
  }, [businesses, businessSearch, filter]);

  const walletMinor = Number(wallet?.walletBalanceMinor ?? 0);
  const escrowMinor = Number(wallet?.pendingEscrowMinor ?? 0);

  if (sessionLoading || (hasVendor && bizLoading && businesses.length === 0)) {
    return (
      <div className="mx-auto max-w-7xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={136} />
        <Skeleton height={320} />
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
              List stays, restaurants, transport fleets, or guided experiences and accept bookings
              directly from TripSplit itineraries.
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
    setProcessingRequestId(requestId);
    updateStatus.mutate(
      { requestId, status },
      {
        onSuccess: () => {
          showToast.success(
            status === 'ACCEPTED' ? 'Approved' : 'Declined',
            `Booking request ${status.toLowerCase()}.`,
          );
        },
        onSettled: () => setProcessingRequestId(null),
      },
    );
  };

  const metrics = [
    {
      label: 'Business listings',
      value: String(businesses.length),
      detail: `${verifiedCount} verified`,
      icon: 'briefcase',
    },
    {
      label: 'New requests',
      value: String(incomingBookings.length),
      detail: 'Awaiting your response',
      icon: 'calendar',
    },
    {
      label: 'Available wallet',
      value: formatCurrency(walletMinor / 100, wallet?.currency || 'INR'),
      detail: 'Ready to withdraw',
      icon: 'wallet',
    },
    {
      label: 'Pending escrow',
      value: formatCurrency(escrowMinor / 100, wallet?.currency || 'INR'),
      detail: `${dashStats?.totalReviews ?? 0} customer reviews`,
      icon: 'shield',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-tertiary">
            Partner workspace
          </p>
          <Typography variant="h1" weight="bold" color="textPrimary" className="mt-1">
            Vendor hub
          </Typography>
          <Typography variant="caption" color="textSecondary">
            {org?.displayName ? `${org.displayName} · ` : ''}
            Keep your listings current and respond to booking requests.
          </Typography>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => router.push('/vendor/businesses/create')}
          leftIcon={<AppIcon name="plus" size={16} />}
        >
          Add listing
        </Button>
      </header>

      <section
        aria-label="Vendor performance summary"
        className="grid grid-cols-2 gap-3 xl:grid-cols-4"
      >
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="min-w-0 rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--token-semantic-colors-surface-raised)',
              borderColor: 'var(--token-semantic-colors-border-subtle)',
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-secondary">{metric.label}</p>
              <AppIcon
                name={metric.icon}
                size={16}
                color="var(--token-semantic-colors-text-tertiary)"
              />
            </div>
            <p className="mt-3 truncate text-xl font-bold tabular-nums text-primary">
              {metric.value}
            </p>
            <p className="mt-1 truncate text-[11px] text-tertiary">{metric.detail}</p>
          </div>
        ))}
      </section>

      {incomingBookings.length > 0 ? (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-tertiary">
                Action needed
              </p>
              <h2 className="mt-1 text-base font-bold text-primary">
                Booking requests <span className="text-secondary">({incomingBookings.length})</span>
              </h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => router.push('/vendor/bookings')}>
              View all
              <AppIcon name="chevron-right" size={14} />
            </Button>
          </div>
          <Table className="min-w-[700px]">
            <TableHeader>
              <TableRow>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">
                  Traveler
                </TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">
                  Listing
                </TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">
                  Requested stay
                </TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-right text-[10px] uppercase tracking-wider">
                  Total
                </TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-right text-[10px] uppercase tracking-wider">
                  Response
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {incomingBookings.slice(0, 4).map((request: BookingRequest) => (
                <TableRow key={request.id}>
                  <TableCell className="!px-3 !py-2.5">
                    <p className="text-xs font-semibold text-primary">
                      {request.travelerName || 'Traveler'}
                    </p>
                    <p className="mt-0.5 text-[10px] text-tertiary">
                      Ref #{request.bookingReference || request.id.slice(-6)}
                    </p>
                  </TableCell>
                  <TableCell className="!max-w-48 !px-3 !py-2.5">
                    <p className="truncate text-xs font-medium text-primary">
                      {request.businessName ||
                        request.business?.businessName ||
                        request.business?.name ||
                        'Listing'}
                    </p>
                    <p className="mt-0.5 text-[10px] text-tertiary">
                      {request.guestCount ?? 1} guests
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap !px-3 !py-2.5 text-xs">
                    {formatDateRange(
                      request.checkInDate || request.bookingDate,
                      request.checkOutDate,
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap !px-3 !py-2.5 text-right text-xs font-semibold tabular-nums">
                    {formatCurrency(
                      (request.priceSnapshotMinor ?? 0) / 100,
                      request.currency || 'INR',
                    )}
                  </TableCell>
                  <TableCell className="!px-3 !py-2.5">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={updateStatus.isPending}
                        isLoading={
                          updateStatus.isPending && processingRequestId === request.id
                        }
                        onClick={() => handleBookingAction(request.id, 'DECLINED')}
                      >
                        Decline
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={
                          updateStatus.isPending && processingRequestId !== request.id
                        }
                        isLoading={
                          updateStatus.isPending && processingRequestId === request.id
                        }
                        onClick={() => handleBookingAction(request.id, 'ACCEPTED')}
                      >
                        Approve
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-tertiary">
              Portfolio
            </p>
            <h2 className="mt-1 text-base font-bold text-primary">Your listings</h2>
          </div>
          <label
            className="flex min-h-10 w-full items-center gap-2 rounded-lg border px-3 sm:w-72"
            style={{
              backgroundColor: 'var(--token-semantic-colors-surface-raised)',
              borderColor: 'var(--token-semantic-colors-border-default)',
              color: 'var(--token-semantic-colors-text-tertiary)',
            }}
          >
            <AppIcon name="search" size={15} />
            <input
              type="search"
              value={businessSearch}
              onChange={(event) => setBusinessSearch(event.target.value)}
              placeholder="Search listings"
              aria-label="Search listings"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              style={{ color: 'var(--token-semantic-colors-text-primary)' }}
            />
          </label>
        </div>

        <SegmentedTabs<BizFilter>
          tabs={[
            { key: 'ALL', label: `All (${businesses.length})` },
            { key: 'VERIFIED', label: `Verified (${verifiedCount})` },
            { key: 'PENDING', label: `Needs attention (${businesses.length - verifiedCount})` },
          ]}
          activeKey={filter}
          onChange={setFilter}
        />

        {filteredBusinesses.length === 0 ? (
          <Card variant="outlined" padding="lg">
            <EmptyState
              icon="briefcase"
              title={businesses.length === 0 ? 'No listings yet' : 'No matching listings'}
              description={
                businesses.length === 0
                  ? 'Create your first stay, dining venue, or tour business to begin accepting bookings.'
                  : 'Try a different search or listing status.'
              }
              actionLabel={businesses.length === 0 ? 'Add listing' : undefined}
              onAction={
                businesses.length === 0
                  ? () => router.push('/vendor/businesses/create')
                  : undefined
              }
            />
          </Card>
        ) : (
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">
                  Business
                </TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">
                  Location
                </TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">
                  Category
                </TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">
                  Verification
                </TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">
                  Listing status
                </TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-right text-[10px] uppercase tracking-wider">
                  <span className="sr-only">Manage listing</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBusinesses.map((business) => {
                const verificationStatus = String(business.verificationStatus || 'PENDING');
                const listingStatus = String(business.status || 'draft');
                return (
                  <TableRow key={business.id}>
                    <TableCell className="!max-w-64 !px-3 !py-2.5">
                      <p className="truncate text-xs font-semibold text-primary">
                        {business.businessName}
                      </p>
                      {business.description ? (
                        <p className="mt-0.5 truncate text-[10px] text-tertiary">
                          {business.description}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="whitespace-nowrap !px-3 !py-2.5 text-xs text-secondary">
                      {[business.city, business.country].filter(Boolean).join(', ') || '—'}
                    </TableCell>
                    <TableCell className="!px-3 !py-2.5 text-xs text-secondary">
                      {readableStatus(String(business.category || 'Business'))}
                    </TableCell>
                    <TableCell className="!px-3 !py-2.5">
                      <Badge variant={verificationVariant(verificationStatus)} size="sm">
                        {readableStatus(verificationStatus)}
                      </Badge>
                    </TableCell>
                    <TableCell className="!px-3 !py-2.5">
                      <Badge variant={businessStatusVariant(listingStatus)} size="sm">
                        {readableStatus(listingStatus)}
                      </Badge>
                    </TableCell>
                    <TableCell className="!px-3 !py-2.5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/vendor/businesses/${business.id}`)}
                      >
                        Manage
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
        {filteredBusinesses.length > 0 ? (
          <p className="px-1 text-xs text-tertiary">
            Showing {filteredBusinesses.length} of {businesses.length} listings
          </p>
        ) : null}
      </section>
    </div>
  );
}
