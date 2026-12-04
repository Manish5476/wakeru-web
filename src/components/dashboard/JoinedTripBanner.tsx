'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import type { ITrip } from '@/types/trip.types';
import { formatDate, formatDateRange } from '@/lib/formatters';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { AvatarGroup } from '@/design-system/components/Primitives';
import { Typography } from '@/design-system/components/Typography';

export function JoinedTripBanner({
  trip,
  onDismiss,
}: {
  trip: ITrip | null;
  onDismiss?: () => void;
}) {
  const router = useRouter();
  if (!trip) return null;

  const tripId = trip._id || trip.id;
  const avatars = (trip.members || [])
    .map((m) => m.avatar || m.photoURL || '')
    .filter(Boolean);

  const dateRange = trip.startDate && trip.endDate
    ? formatDateRange(trip.startDate, trip.endDate)
    : trip.startDate
      ? `Starts ${formatDate(trip.startDate)}`
      : '';

  return (
    <Card variant="outlined" padding="lg" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Badge variant="verified" label="TRIP READY" />
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss banner"
            className="p-1.5 rounded-lg cursor-pointer"
            style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
          >
            <AppIcon name="x" size={16} />
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Typography variant="h3" weight="bold" color="textPrimary">
            {trip.title || 'Your Trip'}
          </Typography>
          {dateRange ? (
            <Typography variant="caption" color="textSecondary">
              {dateRange}
            </Typography>
          ) : null}
        </div>
        {avatars.length > 0 ? <AvatarGroup urls={avatars} max={4} size="sm" /> : null}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          variant="primary"
          size="sm"
          onClick={() => router.push(`/trips/${tripId}`)}
          rightIcon={<AppIcon name="arrow-right" size={14} />}
        >
          Open Trip Hub
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/trips/${tripId}/expenses/add`)}
          leftIcon={<AppIcon name="plus" size={14} />}
        >
          Log First Expense
        </Button>
      </div>
    </Card>
  );
}
