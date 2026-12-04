'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useAllVendorBookingRequests,
  useUpdateBookingRequestStatus,
} from '@/hooks/useLocal';
import { formatCurrency, formatDate, formatDateRange } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { BookingRequest } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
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

export default function VendorBookingsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<BookingInboxTab>('NEW');
  const [search, setSearch] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);

  const { data: allBookings = [], isLoading, refetch } = useAllVendorBookingRequests({
    enabled: true,
  });
  const updateStatus = useUpdateBookingRequestStatus();

  const counts = useMemo(() => {
    return allBookings.reduce(
      (result, booking) => {
        const status = String(booking.status || '').toUpperCase();
        if (status === 'REQUESTED' || status === 'PENDING') result.new += 1;
        else if (status === 'ACCEPTED' || status === 'CONFIRMED') result.upcoming += 1;
        else result.past += 1;
        return result;
      },
      { new: 0, upcoming: 0, past: 0 },
    );
  }, [allBookings]);

  const filtered = useMemo<BookingRequest[]>(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return allBookings.filter((booking) => {
      const status = String(booking.status || '').toUpperCase();
      const matchesTab =
        tab === 'NEW'
          ? status === 'REQUESTED' || status === 'PENDING'
          : tab === 'ACCEPTED'
            ? status === 'ACCEPTED' || status === 'CONFIRMED'
            : ['COMPLETED', 'CANCELLED', 'DECLINED', 'EXPIRED'].includes(status);
      if (!matchesTab) return false;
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
  }, [allBookings, search, tab]);

  const selectedBooking = filtered.find((booking) => booking.id === selectedBookingId);

  useEffect(() => {
    if (!selectedBooking) return;
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedBookingId(null);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedBooking]);

  const handleAction = (requestId: string, status: 'ACCEPTED' | 'DECLINED') => {
    if (status === 'DECLINED') {
      showConfirmDialog({
        title: 'Decline Booking Request?',
        message: 'The traveler will be notified that their request was declined.',
        confirmLabel: 'Decline',
        destructive: true,
        onConfirm: () => {
          updateStatus.mutate(
            { requestId, status: 'DECLINED' },
            {
              onSuccess: () => {
                showToast.info('Declined', 'Booking request declined.');
                setSelectedBookingId(null);
                void refetch();
              },
            },
          );
        },
      });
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

  const renderBookingActions = (booking: BookingRequest) => {
    const status = String(booking.status || 'REQUESTED').toUpperCase();
    const isPending = status === 'REQUESTED' || status === 'PENDING';

    return (
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/vendor/businesses/${booking.businessId}`)}
        >
          Manage venue
        </Button>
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
            { key: 'PAST', label: `Completed · ${counts.past}` },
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
        <div
          className={
            selectedBooking
              ? 'grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(350px,400px)]'
              : 'block'
          }
        >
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
                  const status = String(booking.status || 'REQUESTED').toUpperCase();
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
            <div
              className="fixed inset-0 xl:static xl:col-start-2 xl:row-start-1"
              style={{ zIndex: 'var(--token-semantic-z-index-modal)' }}
            >
              <button
                type="button"
                aria-label="Close booking details"
                onClick={() => setSelectedBookingId(null)}
                className="absolute inset-0 cursor-default bg-black/50 backdrop-blur-sm xl:hidden"
              />
              <aside
                role="dialog"
                aria-modal="true"
                aria-labelledby="booking-preview-title"
                className="absolute inset-y-0 right-0 flex w-full max-w-lg flex-col border-l shadow-2xl xl:sticky xl:top-4 xl:h-[calc(100dvh-20rem)] xl:max-h-[680px] xl:w-full xl:max-w-none xl:rounded-2xl xl:border xl:shadow-lg"
                style={{
                  backgroundColor: 'var(--token-semantic-colors-surface-background)',
                  borderColor: 'var(--token-semantic-colors-border-default)',
                }}
              >
                <div
                  className="flex items-start justify-between gap-4 border-b p-4"
                  style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-tertiary">
                      Booking preview
                    </p>
                    <h2 id="booking-preview-title" className="mt-1 truncate text-lg font-bold text-primary">
                      {selectedBooking.travelerName || 'Traveler'}
                    </h2>
                    <p className="mt-1 text-xs text-secondary">
                      Ref #{selectedBooking.bookingReference || selectedBooking.id.slice(-6)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge
                      variant={getStatusVariant(String(selectedBooking.status || '').toUpperCase())}
                      size="sm"
                    >
                      {getStatusLabel(String(selectedBooking.status || 'REQUESTED').toUpperCase())}
                    </Badge>
                    <button
                      type="button"
                      aria-label="Close details"
                      onClick={() => setSelectedBookingId(null)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border cursor-pointer"
                      style={{
                        borderColor: 'var(--token-semantic-colors-border-default)',
                        color: 'var(--token-semantic-colors-text-secondary)',
                      }}
                    >
                      <AppIcon name="x" size={16} />
                    </button>
                  </div>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto p-4">
                  <section
                    className="rounded-xl border p-3"
                    style={{
                      borderColor: 'var(--token-semantic-colors-border-subtle)',
                      backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                    }}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-tertiary">Venue</p>
                    <p className="mt-1 text-sm font-bold text-primary">
                      {selectedBooking.businessName ||
                        selectedBooking.business?.name ||
                        selectedBooking.business?.businessName ||
                        'Venue booking'}
                    </p>
                    {selectedBooking.business?.city ? (
                      <p className="mt-1 flex items-center gap-1 text-xs text-secondary">
                        <AppIcon name="map-pin" size={13} />
                        {selectedBooking.business.city}
                      </p>
                    ) : null}
                    <p className="mt-1.5 text-xs text-secondary">
                      {selectedBooking.serviceName ||
                        selectedBooking.service?.serviceName ||
                        selectedBooking.bookingType ||
                        'Reservation'}
                    </p>
                  </section>

                  <section>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-secondary">
                      Stay details
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        {
                          label: 'Dates',
                          value: formatDateRange(
                            selectedBooking.checkInDate || selectedBooking.bookingDate,
                            selectedBooking.checkOutDate,
                          ),
                          icon: 'calendar',
                        },
                        {
                          label: 'Guests',
                          value: `${selectedBooking.guestCount ?? 1} guests`,
                          icon: 'users',
                        },
                        { label: 'Units', value: String(selectedBooking.unitsCount ?? 1), icon: 'home' },
                        {
                          label: 'Requested',
                          value: formatDate(selectedBooking.createdAt),
                          icon: 'clock',
                        },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-lg border p-2.5"
                          style={{
                            borderColor: 'var(--token-semantic-colors-border-subtle)',
                            backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                          }}
                        >
                          <div className="flex items-center gap-1.5 text-[10px] text-tertiary">
                            <AppIcon name={item.icon} size={12} />
                            {item.label}
                          </div>
                          <p className="mt-1.5 text-xs font-semibold text-primary">{item.value}</p>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-secondary">
                      Traveler
                    </h3>
                    <div
                      className="space-y-1.5 rounded-lg border p-3"
                      style={{
                        borderColor: 'var(--token-semantic-colors-border-subtle)',
                        backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                      }}
                    >
                      <p className="text-sm font-semibold text-primary">
                        {selectedBooking.travelerName || 'Traveler'}
                      </p>
                      {selectedBooking.travelerEmail ? (
                        <a
                          href={`mailto:${selectedBooking.travelerEmail}`}
                          className="flex items-center gap-2 text-xs text-secondary hover:underline"
                        >
                          <AppIcon name="mail" size={13} />
                          {selectedBooking.travelerEmail}
                        </a>
                      ) : null}
                      {selectedBooking.travelerPhone ? (
                        <a
                          href={`tel:${selectedBooking.travelerPhone}`}
                          className="flex items-center gap-2 text-xs text-secondary hover:underline"
                        >
                          <AppIcon name="phone" size={13} />
                          {selectedBooking.travelerPhone}
                        </a>
                      ) : null}
                    </div>
                  </section>

                  {selectedBooking.notes || selectedBooking.travelerNote ? (
                    <section>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-secondary">
                        Guest note
                      </h3>
                      <p
                        className="rounded-lg border p-3 text-xs leading-relaxed text-secondary"
                        style={{
                          borderColor: 'var(--token-semantic-colors-border-subtle)',
                          backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                        }}
                      >
                        {selectedBooking.notes || selectedBooking.travelerNote}
                      </p>
                    </section>
                  ) : null}

                  <section
                    className="rounded-xl border p-3"
                    style={{
                      borderColor: 'var(--token-semantic-colors-border-subtle)',
                      backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-secondary">Booking total</span>
                      <span className="text-base font-bold tabular-nums text-primary">
                        {formatCurrency(
                          (selectedBooking.priceSnapshotMinor ?? 0) / 100,
                          selectedBooking.currency || 'INR',
                        )}
                      </span>
                    </div>
                    {selectedBooking.paymentMode ? (
                      <p className="mt-1.5 text-[10px] text-tertiary">
                        Payment: {selectedBooking.paymentMode.replace(/_/g, ' ').toLowerCase()}
                      </p>
                    ) : null}
                  </section>
                </div>

                <div
                  className="border-t p-3"
                  style={{
                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                    backgroundColor: 'var(--token-semantic-colors-surface-raised)',
                  }}
                >
                  <div className="flex flex-wrap justify-end gap-2">
                    {renderBookingActions(selectedBooking)}
                  </div>
                </div>
              </aside>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
