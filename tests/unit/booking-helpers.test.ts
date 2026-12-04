import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyVendorInboxBookings,
  getVendorBookingDisplayStatus,
  hasBookingEnded,
} from '../../src/lib/bookingHelpers.ts';
import type { BookingRequest } from '../../src/types/local.types.ts';

function createBooking(overrides: Partial<BookingRequest> = {}): BookingRequest {
  return {
    id: 'booking-1',
    bookingReference: 'WK-123',
    businessId: 'business-1',
    travelerHash: 'traveler-1',
    status: 'ACCEPTED',
    priceSnapshotMinor: 250000,
    currency: 'INR',
    bookingDate: '2026-11-28',
    createdAt: '2026-11-20T10:00:00.000Z',
    ...overrides,
  };
}

test('accepted bookings past their checkout date display and classify as completed', () => {
  const now = new Date(2026, 11, 3, 12);
  const booking = createBooking({ checkOutDate: '2026-11-29' });

  assert.equal(hasBookingEnded(booking, now), true);
  assert.equal(getVendorBookingDisplayStatus(booking, now), 'completed');
  assert.deepEqual(classifyVendorInboxBookings([booking], 'upcoming', now), []);
  assert.deepEqual(classifyVendorInboxBookings([booking], 'past', now), [booking]);
});

test('checkout date today remains upcoming for the whole local calendar day', () => {
  const now = new Date(2026, 11, 3, 12);
  const booking = createBooking({ checkOutDate: '2026-12-03' });

  assert.equal(hasBookingEnded(booking, now), false);
  assert.equal(getVendorBookingDisplayStatus(booking, now), 'accepted');
  assert.deepEqual(classifyVendorInboxBookings([booking], 'upcoming', now), [booking]);
});

test('completed timestamp is respected when a booking has an explicit end time', () => {
  const now = new Date(2026, 11, 3, 12);
  const booking = createBooking({ endAt: '2026-12-03T11:00:00' });

  assert.equal(hasBookingEnded(booking, now), true);
  assert.equal(getVendorBookingDisplayStatus(booking, now), 'completed');
});
