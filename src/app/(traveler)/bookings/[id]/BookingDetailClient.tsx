'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useBusinessDetail,
  useCancelBookingRequest,
  useCheckoutBooking,
  useTravelerBookingDetail,
} from '@/hooks/useLocal';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Modal } from '@/design-system/components/Modal';
import { Typography } from '@/design-system/components/Typography';
import { VenueLocationMapCard } from '@/design-system/components/VenueLocationMapCard';

export function BookingDetailClient({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const {
    data: booking,
    isLoading,
    isError,
    refetch,
  } = useTravelerBookingDetail(bookingId);

  const { data: business } = useBusinessDetail(booking?.businessId);
  const cancelMutation = useCancelBookingRequest();
  const checkoutMutation = useCheckoutBooking();

  const hasCached = Boolean(booking);

  if (isLoading && !hasCached) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={180} />
        <Skeleton height={220} />
      </div>
    );
  }

  if (isError && !booking) {
    return (
      <RetryErrorState
        title="Unable to Load Booking"
        message="Could not fetch this booking detail."
        onRetry={() => void refetch()}
      />
    );
  }

  if (!booking) {
    return (
      <Card variant="outlined" padding="lg">
        <EmptyState
          icon="calendar"
          title="Booking Not Found"
          description="We could not locate this booking request."
          actionLabel="All Bookings"
          onAction={() => router.push('/bookings')}
        />
      </Card>
    );
  }

  const status = String(booking.status || 'REQUESTED').toUpperCase();
  const amountMajor = (booking.priceSnapshotMinor ?? 0) / 100;
  const currency = booking.currency || 'INR';
  const canCancel = status === 'REQUESTED' || status === 'PENDING';
  const canCheckout = status === 'ACCEPTED';
  const reservationId = (booking as { reservationId?: string }).reservationId;

  const handleCancel = () => {
    showConfirmDialog({
      title: 'Cancel Booking Request?',
      message: 'This action withdraws your request from the vendor.',
      confirmLabel: 'Cancel Request',
      destructive: true,
      onConfirm: () => {
        cancelMutation.mutate(booking.id, {
          onSuccess: () => {
            showToast.info('Cancelled', 'Booking request cancelled.');
            void refetch();
          },
        });
      },
    });
  };

  const handleCheckout = (paymentMode: 'ONLINE_ESCROW' | 'PAY_AT_HOST') => {
    checkoutMutation.mutate(
      { bookingRequestId: booking.id, paymentMode },
      {
        onSuccess: (res) => {
          setCheckoutOpen(false);
          showToast.success('Booking Confirmed', 'Your reservation pass is active.');
          void refetch();
          const resvId =
            (res as { reservation?: { id?: string }; data?: { reservation?: { id?: string } } })
              ?.reservation?.id ||
            (res as { data?: { reservation?: { id?: string } } })?.data?.reservation?.id;
          if (resvId) {
            router.push(`/reservations/${resvId}`);
          }
        },
        onError: (err: unknown) => {
          showToast.error(
            'Checkout Failed',
            err instanceof Error ? err.message : 'Unable to complete booking checkout.',
          );
        },
      },
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          leftIcon={<AppIcon name="arrow-left" size={18} />}
        >
          Bookings
        </Button>

        <div className="flex flex-wrap gap-2">
          {canCancel && (
            <Button variant="danger" size="sm" onClick={handleCancel}>
              Cancel Request
            </Button>
          )}
          {canCheckout && (
            <Button variant="primary" size="sm" onClick={() => setCheckoutOpen(true)}>
              Complete Checkout
            </Button>
          )}
          {reservationId && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => router.push(`/reservations/${reservationId}`)}
            >
              Open Voucher Pass
            </Button>
          )}
        </div>
      </div>

      <GlassCard variant="prominent" padding="lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <Badge
              variant={
                status === 'CONFIRMED' || status === 'COMPLETED' || status === 'ACCEPTED'
                  ? 'success'
                  : status === 'CANCELLED' || status === 'DECLINED'
                    ? 'danger'
                    : 'warning'
              }
              size="sm"
            >
              {status}
            </Badge>
            <Typography variant="h1" weight="bold" color="textPrimary">
              {booking.businessName || business?.businessName || 'Booking Request'}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Ref #{booking.bookingReference || booking.id} ·{' '}
              {booking.checkInDate || booking.bookingDate
                ? formatDate(booking.checkInDate || booking.bookingDate)
                : 'Flexible'}{' '}
              · {booking.guestCount ?? 1} guests
            </Typography>
          </div>

          {amountMajor > 0 && (
            <div className="text-right tabular-nums">
              <Typography variant="caption" color="textSecondary">
                QUOTED TOTAL
              </Typography>
              <Typography variant="h1" weight="bold" color="textPrimary">
                {formatCurrency(amountMajor, currency)}
              </Typography>
            </div>
          )}
        </div>
      </GlassCard>

      {booking.notes && (
        <Card variant="outlined" padding="md">
          <Typography variant="caption" weight="semibold" color="textSecondary">
            NOTES
          </Typography>
          <Typography variant="body" color="textPrimary" className="mt-1">
            {booking.notes}
          </Typography>
        </Card>
      )}

      {business &&
        typeof business.latitude === 'number' &&
        typeof business.longitude === 'number' && (
          <VenueLocationMapCard
            venueName={business.businessName}
            address={business.address}
            city={business.city}
            country={business.country}
            latitude={business.latitude}
            longitude={business.longitude}
            isConfirmedBooking={status === 'CONFIRMED' || status === 'COMPLETED'}
            bookingRef={booking.bookingReference}
          />
        )}

      <Modal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title="Confirm Reservation Checkout"
        description="Choose how to settle this accepted booking."
      >
        <div className="space-y-3">
          <Button
            variant="primary"
            className="w-full"
            isLoading={checkoutMutation.isPending}
            onClick={() => handleCheckout('ONLINE_ESCROW')}
          >
            Pay Online (Protected Escrow)
          </Button>
          <Button
            variant="outline"
            className="w-full"
            isLoading={checkoutMutation.isPending}
            onClick={() => handleCheckout('PAY_AT_HOST')}
          >
            Reserve Now · Pay at Venue
          </Button>
        </div>
      </Modal>
    </div>
  );
}
