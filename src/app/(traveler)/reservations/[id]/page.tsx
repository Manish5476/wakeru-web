'use client';

import React, { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  useBusinessDetail,
  useTravelerReservationDetail,
} from '@/hooks/useLocal';
import { useMyTrips } from '@/hooks/useTrips';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Modal } from '@/design-system/components/Modal';
import { Typography } from '@/design-system/components/Typography';
import { VenueLocationMapCard } from '@/design-system/components/VenueLocationMapCard';

export default function ReservationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const reservationId = typeof params?.id === 'string' ? params.id : '';

  const [tripModalOpen, setTripModalOpen] = useState(false);

  const {
    data: reservation,
    isLoading,
    isError,
    refetch,
  } = useTravelerReservationDetail(reservationId);
  const { data: business } = useBusinessDetail(reservation?.businessId);
  const { data: tripsPages } = useMyTrips();

  const trips = useMemo(
    () => tripsPages?.pages.flatMap((p) => p?.trips || []) ?? [],
    [tripsPages],
  );

  const hasCached = Boolean(reservation);

  if (isLoading && !hasCached) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={200} />
        <Skeleton height={240} />
      </div>
    );
  }

  if (isError && !reservation) {
    return (
      <RetryErrorState
        title="Unable to Load Reservation"
        message="Could not fetch reservation voucher details."
        onRetry={() => void refetch()}
      />
    );
  }

  if (!reservation) {
    return (
      <Card variant="outlined" padding="lg">
        <EmptyState
          icon="file-text"
          title="Reservation Not Found"
          description="Could not locate this confirmed reservation pass."
          actionLabel="All Bookings"
          onAction={() => router.push('/bookings')}
        />
      </Card>
    );
  }

  const totalMajor =
    ((reservation as { totalAmountMinor?: number; priceSnapshotMinor?: number }).totalAmountMinor ??
      (reservation as { priceSnapshotMinor?: number }).priceSnapshotMinor ??
      0) / 100;
  const currency = reservation.currency || 'INR';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          leftIcon={<AppIcon name="arrow-left" size={18} />}
        >
          Back
        </Button>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setTripModalOpen(true)}
          leftIcon={<AppIcon name="plus" size={16} />}
        >
          Log as Trip Expense
        </Button>
      </div>

      {/* Voucher Hero */}
      <GlassCard variant="prominent" padding="lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <Badge variant="success" size="sm">
              {String(reservation.status || 'CONFIRMED').toUpperCase()} PASS
            </Badge>
            <Typography variant="h1" weight="bold" color="textPrimary">
              {reservation.businessName || business?.businessName || 'Confirmed Reservation'}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Booking Ref: #{reservation.bookingReference || reservation.id}
            </Typography>
          </div>

          {totalMajor > 0 && (
            <div className="text-right tabular-nums">
              <Typography variant="caption" color="textSecondary">
                RESERVATION TOTAL
              </Typography>
              <Typography variant="h1" weight="bold" color="textPrimary">
                {formatCurrency(totalMajor, currency)}
              </Typography>
            </div>
          )}
        </div>
      </GlassCard>

      <Card variant="outlined" padding="md">
        <div className="divide-y text-sm" style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}>
          {(reservation.startAt || reservation.bookingDate) && (
            <div className="flex justify-between py-2.5">
              <span className="text-text-secondary">Start / Date</span>
              <span className="font-semibold text-text-primary">
                {formatDate(reservation.startAt || reservation.bookingDate || '')}
              </span>
            </div>
          )}
          {reservation.endAt && (
            <div className="flex justify-between py-2.5">
              <span className="text-text-secondary">End Date</span>
              <span className="font-semibold text-text-primary">
                {formatDate(reservation.endAt)}
              </span>
            </div>
          )}
          {(reservation.serviceName || reservation.service?.serviceName) && (
            <div className="flex justify-between py-2.5">
              <span className="text-text-secondary">Service</span>
              <span className="font-semibold text-text-primary">
                {reservation.serviceName || reservation.service?.serviceName}
              </span>
            </div>
          )}
        </div>
      </Card>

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
            googleMapsUrl={business.googleMapsUrl}
            isConfirmedBooking
            bookingRef={reservation.bookingReference}
          />
        )}

      <Modal
        isOpen={tripModalOpen}
        onClose={() => setTripModalOpen(false)}
        title="Log Reservation to Trip"
        description="Select a trip to prefill this reservation into a split expense."
      >
        <div className="space-y-2">
          {trips.length === 0 ? (
            <Button variant="primary" onClick={() => router.push('/trips/create')}>
              Create a Trip First
            </Button>
          ) : (
            trips.map((trip) => (
              <button
                key={trip._id}
                type="button"
                onClick={() => {
                  const title =
                    reservation.businessName || business?.businessName || 'Booked Stay';
                  router.push(
                    `/trips/${trip._id}/expenses/add?title=${encodeURIComponent(title)}&amount=${encodeURIComponent(String(totalMajor || 0))}&category=stay`,
                  );
                }}
                className="flex w-full items-center justify-between rounded-xl border p-3 text-left"
                style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
              >
                <Typography variant="body" weight="semibold" color="textPrimary">
                  {trip.title}
                </Typography>
                <AppIcon name="chevron-right" size={16} />
              </button>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
