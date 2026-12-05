'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useAllVendorBookingRequests,
  useCompleteReservation,
  useUpdateBookingRequestStatus,
} from '@/hooks/useLocal';
import { BusinessDetailDrawer } from '@/features/vendor/BusinessDetailDrawer';
import {
  classifyVendorInboxBookings,
  getVendorBookingDisplayStatus,
} from '@/lib/bookingHelpers';
import { formatCurrency, formatDate, formatDateRange, getInitials } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';
import type { BookingRequest } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/components/Table';
import { Typography } from '@/design-system/components/Typography';

type BookingInboxTab = 'NEW' | 'ACCEPTED' | 'PAST';

function getStatusVariant(status: string) {
  if (['ACCEPTED', 'CONFIRMED', 'COMPLETED'].includes(status)) return 'success' as const;
  if (['DECLINED', 'CANCELLED', 'EXPIRED'].includes(status)) return 'danger' as const;
  if (['REQUESTED', 'PENDING'].includes(status)) return 'warning' as const;
  return 'neutral' as const;
}

function getStatusLabel(status: string) {
  return status.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getReadableValue(value?: string | null) {
  if (!value) return '—';
  return value.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatBookingTime(booking: BookingRequest) {
  const requestedTime = booking.requestedDates?.time;
  const requestedTimeMatch = requestedTime?.match(/^(\d{1,2}):(\d{2})/);
  if (requestedTimeMatch) {
    const time = new Date(2000, 0, 1, Number(requestedTimeMatch[1]), Number(requestedTimeMatch[2]));
    return time.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }
  if (requestedTime) return requestedTime;

  const startAt = booking.startAt || booking.reservation?.startAt;
  if (!startAt) return 'Not provided';
  const date = new Date(startAt);
  return Number.isNaN(date.getTime())
    ? startAt
    : date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function formatBookingDateTime(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${formatDate(value)} · ${date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })}`;
}

function formatDetailValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value)) return value.map(formatDetailValue).join(', ');
  return JSON.stringify(value);
}

export default function VendorBookingsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<BookingInboxTab>('NEW');
  const [search, setSearch] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [declineRequestId, setDeclineRequestId] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState('');

  const { data: allBookings = [], isLoading, refetch } = useAllVendorBookingRequests({
    enabled: true,
  });
  const updateStatus = useUpdateBookingRequestStatus();
  const completeReservation = useCompleteReservation();

  const bookingGroups = useMemo(() => {
    const now = new Date();
    return {
      new: classifyVendorInboxBookings(allBookings, 'new', now),
      upcoming: classifyVendorInboxBookings(allBookings, 'upcoming', now),
      past: classifyVendorInboxBookings(allBookings, 'past', now),
    };
  }, [allBookings]);
  const counts = {
    new: bookingGroups.new.length,
    upcoming: bookingGroups.upcoming.length,
    past: bookingGroups.past.length,
  };

  const filtered = useMemo<BookingRequest[]>(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const group = tab === 'NEW' ? bookingGroups.new : tab === 'ACCEPTED' ? bookingGroups.upcoming : bookingGroups.past;
    return group.filter((booking) => {
      if (!normalizedSearch) return true;
      return [
        booking.travelerName,
        booking.businessName,
        booking.business?.name,
        booking.business?.businessName,
        booking.bookingReference,
        booking.id,
      ]
        .some((value) => String(value || '').toLowerCase().includes(normalizedSearch));
    });
  }, [bookingGroups, search, tab]);

  const selectedBooking = filtered.find((booking) => booking.id === selectedBookingId);
  const breakdown = selectedBooking?.priceBreakdown;
  const breakdownCurrency =
    breakdown?.currency || selectedBooking?.currency || 'INR';
  const priceBreakdownRows: Array<{ label: string; value: string }> = breakdown
    ? [
        {
          label: `Unit price · ${breakdown.unitLabel}`,
          value: formatCurrency(breakdown.unitPriceMinor / 100, breakdownCurrency),
        },
        {
          label: 'Quantity',
          value: `${breakdown.unitsCount} ${breakdown.unitLabel}${breakdown.unitsCount === 1 ? '' : 's'}`,
        },
        {
          label: 'Duration',
          value: `${breakdown.durationCount} ${breakdown.durationLabel}`,
        },
        { label: 'Subtotal', value: formatCurrency(breakdown.subtotalMinor / 100, breakdownCurrency) },
        { label: 'Tax', value: formatCurrency(breakdown.taxMinor / 100, breakdownCurrency) },
        {
          label: 'Discount',
          value: formatCurrency(-breakdown.discountMinor / 100, breakdownCurrency),
        },
        ...(breakdown.platformFeeMinor !== undefined
          ? [{ label: 'Platform fee', value: formatCurrency(breakdown.platformFeeMinor / 100, breakdownCurrency) }]
          : []),
        ...(breakdown.commissionMinor !== undefined
          ? [{ label: 'Commission', value: formatCurrency(breakdown.commissionMinor / 100, breakdownCurrency) }]
          : []),
        ...(breakdown.convenienceFeeMinor !== undefined
          ? [{ label: 'Convenience fee', value: formatCurrency(breakdown.convenienceFeeMinor / 100, breakdownCurrency) }]
          : []),
        ...(breakdown.gatewayFeeMinor !== undefined
          ? [{ label: 'Gateway fee', value: formatCurrency(breakdown.gatewayFeeMinor / 100, breakdownCurrency) }]
          : []),
        ...(breakdown.travelerPaysMinor !== undefined
          ? [{ label: 'Traveler pays', value: formatCurrency(breakdown.travelerPaysMinor / 100, breakdownCurrency) }]
          : []),
        ...(breakdown.hostReceivesMinor !== undefined
          ? [{ label: 'Host receives', value: formatCurrency(breakdown.hostReceivesMinor / 100, breakdownCurrency) }]
          : []),
      ]
    : [];
  const bookingActivity = [
    ...(selectedBooking?.statusHistory ?? []).map((entry) => ({
      ...entry,
      source: 'Request',
    })),
    ...(selectedBooking?.reservation?.statusHistory ?? []).map((entry) => ({
      ...entry,
      source: 'Reservation',
    })),
  ].sort(
    (first, second) =>
      new Date(first.timestamp).getTime() - new Date(second.timestamp).getTime(),
  );
  const technicalReferences: Array<[string, string | null | undefined]> = selectedBooking
    ? [
        ['Request ID', selectedBooking.id],
        ['Reservation ID', selectedBooking.reservation?.id],
        ['Listing ID', selectedBooking.businessId],
        ['Service ID', selectedBooking.serviceId],
        ['Region', selectedBooking.regionCode || selectedBooking.reservation?.regionCode],
        ['Trip ID', selectedBooking.tripId || selectedBooking.requestedDates?.tripId],
      ]
    : [];

  const handleAction = (requestId: string, status: 'ACCEPTED' | 'DECLINED') => {
    if (status === 'DECLINED') {
      setDeclineReason('');
      setDeclineRequestId(requestId);
      return;
    }

    updateStatus.mutate(
      { requestId, status: 'ACCEPTED' },
      {
        onSuccess: () => {
          showToast.success('Accepted', 'Booking approved cleanly.');
          setSelectedBookingId(null);
          void refetch();
        },
      },
    );
  };

  const handleConfirmDecline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!declineRequestId) return;
    updateStatus.mutate(
      {
        requestId: declineRequestId,
        status: 'DECLINED',
        rejectionReason: declineReason.trim() || 'Dates unavailable for this listing',
      },
      {
        onSuccess: () => {
          showToast.info('Declined', 'Booking request declined.');
          setDeclineRequestId(null);
          setDeclineReason('');
          setSelectedBookingId(null);
          void refetch();
        },
      },
    );
  };

  const handleMarkCompleted = (reservationId: string) => {
    completeReservation.mutate(reservationId, {
      onSuccess: () => {
        showToast.success('Completed', 'Reservation marked as completed.');
        setSelectedBookingId(null);
        void refetch();
      },
    });
  };

  const renderBookingActions = (booking: BookingRequest) => {
    const status = String(booking.status || 'REQUESTED').toUpperCase();
    const isPending = status === 'REQUESTED' || status === 'PENDING';
    const reservationId = booking.reservation?.id;
    const reservationStatus = String(booking.reservation?.status || '').toUpperCase();
    const canComplete =
      Boolean(reservationId) &&
      (status === 'ACCEPTED' || status === 'CONFIRMED' || reservationStatus === 'CONFIRMED');

    return (
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/vendor/businesses/${booking.businessId}`)}
        >
          Manage venue
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push('/vendor/inbox')}
        >
          Message
        </Button>
        {canComplete && reservationId ? (
          <Button
            variant="secondary"
            size="sm"
            isLoading={completeReservation.isPending}
            onClick={() => handleMarkCompleted(reservationId)}
          >
            Mark Completed
          </Button>
        ) : null}
        {isPending ? (
          <>
            <Button
              variant="danger"
              size="sm"
              isLoading={updateStatus.isPending}
              onClick={() => handleAction(booking.id, 'DECLINED')}
            >
              Decline
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={updateStatus.isPending}
              onClick={() => handleAction(booking.id, 'ACCEPTED')}
            >
              Accept
            </Button>
          </>
        ) : null}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div
            className="mb-2 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider"
            style={{
              backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
              color: 'var(--token-semantic-colors-interaction-primary-default)',
            }}
          >
            <AppIcon name="calendar" size={13} />
            Reservations
          </div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Booking inbox
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Review guest requests, upcoming stays, and completed bookings.
          </Typography>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          leftIcon={<AppIcon name="refresh-cw" size={14} />}
        >
          Refresh
        </Button>
      </div>

      <div
        className="grid grid-cols-3 divide-x rounded-xl border"
        style={{
          borderColor: 'var(--token-semantic-colors-border-subtle)',
          backgroundColor: 'var(--token-semantic-colors-surface-raised)',
        }}
      >
        {[
          { label: 'New requests', count: counts.new, icon: 'bell', accent: 'warning' },
          { label: 'Upcoming', count: counts.upcoming, icon: 'calendar', accent: 'success' },
          { label: 'Archived', count: counts.past, icon: 'check-circle', accent: 'neutral' },
        ].map((item) => (
          <div
            key={item.label}
            className="flex min-w-0 items-center justify-center gap-2 px-2 py-2.5 sm:gap-3 sm:px-4"
            style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
          >
            <AppIcon
              name={item.icon}
              size={15}
              color={
                item.accent === 'warning'
                  ? 'var(--token-semantic-colors-feedback-warning-text)'
                  : item.accent === 'success'
                    ? 'var(--token-semantic-colors-feedback-success-text)'
                    : 'var(--token-semantic-colors-text-secondary)'
              }
            />
            <div className="min-w-0">
              <span className="hidden text-xs text-secondary sm:inline">{item.label}</span>
              <span className="block text-xs text-secondary sm:hidden">
                {item.label.split(' ')[0]}
              </span>
              <span className="ml-1 text-sm font-bold tabular-nums text-primary">
                {item.count}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedTabs<BookingInboxTab>
          tabs={[
            { key: 'NEW', label: `New Requests · ${counts.new}` },
            { key: 'ACCEPTED', label: `Upcoming · ${counts.upcoming}` },
            { key: 'PAST', label: `Past · ${counts.past}` },
          ]}
          activeKey={tab}
          onChange={(nextTab) => {
            setTab(nextTab);
            setSelectedBookingId(null);
          }}
        />
        <label
          className="flex min-h-11 items-center gap-2 rounded-xl border px-3 sm:w-72"
          style={{
            borderColor: 'var(--token-semantic-colors-border-default)',
            backgroundColor: 'var(--token-semantic-colors-surface-raised)',
            color: 'var(--token-semantic-colors-text-tertiary)',
          }}
        >
          <AppIcon name="search" size={16} />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setSelectedBookingId(null);
            }}
            placeholder="Search guest, venue, or ref"
            aria-label="Search bookings"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            style={{ color: 'var(--token-semantic-colors-text-primary)' }}
          />
        </label>
      </div>

      {isLoading && allBookings.length === 0 ? (
        <Skeleton height={320} />
      ) : filtered.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="calendar"
            title={search ? 'No matching bookings' : 'No bookings in this view'}
            description={
              search
                ? 'Try another guest name, venue, or booking reference.'
                : 'Booking requests matching this stage will appear here automatically.'
            }
          />
        </Card>
      ) : (
        <div className="min-w-0">
          <div className="min-w-0">
            <Table className="min-w-[700px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">
                    Guest
                  </TableHead>
                  <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">
                    Venue
                  </TableHead>
                  <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">
                    Stay
                  </TableHead>
                  <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">
                    Guests
                  </TableHead>
                  <TableHead className="!h-9 !px-3 !py-2 text-right text-[10px] uppercase tracking-wider">
                    Total
                  </TableHead>
                  <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">
                    Status
                  </TableHead>
                  <TableHead className="!h-9 !px-2 !py-2">
                    <span className="sr-only">Open details</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((booking) => {
                  const status = getVendorBookingDisplayStatus(booking).toUpperCase();
                  const selected = selectedBookingId === booking.id;
                  const guestName = booking.travelerName || 'Traveler';
                  const businessName =
                    booking.businessName ||
                    booking.business?.name ||
                    booking.business?.businessName ||
                    'Venue booking';

                  return (
                    <TableRow
                      key={booking.id}
                      tabIndex={0}
                      aria-label={`View booking for ${guestName}`}
                      aria-selected={selected}
                      onClick={() => setSelectedBookingId(booking.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setSelectedBookingId(booking.id);
                        }
                      }}
                      className="cursor-pointer outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-inset"
                      style={{
                        backgroundColor: selected
                          ? 'var(--token-semantic-colors-interaction-primary-soft)'
                          : undefined,
                      }}
                    >
                      <TableCell className="!px-3 !py-2.5">
                        <div className="min-w-32">
                          <p className="truncate text-xs font-semibold text-primary">{guestName}</p>
                          <p className="mt-0.5 truncate text-[10px] text-tertiary">
                            #{booking.bookingReference || booking.id.slice(-6)}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="!max-w-48 !px-3 !py-2.5">
                        <div className="truncate text-xs font-medium text-primary">{businessName}</div>
                        <div className="mt-0.5 truncate text-[10px] text-tertiary">
                          {booking.serviceName || booking.service?.serviceName || booking.bookingType || 'Reservation'}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap !px-3 !py-2.5 text-xs">
                        {formatDateRange(
                          booking.checkInDate || booking.bookingDate,
                          booking.checkOutDate,
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap !px-3 !py-2.5 text-xs">
                        {booking.guestCount ?? 1}
                      </TableCell>
                      <TableCell className="whitespace-nowrap !px-3 !py-2.5 text-right text-xs font-semibold tabular-nums">
                        {formatCurrency(
                          (booking.priceSnapshotMinor ?? 0) / 100,
                          booking.currency || 'INR',
                        )}
                      </TableCell>
                      <TableCell className="!px-3 !py-2.5">
                        <Badge variant={getStatusVariant(status)} size="sm">
                          {getStatusLabel(status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="!px-2 !py-2.5">
                        <AppIcon
                          name="chevron-right"
                          size={14}
                          color="var(--token-semantic-colors-text-tertiary)"
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <p className="px-3 pt-2 text-xs text-tertiary">
              Showing {filtered.length} {filtered.length === 1 ? 'booking' : 'bookings'}
            </p>
          </div>

          {selectedBooking ? (
            <BusinessDetailDrawer
              eyebrow="Booking details"
              title={selectedBooking.travelerName || 'Traveler'}
              subtitle={`Ref #${selectedBooking.bookingReference || selectedBooking.id.slice(-6)} · ${
                selectedBooking.businessName ||
                selectedBooking.business?.name ||
                selectedBooking.business?.businessName ||
                'Venue booking'
              }`}
              onClose={() => setSelectedBookingId(null)}
              headerActions={
                <Badge
                  variant={getStatusVariant(getVendorBookingDisplayStatus(selectedBooking).toUpperCase())}
                  size="sm"
                >
                  {getStatusLabel(getVendorBookingDisplayStatus(selectedBooking).toUpperCase())}
                </Badge>
              }
              footer={renderBookingActions(selectedBooking)}
            >
              <div className="space-y-6">
                <section
                  className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border p-5"
                  style={{
                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                    backgroundColor: 'var(--token-semantic-colors-surface-background)',
                  }}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                        color: 'var(--token-semantic-colors-interaction-primary-default)',
                      }}
                    >
                      <AppIcon name="briefcase" size={20} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-tertiary">
                        Listing
                      </p>
                      <h3 className="mt-1 text-lg font-bold text-primary">
                        {selectedBooking.businessName ||
                          selectedBooking.business?.name ||
                          selectedBooking.business?.businessName ||
                          'Venue booking'}
                      </h3>
                      <p className="mt-1 text-sm text-secondary">
                        {selectedBooking.serviceName ||
                          selectedBooking.service?.serviceName ||
                          selectedBooking.bookingType ||
                          'Reservation'}
                      </p>
                      {selectedBooking.business?.city ||
                      selectedBooking.reservation?.businessCity ||
                      selectedBooking.reservation?.businessAddress ? (
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-tertiary">
                          <AppIcon name="map-pin" size={13} />
                          {[
                            selectedBooking.reservation?.businessAddress,
                            selectedBooking.business?.city ||
                              selectedBooking.reservation?.businessCity,
                            selectedBooking.reservation?.businessCountry,
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div
                    className="min-w-40 rounded-xl border px-4 py-3 sm:min-w-48"
                    style={{
                      borderColor: 'var(--token-semantic-colors-border-subtle)',
                      backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                    }}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-tertiary">
                      Total amount
                    </p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-primary">
                      {formatCurrency(
                        (selectedBooking.priceSnapshotMinor ?? 0) / 100,
                        selectedBooking.currency || 'INR',
                      )}
                    </p>
                    {selectedBooking.paymentMode ? (
                      <p className="mt-1 text-xs text-secondary">
                        {selectedBooking.paymentMode.replace(/_/g, ' ').toLowerCase()}
                      </p>
                    ) : null}
                  </div>
                </section>

                <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
                  <div className="space-y-6">
                    <section>
                      <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-secondary">
                        Reservation
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          {
                            label: 'Reservation dates',
                            value: formatDateRange(
                              selectedBooking.checkInDate ||
                                selectedBooking.requestedDates?.checkIn ||
                                selectedBooking.bookingDate,
                              selectedBooking.checkOutDate ||
                                selectedBooking.requestedDates?.checkOut,
                            ),
                            icon: 'calendar',
                          },
                          {
                            label: 'Requested time',
                            value: formatBookingTime(selectedBooking),
                            icon: 'clock',
                          },
                          {
                            label: 'Party size',
                            value: `${selectedBooking.requestedDates?.partySize ?? selectedBooking.guestCount ?? selectedBooking.reservation?.partySize ?? 1} people`,
                            icon: 'users',
                          },
                          {
                            label: 'Quantity',
                            value: `${selectedBooking.requestedDates?.quantity ?? selectedBooking.unitsCount ?? selectedBooking.reservation?.quantity ?? selectedBooking.priceBreakdown?.unitsCount ?? 1} ${selectedBooking.requestedDates?.units || selectedBooking.priceBreakdown?.unitLabel || 'units'}`,
                            icon: 'home',
                          },
                          {
                            label: 'Booking type',
                            value: getReadableValue(selectedBooking.bookingType),
                            icon: 'tag',
                          },
                          {
                            label: 'Service type',
                            value: getReadableValue(selectedBooking.service?.serviceType),
                            icon: 'briefcase',
                          },
                          {
                            label: 'Listing category',
                            value: getReadableValue(
                              selectedBooking.businessCategory ||
                                selectedBooking.business?.category,
                            ),
                            icon: 'tag',
                          },
                          {
                            label: 'Payment',
                            value: getReadableValue(
                              selectedBooking.paymentMode ||
                                selectedBooking.reservation?.paymentMode,
                            ),
                            icon: 'credit-card',
                          },
                          {
                            label: 'Request created',
                            value: formatBookingDateTime(selectedBooking.createdAt),
                            icon: 'clock',
                          },
                          ...(selectedBooking.expiresAt
                            ? [
                                {
                                  label: 'Response deadline',
                                  value: formatBookingDateTime(selectedBooking.expiresAt),
                                  icon: 'clock',
                                },
                              ]
                            : []),
                          ...(selectedBooking.fulfillmentMode
                            ? [
                                {
                                  label: 'Fulfillment',
                                  value: getReadableValue(selectedBooking.fulfillmentMode),
                                  icon: 'check-circle',
                                },
                              ]
                            : []),
                        ].map((item) => (
                          <div
                            key={item.label}
                            className="rounded-xl border p-3"
                            style={{
                              borderColor: 'var(--token-semantic-colors-border-subtle)',
                              backgroundColor: 'var(--token-semantic-colors-surface-background)',
                            }}
                          >
                            <div className="flex items-center gap-2 text-xs text-tertiary">
                              <AppIcon name={item.icon} size={14} />
                              {item.label}
                            </div>
                            <p className="mt-2 text-sm font-semibold text-primary">{item.value}</p>
                          </div>
                        ))}
                      </div>
                      {getVendorBookingDisplayStatus(selectedBooking) === 'completed' &&
                      String(selectedBooking.status || '').toLowerCase() !== 'completed' ? (
                        <p
                          className="mt-3 rounded-lg px-3 py-2 text-xs text-secondary"
                          style={{
                            backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                          }}
                        >
                          The booking is shown as completed because its checkout date has passed.
                        </p>
                      ) : null}
                    </section>

                    {selectedBooking.reservation ? (
                      <section>
                        <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-secondary">
                          Reservation record
                        </h3>
                        <div
                          className="grid grid-cols-2 gap-3 rounded-xl border p-4"
                          style={{
                            borderColor: 'var(--token-semantic-colors-border-subtle)',
                            backgroundColor: 'var(--token-semantic-colors-surface-background)',
                          }}
                        >
                          <div>
                            <p className="text-[10px] uppercase tracking-wide text-tertiary">
                              Reservation status
                            </p>
                            <p className="mt-1 text-sm font-semibold text-primary">
                              {getReadableValue(selectedBooking.reservation.status)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase tracking-wide text-tertiary">
                              Confirmed
                            </p>
                            <p className="mt-1 text-sm font-semibold text-primary">
                              {formatBookingDateTime(
                                selectedBooking.reservation.confirmedAt ||
                                  selectedBooking.reservation.vendorConfirmedAt ||
                                  selectedBooking.confirmedAt,
                              )}
                            </p>
                          </div>
                          {selectedBooking.reservation.completedAt ||
                          selectedBooking.completedAt ? (
                            <div>
                              <p className="text-[10px] uppercase tracking-wide text-tertiary">
                                Completed
                              </p>
                              <p className="mt-1 text-sm font-semibold text-primary">
                                {formatBookingDateTime(
                                  selectedBooking.reservation.completedAt ||
                                    selectedBooking.completedAt,
                                )}
                              </p>
                            </div>
                          ) : null}
                          {selectedBooking.reservation.cancelledAt ? (
                            <div>
                              <p className="text-[10px] uppercase tracking-wide text-tertiary">
                                Cancelled
                              </p>
                              <p className="mt-1 text-sm font-semibold text-primary">
                                {formatBookingDateTime(selectedBooking.reservation.cancelledAt)}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      </section>
                    ) : null}

                    {selectedBooking.notes ||
                    selectedBooking.travelerNote ||
                    selectedBooking.requestedDates?.notes ? (
                      <section>
                        <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-secondary">
                          Traveler note
                        </h3>
                        <p
                          className="rounded-xl border p-4 text-sm leading-relaxed text-secondary"
                          style={{
                            borderColor: 'var(--token-semantic-colors-border-subtle)',
                            backgroundColor: 'var(--token-semantic-colors-surface-background)',
                          }}
                        >
                          {selectedBooking.notes ||
                            selectedBooking.travelerNote ||
                            selectedBooking.requestedDates?.notes}
                        </p>
                      </section>
                    ) : null}

                    {selectedBooking.customInputs &&
                    Object.keys(selectedBooking.customInputs).length > 0 ? (
                      <section>
                        <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-secondary">
                          Additional answers
                        </h3>
                        <dl
                          className="space-y-3 rounded-xl border p-4"
                          style={{
                            borderColor: 'var(--token-semantic-colors-border-subtle)',
                            backgroundColor: 'var(--token-semantic-colors-surface-background)',
                          }}
                        >
                          {Object.entries(selectedBooking.customInputs).map(([label, value]) => (
                            <div
                              key={label}
                              className="flex items-start justify-between gap-4 text-sm"
                            >
                              <dt className="text-secondary">{label}</dt>
                              <dd className="max-w-[65%] whitespace-pre-wrap text-right font-medium text-primary">
                                {formatDetailValue(value)}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </section>
                    ) : null}

                    {selectedBooking.vendorNote ? (
                      <section>
                        <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-secondary">
                          Your note
                        </h3>
                        <p
                          className="rounded-xl border p-4 text-sm leading-relaxed text-secondary"
                          style={{
                            borderColor: 'var(--token-semantic-colors-border-subtle)',
                            backgroundColor: 'var(--token-semantic-colors-surface-background)',
                          }}
                        >
                          {selectedBooking.vendorNote}
                        </p>
                      </section>
                    ) : null}

                    {selectedBooking.cancellationTerms ||
                    selectedBooking.reservation?.cancellationPolicySnapshot ? (
                      <section>
                        <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-secondary">
                          Cancellation policy
                        </h3>
                        <p
                          className="rounded-xl border p-4 text-sm leading-relaxed text-secondary"
                          style={{
                            borderColor: 'var(--token-semantic-colors-border-subtle)',
                            backgroundColor: 'var(--token-semantic-colors-surface-background)',
                          }}
                        >
                          {selectedBooking.cancellationTerms ||
                            selectedBooking.reservation?.cancellationPolicySnapshot}
                        </p>
                      </section>
                    ) : null}

                    {selectedBooking.rejectionReason ||
                    selectedBooking.cancellationReason ||
                    selectedBooking.reservation?.cancellationReason ||
                    selectedBooking.reason ? (
                      <section>
                        <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-secondary">
                          Status note
                        </h3>
                        <p
                          className="rounded-xl border p-4 text-sm leading-relaxed text-secondary"
                          style={{
                            borderColor: 'var(--token-semantic-colors-border-subtle)',
                            backgroundColor: 'var(--token-semantic-colors-surface-background)',
                          }}
                        >
                          {selectedBooking.rejectionReason ||
                            selectedBooking.cancellationReason ||
                            selectedBooking.reservation?.cancellationReason ||
                            selectedBooking.reason}
                        </p>
                      </section>
                    ) : null}
                  </div>

                  <aside className="space-y-6">
                    <section>
                      <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-secondary">
                        Traveler
                      </h3>
                      <div
                        className="space-y-3 rounded-xl border p-4"
                        style={{
                          borderColor: 'var(--token-semantic-colors-border-subtle)',
                          backgroundColor: 'var(--token-semantic-colors-surface-background)',
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                            style={{
                              backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                              color: 'var(--token-semantic-colors-interaction-primary-default)',
                            }}
                          >
                            {getInitials(selectedBooking.travelerName || 'Traveler')}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-primary">
                              {selectedBooking.travelerName || 'Traveler'}
                            </p>
                            <p className="mt-0.5 text-[11px] text-tertiary">Booking contact</p>
                          </div>
                        </div>
                        {selectedBooking.travelerEmail ? (
                          <a
                            href={`mailto:${selectedBooking.travelerEmail}`}
                            className="flex items-center gap-2 break-all text-sm text-secondary hover:underline"
                          >
                            <AppIcon name="mail" size={15} />
                            {selectedBooking.travelerEmail}
                          </a>
                        ) : null}
                        {selectedBooking.travelerPhone ? (
                          <a
                            href={`tel:${selectedBooking.travelerPhone}`}
                            className="flex items-center gap-2 text-sm text-secondary hover:underline"
                          >
                            <AppIcon name="phone" size={15} />
                            {selectedBooking.travelerPhone}
                          </a>
                        ) : null}
                        {!selectedBooking.travelerEmail && !selectedBooking.travelerPhone ? (
                          <p className="text-xs text-tertiary">
                            Contact details are not available for this booking.
                          </p>
                        ) : null}
                      </div>
                    </section>

                    {breakdown ? (
                      <section>
                        <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-secondary">
                          Price details
                        </h3>
                        <div
                          className="space-y-2 rounded-xl border p-4"
                          style={{
                            borderColor: 'var(--token-semantic-colors-border-subtle)',
                            backgroundColor: 'var(--token-semantic-colors-surface-background)',
                          }}
                        >
                          {priceBreakdownRows.map((line) => (
                            <div
                              key={line.label}
                              className="flex items-center justify-between gap-3 text-xs text-secondary"
                            >
                              <span>{line.label}</span>
                              <span className="text-right tabular-nums">{line.value}</span>
                            </div>
                          ))}
                          {breakdown.sacHsnCode ? (
                            <div className="flex items-center justify-between gap-3 text-xs text-secondary">
                              <span>SAC / HSN code</span>
                              <span>{breakdown.sacHsnCode}</span>
                            </div>
                          ) : null}
                          <div
                            className="flex items-center justify-between gap-3 border-t pt-3 text-sm font-bold text-primary"
                            style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
                          >
                            <span>Total</span>
                            <span className="tabular-nums">
                              {formatCurrency(
                                breakdown.totalMinor / 100,
                                breakdownCurrency,
                              )}
                            </span>
                          </div>
                        </div>
                      </section>
                    ) : null}

                    <details
                      className="rounded-xl border"
                      style={{
                        borderColor: 'var(--token-semantic-colors-border-subtle)',
                        backgroundColor: 'var(--token-semantic-colors-surface-background)',
                      }}
                    >
                      <summary className="cursor-pointer px-4 py-3 text-xs font-semibold text-secondary">
                        Technical references
                      </summary>
                      <dl className="space-y-3 border-t px-4 py-3" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                        {technicalReferences
                          .filter(([, value]) => Boolean(value))
                          .map(([label, value]) => (
                            <div key={label}>
                              <dt className="text-[10px] uppercase tracking-wide text-tertiary">
                                {label}
                              </dt>
                              <dd className="mt-1 break-all font-mono text-[11px] text-secondary">
                                {value}
                              </dd>
                            </div>
                          ))}
                      </dl>
                    </details>

                    {bookingActivity.length ? (
                      <section>
                        <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-secondary">
                          Activity
                        </h3>
                        <ol className="space-y-3 border-l pl-4" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                          {bookingActivity.map((entry, index) => (
                            <li key={`${entry.source}-${entry.status}-${entry.timestamp}-${index}`}>
                              <p className="text-xs font-semibold text-primary">
                                {entry.source} · {getStatusLabel(entry.status)}
                              </p>
                              <p className="mt-0.5 text-[11px] text-tertiary">
                                {formatBookingDateTime(entry.timestamp)} · {entry.actor}
                              </p>
                              {entry.reason ? (
                                <p className="mt-1 text-xs text-secondary">{entry.reason}</p>
                              ) : null}
                            </li>
                          ))}
                        </ol>
                      </section>
                    ) : null}
                  </aside>
                </div>
              </div>
            </BusinessDetailDrawer>
          ) : null}
        </div>
      )}

      <Modal
        isOpen={Boolean(declineRequestId)}
        onClose={() => setDeclineRequestId(null)}
        title="Decline Booking Request"
        description="Share an optional note explaining why this request cannot be accommodated."
      >
        <form onSubmit={handleConfirmDecline} className="space-y-4">
          <Input
            label="Reason (Optional)"
            placeholder="e.g. Room maintenance on requested dates"
            value={declineReason}
            onChangeText={setDeclineReason}
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeclineRequestId(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              isLoading={updateStatus.isPending}
            >
              Confirm Decline
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
