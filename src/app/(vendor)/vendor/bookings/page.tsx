'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useAllVendorBookingRequests,
  useUpdateBookingRequestStatus,
} from '@/hooks/useLocal';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { BookingRequest } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type BookingInboxTab = 'NEW' | 'ACCEPTED' | 'PAST';

export default function VendorBookingsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<BookingInboxTab>('NEW');

  const { data: allBookings = [], isLoading, refetch } = useAllVendorBookingRequests({
    enabled: true,
  });
  const updateStatus = useUpdateBookingRequestStatus();

  const filtered = useMemo<BookingRequest[]>(() => {
    return allBookings.filter((b) => {
      const st = String(b.status || '').toUpperCase();
      if (tab === 'NEW') return st === 'REQUESTED' || st === 'PENDING';
      if (tab === 'ACCEPTED') return st === 'ACCEPTED' || st === 'CONFIRMED';
      return st === 'COMPLETED' || st === 'CANCELLED' || st === 'DECLINED' || st === 'EXPIRED';
    });
  }, [allBookings, tab]);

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
          void refetch();
        },
      },
    );
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Vendor Bookings Inbox
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Review incoming guest reservation requests and manage active bookings.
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

      <SegmentedTabs<BookingInboxTab>
        tabs={[
          { key: 'NEW', label: 'New Requests' },
          { key: 'ACCEPTED', label: 'Upcoming / Accepted' },
          { key: 'PAST', label: 'Completed / Archived' },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {isLoading && allBookings.length === 0 ? (
        <Skeleton height={220} />
      ) : filtered.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="calendar"
            title="No Bookings in Queue"
            description="Booking requests matching this stage will appear here automatically."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => {
            const st = String(req.status || 'REQUESTED').toUpperCase();
            const isPending = st === 'REQUESTED' || st === 'PENDING';
            const totalMajor = (req.priceSnapshotMinor ?? 0) / 100;
            return (
              <Card key={req.id} variant="outlined" padding="md" className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Typography variant="body" weight="bold" color="textPrimary">
                        {req.businessName || 'Venue Booking'}
                      </Typography>
                      <Badge
                        variant={
                          st === 'ACCEPTED' || st === 'CONFIRMED' || st === 'COMPLETED'
                            ? 'success'
                            : st === 'DECLINED' || st === 'CANCELLED'
                              ? 'danger'
                              : 'warning'
                        }
                        size="sm"
                      >
                        {st}
                      </Badge>
                    </div>
                    <Typography variant="caption" color="textSecondary">
                      Ref #{req.bookingReference || req.id.slice(-6)} ·{' '}
                      {req.checkInDate || req.bookingDate
                        ? formatDate(req.checkInDate || req.bookingDate)
                        : 'Flexible'}{' '}
                      · {req.guestCount ?? 1} guests
                    </Typography>
                    {req.notes && (
                      <Typography variant="caption" color="textSecondary" className="mt-1">
                        Guest note: &ldquo;{req.notes}&rdquo;
                      </Typography>
                    )}
                  </div>

                  <Typography variant="body" weight="bold" color="textPrimary" className="tabular-nums">
                    {formatCurrency(totalMajor, req.currency || 'INR')}
                  </Typography>
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/vendor/businesses/${req.businessId}`)}
                  >
                    Manage Venue
                  </Button>
                  {isPending && (
                    <>
                      <Button
                        variant="danger"
                        size="sm"
                        isLoading={updateStatus.isPending}
                        onClick={() => handleAction(req.id, 'DECLINED')}
                      >
                        Decline
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        isLoading={updateStatus.isPending}
                        onClick={() => handleAction(req.id, 'ACCEPTED')}
                      >
                        Accept
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
