'use client';

import React, { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { feedbackApi, type IFeedbackItem } from '@/api/feedback';
import { formatDate } from '@/lib/formatters';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Typography } from '@/design-system/components/Typography';

export function ReviewDetailClient({ reviewId }: { reviewId?: string }) {
  const router = useRouter();

  const { data, isLoading } = useQuery({
    queryKey: ['feedback', 'list'],
    queryFn: () => feedbackApi.list(),
    enabled: Boolean(reviewId),
  });

  const item = useMemo<IFeedbackItem | null>(() => {
    const list = data?.data?.feedbacks || [];
    if (!reviewId) return null;
    return list.find((entry) => entry._id === reviewId) || null;
  }, [data, reviewId]);

  if (isLoading && !data) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={220} />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-3xl">
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="message-circle"
            title="Review Not Found"
            description="Could not find the requested feedback submission."
            actionLabel="All Reviews"
            onAction={() => router.push('/profile/reviews')}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          leftIcon={<AppIcon name="arrow-left" size={18} />}
        >
          Back
        </Button>
        <Typography variant="h1" weight="bold" color="textPrimary">
          Review Detail
        </Typography>
      </div>

      <GlassCard variant="prominent" padding="lg">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="info" size="sm">
                {item.category.toUpperCase()}
              </Badge>
              <Badge variant="success" size="sm">
                {item.rating} / 5 ★
              </Badge>
            </div>
            <Typography variant="caption" color="textSecondary">
              {formatDate(item.createdAt)}
            </Typography>
          </div>

          <Typography variant="h2" weight="bold" color="textPrimary">
            From {item.displayName}
          </Typography>

          <Typography variant="body" color="textPrimary">
            {item.feedback}
          </Typography>

          {item.images && item.images.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2">
              {item.images.map((url, idx) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={idx}
                  src={url}
                  alt={`Attachment ${idx + 1}`}
                  className="max-h-48 w-full rounded-xl object-cover"
                />
              ))}
            </div>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
