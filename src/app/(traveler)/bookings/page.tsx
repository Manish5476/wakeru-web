'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCancelBookingRequest, useTravelerBookings } from '@/hooks/useLocal';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { BookingRequest } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type FilterTab = 'ALL' | 'REQUESTED' | 'ACCEPTED' | 'COMPLETED' | 'CANCELLED';

const FILTER_TABS: Array<{ key: FilterTab; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'REQUESTED', label: 'Requested' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

export default function BookingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const { data: bookings = [], isLoading, isError, refetch } = useTravelerBookings();
  const cancelMutation = useCancelBookingRequest();

  const filteredBookings = useMemo<BookingRequest[]>(() => {
    return bookings.filter((b) => {
      if (!b) return false;
      if (activeTab === 'ALL') return true;
      const st = String(b.status || '').toUpperCase();
      if (activeTab === 'REQUESTED') return st === 'REQUESTED' || st === 'PENDING';
      if (activeTab === 'ACCEPTED') return st === 'ACCEPTED' || st === 'CONFIRMED';
      if (activeTab === 'CANCELLED') {
        return st === 'CANCELLED' || st === 'DECLINED' || st === 'REJECTED' || st === 'EXPIRED';
      }
      return st === activeTab;
    });
  }, [bookings, activeTab]);

  const handleCancel = (requestId: string) => {
    showConfirmDialog({
      title: 'Cancel Booking Request?',
      message: 'This withdraws your reservation request from the host.',
      confirmLabel: 'Cancel Booking',
      destructive: true,
      onConfirm: () => {
        cancelMutation.mutate(requestId, {
          onSuccess: () => showToast.info('Cancelled', 'Booking request cancelled.'),
        });
      },
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            My Bookings & Reservations
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Track host approvals, complete escrow checkout, and access check-in passes.
          </Typography>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push('/discover')}
          leftIcon={<AppIcon name="compass" size={16} />}
        >
          Explore Venues
        </Button>
      </div>

      <ScrollableTabs<FilterTab>
        tabs={FILTER_TABS}
        activeKey={activeTab}
        onChange={setActiveTab}
      />

      {isLoading && bookings.length === 0 ? (
        <div className="space-y-3">
          <Skeleton height={110} />
          <Skeleton height={110} />
        </div>
      ) : isError && bookings.length === 0 ? (
        <RetryErrorState
          title="Unable to Load Bookings"
          message="Could not retrieve your booking requests."
          onRetry={() => void refetch()}
        />
      ) : filteredBookings.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="calendar"
            title="No Bookings Found"
            description="Your requested stays, dining reservations, and tour bookings appear here."
            actionLabel="Explore Venues"
            onAction={() => router.push('/discover')}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredBookings.map((booking) => {
            const status = String(booking.status || 'REQUESTED').toUpperCase();
            const isCancellable = status === 'REQUESTED' || status === 'PENDING';
            const totalMajor = (booking.priceSnapshotMinor ?? 0) / 100;
            const currency = booking.currency || 'INR';

            return (
              <Card key={booking.id} variant="outlined" padding="md" className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Typography variant="body" weight="bold" color="textPrimary">
                        {booking.businessName || 'Venue Booking'}
                      </Typography>
                      <Badge
                        variant={
                          status === 'ACCEPTED' || status === 'CONFIRMED' || status === 'COMPLETED'
                            ? 'success'
                            : status === 'CANCELLED' || status === 'DECLINED'
                              ? 'danger'
                              : 'warning'
                        }
                        size="sm"
                      >
                        {status}
                      </Badge>
                    </div>
                    <Typography variant="caption" color="textSecondary" className="mt-0.5">
                      Ref #{booking.bookingReference || booking.id.slice(-6)} ·{' '}
                      {booking.checkInDate || booking.bookingDate
                        ? formatDate(booking.checkInDate || booking.bookingDate)
                        : 'Flexible dates'}{' '}
                      · {booking.guestCount ?? 1} guests
                    </Typography>
                  </div>

                  <div className="text-right tabular-nums">
                    {totalMajor > 0 && (
                      <Typography variant="body" weight="bold" color="textPrimary">
                        {formatCurrency(totalMajor, currency)}
                      </Typography>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  {isCancellable && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleCancel(booking.id)}
                    >
                      Cancel Request
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => router.push(`/bookings/${booking.id}`)}
                  >
                    View Booking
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
