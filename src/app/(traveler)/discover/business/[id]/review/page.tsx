'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useBusinessDetail, useCreateReview } from '@/hooks/useLocal';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Input } from '@/design-system/components/Input';
import { Typography } from '@/design-system/components/Typography';

const HIGHLIGHT_TAGS = [
  'Spotless & Clean',
  'Great Location',
  'Fast Wi-Fi',
  'Exceptional Hospitality',
  'Delicious Food',
  'Great for Groups',
];

export default function WriteReviewPage() {
  const params = useParams();
  const router = useRouter();
  const businessId = typeof params.id === 'string' ? params.id : '';

  const { data: business } = useBusinessDetail(businessId);
  const createReview = useCreateReview();

  const [rating, setRating] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const combinedComment = [selectedTags.join(' · '), comment.trim()]
      .filter(Boolean)
      .join('\n\n');
    createReview.mutate(
      {
        businessId,
        payload: {
          rating,
          comment: combinedComment || 'Verified traveler visit',
          provenance: 'VERIFIED_BOOKING',
        },
      },
      {
        onSuccess: () => {
          showToast.success('Review Submitted', 'Thank you for sharing your review.');
          router.push(`/discover/business/${businessId}`);
        },
        onError: (err: unknown) => {
          showToast.error(
            'Submit Failed',
            err instanceof Error ? err.message : 'Unable to post review.',
          );
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          leftIcon={<AppIcon name="arrow-left" size={18} />}
        >
          Back
        </Button>
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Write a Review
          </Typography>
          {business?.businessName && (
            <Typography variant="caption" color="textSecondary">
              {business.businessName}
            </Typography>
          )}
        </div>
      </div>

      <Card variant="outlined" padding="lg" className="space-y-5">
        <div className="space-y-2">
          <Typography variant="caption" weight="semibold" color="textSecondary">
            Rating (1 to 5 Stars)
          </Typography>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Button
                key={star}
                type="button"
                size="sm"
                variant={rating === star ? 'primary' : 'outline'}
                onClick={() => setRating(star)}
              >
                {star} ★
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Typography variant="caption" weight="semibold" color="textSecondary">
            Highlights
          </Typography>
          <div className="flex flex-wrap gap-2">
            {HIGHLIGHT_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <Button
                  key={tag}
                  type="button"
                  size="sm"
                  variant={active ? 'primary' : 'outline'}
                  onClick={() => toggleTag(tag)}
                >
                  {tag}
                </Button>
              );
            })}
          </div>
        </div>

        <Input
          label="Detailed Review"
          placeholder="What stood out about your stay or experience?"
          value={comment}
          onChangeText={setComment}
        />
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={createReview.isPending}>
          Submit Review
        </Button>
      </div>
    </form>
  );
}
