'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { formatCurrency } from '@/lib/formatters';
import { getTripCoverImage, GUARANTEED_FALLBACK_COVER } from '@/lib/tripImage';
import { GlassCard } from './GlassCard';
import { Badge, type BadgeVariant } from './Badge';
import { AvatarGroup } from './Primitives';
import { ProgressBar } from './Feedback';
import { Typography } from './Typography';

export interface TripCardMember {
  userId: string;
  name?: string;
  displayName?: string;
  avatarUrl?: string;
  photoURL?: string;
}

export interface TripCardData {
  id?: string;
  _id?: string;
  name?: string;
  title?: string;
  coverImage?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  baseCurrency?: string;
  currency?: string;
  totalBudget?: number;
  budget?: number;
  totalSpent?: number;
  totalSpentBase?: number;
  members?: TripCardMember[];
  stops?: unknown[];
}

export interface TripCardProps {
  trip: TripCardData;
  className?: string;
}

const STATUS_MAP: Record<string, { label: string; variant: BadgeVariant }> = {
  active: { label: 'Live', variant: 'success' },
  ongoing: { label: 'Live', variant: 'success' },
  planning: { label: 'Planning', variant: 'info' },
  planned: { label: 'Planning', variant: 'info' },
  upcoming: { label: 'Upcoming', variant: 'warning' },
  completed: { label: 'Done', variant: 'neutral' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
  archived: { label: 'Archived', variant: 'neutral' },
};

export function TripCard({ trip, className = '' }: TripCardProps) {
  const tripId = trip.id || trip._id || '';
  const title = trip.name || trip.title || 'Untitled Trip';
  const currency = trip.baseCurrency || trip.currency || 'INR';
  const budget = trip.totalBudget || trip.budget || 0;
  const spent = trip.totalSpent || trip.totalSpentBase || 0;
  const status = (trip.status || 'planning').toLowerCase();
  const members = trip.members || [];

  const [imgSrc, setImgSrc] = useState(() =>
    getTripCoverImage({ title, coverImage: trip.coverImage }),
  );

  const currentStatus = STATUS_MAP[status] || { label: status, variant: 'neutral' as BadgeVariant };

  const formattedDates =
    trip.startDate && trip.endDate
      ? `${new Date(trip.startDate).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })} – ${new Date(trip.endDate).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}`
      : 'Dates pending';

  const percentSpent = budget > 0 ? Math.round((spent / budget) * 100) : 0;
  const progressVariant =
    percentSpent >= 100 ? 'danger' : percentSpent >= 80 ? 'warning' : 'success';

  const memberUrls = members.map((m) => m.photoURL || m.avatarUrl || '');
  const memberNames = members.map((m, i) => m.displayName || m.name || `Member ${i + 1}`);

  return (
    <Link href={`/trips/${tripId}`} className="block group">
      <GlassCard
        variant="medium"
        padding="none"
        interactive
        className={`flex flex-col h-full ${className}`}
      >
        <div
          className="relative h-44 w-full overflow-hidden"
          style={{
            background:
              'linear-gradient(135deg, color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 28%, var(--token-semantic-colors-surface-sunken)) 0%, color-mix(in oklab, var(--token-semantic-colors-aura-warm) 55%, var(--token-semantic-colors-surface-raised)) 100%)',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imgSrc}
            alt={title}
            onError={(e) => {
              const target = e.currentTarget;
              if (target.dataset.fallbackApplied === '1') {
                target.style.display = 'none';
                return;
              }
              target.dataset.fallbackApplied = '1';
              setImgSrc(GUARANTEED_FALLBACK_COVER);
            }}
            className="w-full h-full object-cover transition-transform group-hover:scale-105"
            style={{ transitionDuration: 'var(--token-semantic-motion-duration-slow)' }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(to top, var(--token-domain-colors-trip-cover-overlay-strong), var(--token-domain-colors-trip-cover-overlay), transparent)',
            }}
          />

          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
            <Badge variant={currentStatus.variant} size="sm">
              {currentStatus.label}
            </Badge>
            <span
              className="rounded-full px-2.5 py-0.5 font-semibold"
              style={{
                fontSize: 'var(--token-semantic-typography-2xs-size)',
                backgroundColor: 'var(--token-semantic-colors-surface-fixed-dark)',
                color: 'var(--token-semantic-colors-text-on-fixed-dark)',
                border: 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-border-subtle)',
              }}
            >
              {currency}
            </span>
          </div>

          <div className="absolute bottom-3 left-4 right-4">
            <h3
              className="text-lg font-bold tracking-tight truncate"
              style={{ color: 'var(--token-semantic-colors-text-on-fixed-dark)' }}
            >
              {title}
            </h3>
            <p
              className="text-xs font-medium opacity-90"
              style={{ color: 'var(--token-semantic-colors-text-on-fixed-dark)' }}
            >
              {formattedDates}
            </p>
          </div>
        </div>

        <div
          className="flex-1 flex flex-col justify-between"
          style={{
            padding: 'var(--token-semantic-spacing-card-padding)',
            gap: 'var(--token-primitive-spacing-4)',
          }}
        >
          <div>
            {budget > 0 ? (
              <>
                <ProgressBar
                  progress={spent / budget}
                  variant={progressVariant}
                  label="Budget Spent"
                  showLabel
                />
                <div className="flex items-center justify-between text-xs mt-1.5">
                  <Typography variant="caption" color="textSecondary">
                    Spent: {formatCurrency(spent, currency)}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Cap: {formatCurrency(budget, currency)}
                  </Typography>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-2 text-xs">
                <Typography variant="caption" color="textSecondary" weight="medium">
                  Spent: {formatCurrency(spent, currency)}
                </Typography>
                <span
                  className="rounded-full border px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                    color: 'var(--token-semantic-colors-text-secondary)',
                  }}
                >
                  No budget set
                </span>
              </div>
            )}
          </div>

          <div
            className="flex items-center justify-between pt-3 border-t"
            style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
          >
            <AvatarGroup urls={memberUrls} names={memberNames} max={4} size="xs" />
            <span
              className="text-xs font-semibold"
              style={{ color: 'var(--token-semantic-colors-text-link)' }}
            >
              View Hub →
            </span>
          </div>
        </div>
      </GlassCard>
    </Link>
  );
}

export default TripCard;
