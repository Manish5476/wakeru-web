import type {
  BookingRequest,
  BookingStatusHistoryEntry,
} from '@/types/local.types';

export interface TimelineStepItem {
  key: string;
  label: string;
  subtitle: string;
  state: 'completed' | 'current' | 'upcoming' | 'terminated';
  timestamp?: string;
}

export type VendorInboxFilterGroup =
  | 'new'
  | 'accepted'
  | 'upcoming'
  | 'completed'
  | 'cancelled'
  | 'past';

export type VendorStatusActionInput =
  | 'ACCEPTED'
  | 'CONFIRMED'
  | 'DECLINED'
  | 'REJECTED'
  | 'COMPLETED'
  | 'CANCELLED';

const CANONICAL_STEPS = [
  {
    key: 'pending',
    label: 'Request Sent',
    subtitle: 'Waiting for host response',
  },
  {
    key: 'accepted',
    label: 'Host Accepted',
    subtitle: 'Dates locked in availability calendar',
  },
  {
    key: 'confirmed',
    label: 'Confirmed',
    subtitle: 'Voucher ready for check-in',
  },
  {
    key: 'completed',
    label: 'Completed',
    subtitle: 'Completed • Ready for verified review',
  },
] as const;

export function normalizeBookingStatusKey(raw?: string | null): string {
  const s = String(raw || 'pending')
    .trim()
    .toLowerCase();
  if (s === 'requested') return 'pending';
  if (s === 'rejected') return 'declined';
  if (s === 'canceled') return 'cancelled';
  return s || 'pending';
}

export function getBookingTimelineSteps(
  status?: string | null,
  statusHistory?: BookingStatusHistoryEntry[] | null,
  createdAt?: string | null,
  reason?: string | null,
): TimelineStepItem[] {
  const current = normalizeBookingStatusKey(status);
  const historyMap = new Map<string, BookingStatusHistoryEntry>();
  if (Array.isArray(statusHistory)) {
    statusHistory.forEach((entry) => {
      const k = normalizeBookingStatusKey(entry.status);
      historyMap.set(k, entry);
    });
  }

  const isTerminalInterruption =
    current === 'declined' || current === 'expired' || current === 'cancelled';

  if (isTerminalInterruption) {
    const reachedAccepted = historyMap.has('accepted');
    const reachedConfirmed = historyMap.has('confirmed');
    const steps: TimelineStepItem[] = [
      {
        key: 'pending',
        label: 'Request Sent',
        subtitle: 'Submitted to host',
        state: 'completed',
        timestamp:
          historyMap.get('pending')?.timestamp || createdAt || undefined,
      },
    ];

    if (reachedAccepted) {
      steps.push({
        key: 'accepted',
        label: 'Host Accepted',
        subtitle: 'Dates were locked by host',
        state: 'completed',
        timestamp: historyMap.get('accepted')?.timestamp,
      });
    }
    if (reachedConfirmed) {
      steps.push({
        key: 'confirmed',
        label: 'Confirmed',
        subtitle: 'Booking was confirmed',
        state: 'completed',
        timestamp: historyMap.get('confirmed')?.timestamp,
      });
    }

    const terminalEntry = historyMap.get(current);
    const terminalLabel =
      current === 'declined'
        ? 'Declined by Host'
        : current === 'expired'
          ? 'Expired (No Response)'
          : 'Cancelled';
    const terminalSubtitle =
      terminalEntry?.reason ||
      reason ||
      (current === 'expired'
        ? 'Host did not respond within the response window'
        : current === 'declined'
          ? 'Host could not accommodate these dates'
          : 'Reservation was cancelled');

    steps.push({
      key: current,
      label: terminalLabel,
      subtitle: terminalSubtitle,
      state: 'terminated',
      timestamp: terminalEntry?.timestamp,
    });
    return steps;
  }

  const activeOrder = ['pending', 'accepted', 'confirmed', 'completed'];
  const currentIndex = Math.max(0, activeOrder.indexOf(current));

  return CANONICAL_STEPS.map((step, index) => {
    const entry = historyMap.get(step.key);
    let state: TimelineStepItem['state'] = 'upcoming';
    if (
      index < currentIndex ||
      (index === currentIndex && current === 'completed')
    ) {
      state = 'completed';
    } else if (index === currentIndex) {
      state = 'current';
    }

    return {
      key: step.key,
      label: step.label,
      subtitle: entry?.reason || step.subtitle,
      state,
      timestamp:
        entry?.timestamp ||
        (step.key === 'pending' ? createdAt || undefined : undefined),
    };
  });
}

export function classifyVendorInboxBookings(
  bookings: BookingRequest[],
  group: VendorInboxFilterGroup,
  now: Date = new Date(),
): BookingRequest[] {
  const startOfToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  ).getTime();

  return bookings.filter((b) => {
    if (!b) return false;
    const status = normalizeBookingStatusKey(b.status);
    const startRaw = b.startAt || b.checkInDate || b.requestedDates?.checkIn;
    const endRaw = b.endAt || b.checkOutDate || b.requestedDates?.checkOut;
    const startMs = startRaw ? new Date(startRaw).getTime() : NaN;
    const endMs = endRaw ? new Date(endRaw).getTime() : NaN;

    if (group === 'new') {
      return status === 'pending';
    }
    if (group === 'accepted') {
      return status === 'accepted' || status === 'confirmed';
    }
    if (group === 'upcoming') {
      if (status !== 'accepted' && status !== 'confirmed') return false;
      return (
        Number.isNaN(startMs) ||
        startMs >= startOfToday ||
        (!Number.isNaN(endMs) && endMs >= startOfToday)
      );
    }
    if (group === 'completed') {
      return status === 'completed';
    }
    if (group === 'cancelled') {
      return (
        status === 'declined' || status === 'expired' || status === 'cancelled'
      );
    }
    if (
      status === 'completed' ||
      status === 'declined' ||
      status === 'expired' ||
      status === 'cancelled'
    ) {
      return true;
    }
    if (
      (status === 'accepted' || status === 'confirmed') &&
      !Number.isNaN(endMs) &&
      endMs < now.getTime()
    ) {
      return true;
    }
    return false;
  });
}

export function buildVendorStatusUpdatePayload(
  status: VendorStatusActionInput,
  reason?: string,
) {
  const upper = status.toUpperCase();
  const action =
    upper === 'ACCEPTED'
      ? 'accept'
      : upper === 'CONFIRMED'
        ? 'confirm'
        : upper === 'COMPLETED'
          ? 'complete'
          : upper === 'CANCELLED'
            ? 'cancel'
            : 'decline';

  return {
    action,
    status: upper === 'REJECTED' ? 'DECLINED' : upper,
    vendorNote: reason,
    reason,
  };
}

export function toOptimisticBookingStatus(
  status: VendorStatusActionInput,
): string {
  const upper = status.toUpperCase();
  if (upper === 'ACCEPTED') return 'accepted';
  if (upper === 'CONFIRMED') return 'confirmed';
  if (upper === 'COMPLETED') return 'completed';
  if (upper === 'CANCELLED') return 'cancelled';
  return 'declined';
}

export function applyOptimisticBookingStatusUpdate<
  T extends Partial<BookingRequest> & { _id?: string },
>(
  existing: T[] | { data?: T[]; requests?: T[] } | unknown,
  requestId: string,
  nextStatus: VendorStatusActionInput,
  reason?: string,
): unknown {
  const mappedStatus = toOptimisticBookingStatus(
    nextStatus,
  ) as BookingRequest['status'];
  const patchList = (items: T[]): T[] =>
    items.map((item) => {
      const id = item?.id || item?._id;
      if (id !== requestId) return item;
      return {
        ...item,
        status: mappedStatus,
        ...(reason ? { vendorNote: reason } : {}),
      };
    });

  if (Array.isArray(existing)) {
    return patchList(existing as T[]);
  }
  if (existing && typeof existing === 'object') {
    const obj = existing as { data?: T[]; requests?: T[] };
    if (Array.isArray(obj.data)) {
      return { ...obj, data: patchList(obj.data) };
    }
    if (Array.isArray(obj.requests)) {
      return { ...obj, requests: patchList(obj.requests) };
    }
  }
  return existing;
}
