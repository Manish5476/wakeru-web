'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import type { ITrip } from '@/types/trip.types';
import { formatDate, formatDateRange } from '@/lib/formatters';
import { BackgroundPattern } from '@/components/background-patterns';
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
  const members = trip.members || [];
  const avatars = members
    .map((m) => m.avatar || m.photoURL || '')
    .filter(Boolean);

  const dateRange =
    trip.startDate && trip.endDate
      ? formatDateRange(trip.startDate, trip.endDate)
      : trip.startDate
        ? `Starts ${formatDate(trip.startDate)}`
        : '';

  return (
    <Card
      variant="outlined"
      padding="md"
      className="relative isolate overflow-hidden space-y-3.5"
      style={{
        borderColor: 'var(--token-semantic-colors-feedback-success-border)',
      }}
    >
      <BackgroundPattern
        variant="header"
        density="subtle"
        className="absolute inset-0 -z-10"
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="verified" size="sm" label="TRIP READY" />
          {trip.destination ? (
            <Badge variant="neutral" size="sm" label={trip.destination} />
          ) : null}
        </div>
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss banner"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center transition-colors hover:bg-surface-muted"
            style={{
              borderRadius: 'var(--token-semantic-radii-control)',
              color: 'var(--token-semantic-colors-text-tertiary)',
            }}
          >
            <AppIcon name="x" size={15} />
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <Typography variant="h3" weight="bold" color="textPrimary" truncate>
            {trip.title || 'Your Trip'}
          </Typography>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {dateRange ? (
              <span
                className="inline-flex items-center gap-1.5"
                style={{
                  fontSize: 'var(--token-semantic-typography-caption-size)',
                  color: 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                <AppIcon name="calendar" size={13} />
                <span>{dateRange}</span>
              </span>
            ) : null}
            {members.length > 0 ? (
              <span
                className="inline-flex items-center gap-1.5"
                style={{
                  fontSize: 'var(--token-semantic-typography-caption-size)',
                  color: 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                <AppIcon name="users" size={13} />
                <span>
                  {members.length} traveler{members.length === 1 ? '' : 's'}
                </span>
              </span>
            ) : null}
          </div>
        </div>

        {avatars.length > 0 ? <AvatarGroup urls={avatars} max={4} size="sm" /> : null}
      </div>

      <div
        className="flex flex-wrap items-center gap-2 border-t pt-3"
        style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
      >
        <Button
          variant="primary"
          size="sm"
          disabled={!tripId}
          onClick={() => tripId && router.push(`/trips/${tripId}`)}
          rightIcon={<AppIcon name="arrow-right" size={14} />}
        >
          Open Trip Hub
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!tripId}
          onClick={() => tripId && router.push(`/trips/${tripId}/expenses/add`)}
          leftIcon={<AppIcon name="plus" size={14} />}
        >
          Log First Expense
        </Button>
      </div>
    </Card>
  );
}// 'use client';

// import React from 'react';
// import { useRouter } from 'next/navigation';
// import type { ITrip } from '@/types/trip.types';
// import { formatDate, formatDateRange } from '@/lib/formatters';
// import { AppIcon } from '@/design-system/components/AppIcon';
// import { Badge } from '@/design-system/components/Badge';
// import { Button } from '@/design-system/components/Button';
// import { Card } from '@/design-system/components/Card';
// import { AvatarGroup } from '@/design-system/components/Primitives';
// import { Typography } from '@/design-system/components/Typography';

// export function JoinedTripBanner({
//   trip,
//   onDismiss,
// }: {
//   trip: ITrip | null;
//   onDismiss?: () => void;
// }) {
//   const router = useRouter();
//   if (!trip) return null;

//   const tripId = trip._id || trip.id;
//   const avatars = (trip.members || [])
//     .map((m) => m.avatar || m.photoURL || '')
//     .filter(Boolean);

//   const dateRange = trip.startDate && trip.endDate
//     ? formatDateRange(trip.startDate, trip.endDate)
//     : trip.startDate
//       ? `Starts ${formatDate(trip.startDate)}`
//       : '';

//   return (
//     <Card variant="outlined" padding="lg" className="space-y-4">
//       <div className="flex items-center justify-between gap-2">
//         <Badge variant="verified" label="TRIP READY" />
//         {onDismiss ? (
//           <button
//             type="button"
//             onClick={onDismiss}
//             aria-label="Dismiss banner"
//             className="p-1.5 rounded-lg cursor-pointer"
//             style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
//           >
//             <AppIcon name="x" size={16} />
//           </button>
//         ) : null}
//       </div>

//       <div className="flex flex-wrap items-center justify-between gap-4">
//         <div className="space-y-1">
//           <Typography variant="h3" weight="bold" color="textPrimary">
//             {trip.title || 'Your Trip'}
//           </Typography>
//           {dateRange ? (
//             <Typography variant="caption" color="textSecondary">
//               {dateRange}
//             </Typography>
//           ) : null}
//         </div>
//         {avatars.length > 0 ? <AvatarGroup urls={avatars} max={4} size="sm" /> : null}
//       </div>

//       <div className="flex flex-wrap items-center gap-2.5">
//         <Button
//           variant="primary"
//           size="sm"
//           onClick={() => router.push(`/trips/${tripId}`)}
//           rightIcon={<AppIcon name="arrow-right" size={14} />}
//         >
//           Open Trip Hub
//         </Button>
//         <Button
//           variant="outline"
//           size="sm"
//           onClick={() => router.push(`/trips/${tripId}/expenses/add`)}
//           leftIcon={<AppIcon name="plus" size={14} />}
//         >
//           Log First Expense
//         </Button>
//       </div>
//     </Card>
//   );
// }
