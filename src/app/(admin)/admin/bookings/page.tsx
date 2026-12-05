'use client';

import React, { useEffect, useState } from 'react';
import { adminApi } from '@/api/admin';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/design-system/components/Table';
import { Badge } from '@/design-system/components/Badge';
import { Card } from '@/design-system/components/Card';
import { BusinessDetailDrawer } from '@/features/vendor/BusinessDetailDrawer';
import type { BookingRequest } from '@/types/api';

type BookingFilter = 'ALL' | 'ACCEPTED' | 'REQUESTED' | 'DECLINED';

function normalizeStatus(status: BookingRequest['status']): 'ACCEPTED' | 'REQUESTED' | 'DECLINED' {
  const normalized = String(status).toUpperCase();
  if (normalized === 'ACCEPTED' || normalized === 'CONFIRMED' || normalized === 'COMPLETED') {
    return 'ACCEPTED';
  }
  if (normalized === 'DECLINED' || normalized === 'REJECTED' || normalized === 'CANCELLED') {
    return 'DECLINED';
  }
  return 'REQUESTED';
}

function statusLabel(status: string): string {
  return String(status).replaceAll('_', ' ').toUpperCase();
}

function getBookingDate(booking: BookingRequest): string | null {
  const value =
    booking.bookingDate ||
    booking.checkInDate ||
    booking.requestedDates?.checkIn ||
    booking.requestedDates?.date ||
    booking.startAt ||
    null;
  return value && !Number.isNaN(new Date(value).getTime()) ? value : null;
}

function formatDate(value?: string | null): string {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Date unavailable';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatPrice(booking: BookingRequest): string {
  const minor = Number(booking.priceSnapshotMinor || 0);
  const currency = booking.currency || 'INR';
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(minor / 100);
  } catch {
    return `${currency} ${(minor / 100).toLocaleString('en-IN')}`;
  }
}

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<BookingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<BookingFilter>('ALL');
  const [search, setSearch] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<BookingRequest | null>(null);

  useEffect(() => {
    let active = true;
    const fetchBookings = async () => {
      try {
        const res = await adminApi.getBookingQueue(1, 100);
        if (!active) return;
        setBookings(Array.isArray(res?.data) ? res.data : []);
      } catch (e) {
        console.error(e);
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchBookings();
    return () => {
      active = false;
    };
  }, []);

  const filteredBookings = bookings.filter(booking => {
    const matchesStatus = filter === 'ALL' || normalizeStatus(booking.status) === filter;
    const searchText = [
      booking.bookingReference,
      booking.id,
      booking.business?.name,
      booking.business?.businessName,
      booking.businessName,
      booking.service?.serviceName,
      booking.serviceName,
      booking.bookingType,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return matchesStatus && searchText.includes(search.trim().toLowerCase());
  });

  const countByFilter = (target: BookingFilter) =>
    target === 'ALL' ? bookings.length : bookings.filter(b => normalizeStatus(b.status) === target).length;

  return (
    <div className="mx-auto flex h-full min-h-0 max-w-[1600px] flex-col overflow-hidden p-4 sm:p-6 lg:p-8">
      <header className="mb-5 flex shrink-0 flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-secondary">
            Platform operations / reservations
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">
            Booking inquiries
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-secondary">
            Review reservation requests, booking details, and host decisions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <div className="rounded-xl border border-default bg-surface-raised px-3 py-2">
            <span className="text-secondary">Total bookings</span>
            <span className="ml-2 font-bold text-primary">{bookings.length}</span>
          </div>
          <div className="rounded-xl border border-default bg-surface-raised px-3 py-2">
            <span className="text-secondary">Pending review</span>
            <span className="ml-2 font-bold text-primary">{countByFilter('REQUESTED')}</span>
          </div>
        </div>
      </header>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex shrink-0 flex-col gap-3 border-b border-default p-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex h-10 w-full max-w-sm items-center gap-2 rounded-lg border border-default bg-surface-raised px-3 text-secondary focus-within:border-focus">
            <span aria-hidden="true" className="text-base">⌕</span>
            <input
              type="search"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search reference, business, service..."
              aria-label="Search bookings"
              className="min-w-0 flex-1 bg-transparent text-sm text-primary outline-none placeholder:text-secondary"
            />
          </label>

          <div className="flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-default bg-surface-sunken p-1">
            {(['ALL', 'ACCEPTED', 'REQUESTED', 'DECLINED'] as const).map(tab => {
              const label =
                tab === 'ALL'
                  ? 'All'
                  : tab === 'ACCEPTED'
                    ? 'Confirmed'
                    : tab === 'REQUESTED'
                      ? 'Pending'
                      : 'Declined';
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  aria-pressed={filter === tab}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    filter === tab
                      ? 'bg-surface-raised text-primary shadow-sm'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  {label}<span className="ml-1.5 text-secondary">{countByFilter(tab)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between px-4 py-3">
          <p className="text-xs text-secondary">
            {loading
              ? 'Loading bookings...'
              : `Showing ${filteredBookings.length} of ${bookings.length} bookings`}
          </p>
          <p className="hidden text-xs text-secondary sm:block">Select a row’s details to inspect the full request</p>
        </div>

        <Table
          className="min-w-[980px]"
          containerClassName="min-h-0 flex-1 overflow-y-auto"
        >
          <TableHeader>
            <TableRow className="bg-surface-sunken">
              <TableHead className="sticky top-0 z-10 bg-surface-sunken text-[10px] uppercase tracking-wider">Booking</TableHead>
              <TableHead className="sticky top-0 z-10 bg-surface-sunken text-[10px] uppercase tracking-wider">Business / service</TableHead>
              <TableHead className="sticky top-0 z-10 bg-surface-sunken text-[10px] uppercase tracking-wider">Schedule</TableHead>
              <TableHead className="sticky top-0 z-10 bg-surface-sunken text-[10px] uppercase tracking-wider">Value</TableHead>
              <TableHead className="sticky top-0 z-10 bg-surface-sunken text-[10px] uppercase tracking-wider">Status</TableHead>
              <TableHead className="sticky top-0 z-10 bg-surface-sunken text-right text-[10px] uppercase tracking-wider">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-48 text-center text-sm text-secondary">
                  Loading booking queue…
                </TableCell>
              </TableRow>
            ) : filteredBookings.map(booking => (
              <TableRow key={booking.id} className="group hover:bg-surface-sunken/70">
                <TableCell className="py-3">
                  <div className="font-mono text-xs font-bold text-primary">{booking.bookingReference}</div>
                  <div className="mt-1 max-w-40 truncate font-mono text-[10px] text-secondary">{booking.id}</div>
                </TableCell>
                <TableCell className="py-3">
                  <div className="max-w-64 truncate text-sm font-semibold text-primary">
                    {booking.business?.name ||
                      booking.business?.businessName ||
                      booking.businessName ||
                      `Business ${booking.businessId.slice(0, 8)}`}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-secondary">
                    <span>{booking.service?.serviceName || booking.serviceName || (booking.serviceId ? `Service ${booking.serviceId.slice(0, 8)}` : 'Service unavailable')}</span>
                    {booking.bookingType && <Badge variant="outline" size="sm">{booking.bookingType}</Badge>}
                  </div>
                </TableCell>
                <TableCell className="py-3 text-xs">
                  <div className="font-medium text-primary">{formatDate(getBookingDate(booking))}</div>
                  {(booking.checkOutDate || booking.requestedDates?.checkOut || booking.endAt) && (
                    <div className="mt-1 text-secondary">Until {formatDate(booking.checkOutDate || booking.requestedDates?.checkOut || booking.endAt)}</div>
                  )}
                  {(booking.requestedDates?.partySize || booking.guestCount) && (
                    <div className="mt-1 text-secondary">{booking.requestedDates?.partySize || booking.guestCount} guests</div>
                  )}
                </TableCell>
                <TableCell className="py-3">
                  <div className="text-sm font-bold text-primary">{formatPrice(booking)}</div>
                  {booking.paymentMode && (
                    <div className="mt-1 text-[10px] text-secondary">{booking.paymentMode.replaceAll('_', ' ')}</div>
                  )}
                </TableCell>
                <TableCell className="py-3">
                  <Badge
                    variant={
                      normalizeStatus(booking.status) === 'ACCEPTED'
                        ? 'success'
                        : normalizeStatus(booking.status) === 'DECLINED'
                          ? 'danger'
                          : 'warning'
                    }
                    size="sm"
                  >
                    {statusLabel(booking.status)}
                  </Badge>
                  {(booking.rejectionReason || booking.reason || booking.cancellationReason) && (
                    <p className="mt-1 max-w-48 truncate text-[11px] text-secondary">
                      {booking.rejectionReason || booking.reason || booking.cancellationReason}
                    </p>
                  )}
                </TableCell>
                <TableCell className="py-3 text-right">
                  <button
                    type="button"
                    onClick={() => setSelectedBooking(booking)}
                    className="rounded-md border border-default px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-surface-sunken focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
                    aria-label={`View details for booking ${booking.bookingReference}`}
                  >
                    View details
                  </button>
                </TableCell>
              </TableRow>
            ))}
            {!loading && filteredBookings.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="h-48 text-center text-sm text-secondary">
                  {search ? 'No bookings match your search.' : 'No booking inquiries match this status.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {selectedBooking && (
        <BusinessDetailDrawer
          eyebrow="Booking details"
          title={selectedBooking.bookingReference}
          subtitle={selectedBooking.business?.name || selectedBooking.business?.businessName || selectedBooking.businessName || `Business ${selectedBooking.businessId.slice(0, 8)}`}
          onClose={() => setSelectedBooking(null)}
        >
          <div className="space-y-6">
            <section className="rounded-xl border border-default bg-surface-sunken p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-secondary">Booking status</p>
                  <div className="mt-2">
                    <Badge
                      variant={
                        normalizeStatus(selectedBooking.status) === 'ACCEPTED'
                          ? 'success'
                          : normalizeStatus(selectedBooking.status) === 'DECLINED'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {statusLabel(selectedBooking.status)}
                    </Badge>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-secondary">Price snapshot</p>
                  <p className="mt-1 text-xl font-bold text-primary">{formatPrice(selectedBooking)}</p>
                </div>
              </div>
            </section>

            <section>
              <h3 className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-secondary">Reservation</h3>
              <dl className="grid gap-3 sm:grid-cols-2">
                {[
                  ['Booking type', selectedBooking.bookingType || 'Not specified'],
                  ['Service', selectedBooking.service?.serviceName || selectedBooking.serviceName || selectedBooking.serviceId || 'Not specified'],
                  ['Check-in', formatDate(getBookingDate(selectedBooking))],
                  ['Check-out', formatDate(selectedBooking.checkOutDate || selectedBooking.requestedDates?.checkOut || selectedBooking.endAt || null)],
                  ['Guests', selectedBooking.requestedDates?.partySize || selectedBooking.guestCount || 'Not specified'],
                  ['Units', selectedBooking.requestedDates?.unitsCount || selectedBooking.unitsCount || selectedBooking.requestedDates?.quantity || 'Not specified'],
                  ['Payment mode', selectedBooking.paymentMode?.replaceAll('_', ' ') || 'Not specified'],
                  ['Region', selectedBooking.regionCode || 'Not specified'],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-default p-3">
                    <dt className="text-xs text-secondary">{label}</dt>
                    <dd className="mt-1 break-words text-sm font-medium text-primary">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {(selectedBooking.requestedDates?.notes || selectedBooking.notes || selectedBooking.travelerNote || selectedBooking.vendorNote || selectedBooking.rejectionReason || selectedBooking.cancellationReason) && (
              <section>
                <h3 className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-secondary">Notes</h3>
                <div className="space-y-2">
                  {[selectedBooking.requestedDates?.notes, selectedBooking.notes, selectedBooking.travelerNote, selectedBooking.vendorNote, selectedBooking.rejectionReason, selectedBooking.cancellationReason]
                    .filter((note): note is string => Boolean(note))
                    .map((note, index) => (
                      <p key={`${index}-${note}`} className="rounded-lg border border-default bg-surface-sunken p-3 text-sm text-primary">{note}</p>
                    ))}
                </div>
              </section>
            )}

            <section>
              <h3 className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-secondary">Status history</h3>
              {selectedBooking.statusHistory?.length ? (
                <ol className="space-y-3">
                  {selectedBooking.statusHistory.map((entry, index) => (
                    <li key={`${entry.timestamp}-${index}`} className="flex gap-3">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                      <div>
                        <p className="text-sm font-semibold text-primary">{statusLabel(entry.status)} <span className="font-normal text-secondary">by {entry.actor}</span></p>
                        <p className="mt-0.5 text-xs text-secondary">{formatDate(entry.timestamp)}{entry.reason ? ` · ${entry.reason}` : ''}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-secondary">No status history is available.</p>
              )}
            </section>
          </div>
        </BusinessDetailDrawer>
      )}
    </div>
  );
}
