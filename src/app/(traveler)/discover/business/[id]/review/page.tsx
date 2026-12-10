'use client';

import React, { useId, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useBusinessDetail, useCreateReview } from '@/hooks/useLocal';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Typography } from '@/design-system/components/Typography';

const HIGHLIGHT_TAGS = [
  'Spotless & Clean',
  'Great Location',
  'Fast Wi-Fi',
  'Exceptional Hospitality',
  'Delicious Food',
  'Great for Groups',
];

const RATING_LABELS: Record<number, { title: string; subtitle: string }> = {
  1: { title: 'Poor', subtitle: 'Far below expectations' },
  2: { title: 'Fair', subtitle: 'Several issues during the visit' },
  3: { title: 'Good', subtitle: 'Met basic expectations' },
  4: { title: 'Very Good', subtitle: 'Great experience overall' },
  5: { title: 'Exceptional', subtitle: 'Memorable stay & hospitality' },
};

const TEXTAREA_STYLE: React.CSSProperties = {
  borderRadius: 'var(--token-semantic-radii-control)',
  borderColor: 'var(--token-component-colors-input-border)',
  backgroundColor: 'var(--token-component-colors-input-background)',
  color: 'var(--token-component-colors-input-text)',
  fontSize: 'var(--token-semantic-typography-body-size)',
  outlineColor: 'var(--token-component-colors-input-focus)',
};

export default function WriteReviewPage() {
  const params = useParams();
  const router = useRouter();
  const commentId = useId();
  const businessId = typeof params.id === 'string' ? params.id : '';

  const { data: business } = useBusinessDetail(businessId);
  const createReview = useCreateReview();

  const [rating, setRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');

  const activeRating = hoveredRating ?? rating;
  const ratingMeta = RATING_LABELS[activeRating] ?? RATING_LABELS[5];

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (createReview.isPending) return;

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
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-2xl space-y-5">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.back()}
            leftIcon={<AppIcon name="arrow-left" size={16} />}
          >
            Back
          </Button>
          <div className="min-w-0">
            <Typography variant="h2" weight="bold" color="textPrimary" truncate>
              Write a Review
            </Typography>
            <Typography variant="caption" color="textSecondary" truncate>
              Share verified feedback to help fellow Wakeru travelers.
            </Typography>
          </div>
        </div>
        <Badge variant="success" size="sm">
          Verified Visit
        </Badge>
      </header>

      {/* Venue Context Strip */}
      {business ? (
        <Card variant="outlined" padding="sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center border"
                style={{
                  borderRadius: 'var(--token-semantic-radii-control)',
                  borderColor: 'var(--token-semantic-colors-border-subtle)',
                  backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                  color: 'var(--token-semantic-colors-interaction-primary-default)',
                }}
              >
                <AppIcon name="store" size={17} />
              </span>
              <div className="min-w-0">
                <Typography variant="bodySm" weight="bold" color="textPrimary" truncate>
                  {business.businessName}
                </Typography>
                <Typography variant="caption" color="textSecondary" truncate>
                  {[business.city, business.country].filter(Boolean).join(', ') ||
                    'Verified Wakeru Partner'}
                </Typography>
              </div>
            </div>
            {business.category ? (
              <Badge variant="neutral" size="sm">
                {String(business.category).replace(/[_-]+/g, ' ')}
              </Badge>
            ) : null}
          </div>
        </Card>
      ) : null}

      {/* Review Form Card */}
      <Card variant="outlined" padding="lg" className="space-y-6">
        {/* Interactive Star Rating */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Typography variant="overline" weight="bold" color="textTertiary">
              OVERALL RATING
            </Typography>
            <span
              className="text-xs font-bold tabular-nums"
              style={{ color: 'var(--token-semantic-colors-feedback-warning-text)' }}
            >
              {activeRating} / 5 · {ratingMeta.title}
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Overall star rating"
            className="flex flex-wrap items-center gap-2"
          >
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= activeRating;
              const selected = rating === star;
              return (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={`${star} ${star === 1 ? 'star' : 'stars'} — ${RATING_LABELS[star].title}`}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(null)}
                  onClick={() => setRating(star)}
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center border transition-all focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    borderRadius: 'var(--token-semantic-radii-control)',
                    borderColor: filled
                      ? 'var(--token-semantic-colors-feedback-warning-border)'
                      : 'var(--token-semantic-colors-border-default)',
                    backgroundColor: filled
                      ? 'var(--token-semantic-colors-feedback-warning-background)'
                      : 'var(--token-semantic-colors-surface-sunken)',
                    color: filled
                      ? 'var(--token-semantic-colors-feedback-warning-text)'
                      : 'var(--token-semantic-colors-text-tertiary)',
                    outlineColor: 'var(--token-semantic-colors-focus-ring)',
                  }}
                >
                  <AppIcon name="star" size={19} />
                </button>
              );
            })}
            <span
              className="ml-1 text-xs"
              style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
            >
              {ratingMeta.subtitle}
            </span>
          </div>
        </div>

        {/* Highlight Chips */}
        <div
          className="space-y-2.5 border-t pt-5"
          style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <Typography variant="overline" weight="bold" color="textTertiary">
              WHAT STOOD OUT?
            </Typography>
            {selectedTags.length > 0 ? (
              <span
                className="text-xs font-semibold tabular-nums"
                style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
              >
                {selectedTags.length} selected
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            {HIGHLIGHT_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTag(tag)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors"
                  style={{
                    borderColor: active
                      ? 'var(--token-semantic-colors-interaction-primary-default)'
                      : 'var(--token-semantic-colors-border-default)',
                    backgroundColor: active
                      ? 'var(--token-semantic-colors-interaction-primary-soft)'
                      : 'var(--token-semantic-colors-surface-sunken)',
                    color: active
                      ? 'var(--token-semantic-colors-interaction-primary-default)'
                      : 'var(--token-semantic-colors-text-secondary)',
                  }}
                >
                  {active ? <AppIcon name="check" size={12} /> : null}
                  <span>{tag}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Multi-line Written Review */}
        <div
          className="space-y-1.5 border-t pt-5"
          style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={commentId}
              className="text-xs font-semibold"
              style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
            >
              Detailed Review
            </label>
            <span
              className="text-[11px] tabular-nums"
              style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
            >
              {comment.length} / 1000
            </span>
          </div>
          <textarea
            id={commentId}
            rows={4}
            maxLength={1000}
            placeholder="Share details about cleanliness, check-in, food, location, or group comfort..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full border px-3 py-2.5 leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2"
            style={TEXTAREA_STYLE}
          />
        </div>
      </Card>

      {/* Action Footer */}
      <Card variant="outlined" padding="sm">
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={createReview.isPending}
            onClick={() => router.back()}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={createReview.isPending}
            leftIcon={<AppIcon name="send" size={14} />}
            className="w-full sm:w-auto"
          >
            Submit Review
          </Button>
        </div>
      </Card>
    </form>
  );
}// 'use client';

// import React, { useState } from 'react';
// import { useParams, useRouter } from 'next/navigation';
// import { useBusinessDetail, useCreateReview } from '@/hooks/useLocal';
// import { showToast } from '@/stores/toast.store';
// import { AppIcon } from '@/design-system/components/AppIcon';
// import { Button } from '@/design-system/components/Button';
// import { Card } from '@/design-system/components/Card';
// import { Input } from '@/design-system/components/Input';
// import { Typography } from '@/design-system/components/Typography';

// const HIGHLIGHT_TAGS = [
//   'Spotless & Clean',
//   'Great Location',
//   'Fast Wi-Fi',
//   'Exceptional Hospitality',
//   'Delicious Food',
//   'Great for Groups',
// ];

// export default function WriteReviewPage() {
//   const params = useParams();
//   const router = useRouter();
//   const businessId = typeof params.id === 'string' ? params.id : '';

//   const { data: business } = useBusinessDetail(businessId);
//   const createReview = useCreateReview();

//   const [rating, setRating] = useState<number>(5);
//   const [selectedTags, setSelectedTags] = useState<string[]>([]);
//   const [comment, setComment] = useState('');

//   const toggleTag = (tag: string) => {
//     setSelectedTags((prev) =>
//       prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
//     );
//   };

//   const handleSubmit = (e: React.FormEvent) => {
//     e.preventDefault();
//     const combinedComment = [selectedTags.join(' · '), comment.trim()]
//       .filter(Boolean)
//       .join('\n\n');
//     createReview.mutate(
//       {
//         businessId,
//         payload: {
//           rating,
//           comment: combinedComment || 'Verified traveler visit',
//           provenance: 'VERIFIED_BOOKING',
//         },
//       },
//       {
//         onSuccess: () => {
//           showToast.success('Review Submitted', 'Thank you for sharing your review.');
//           router.push(`/discover/business/${businessId}`);
//         },
//         onError: (err: unknown) => {
//           showToast.error(
//             'Submit Failed',
//             err instanceof Error ? err.message : 'Unable to post review.',
//           );
//         },
//       },
//     );
//   };

//   return (
//     <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-6">
//       <div className="flex items-center gap-3">
//         <Button
//           type="button"
//           variant="ghost"
//           size="sm"
//           onClick={() => router.back()}
//           leftIcon={<AppIcon name="arrow-left" size={18} />}
//         >
//           Back
//         </Button>
//         <div>
//           <Typography variant="h1" weight="bold" color="textPrimary">
//             Write a Review
//           </Typography>
//           {business?.businessName && (
//             <Typography variant="caption" color="textSecondary">
//               {business.businessName}
//             </Typography>
//           )}
//         </div>
//       </div>

//       <Card variant="outlined" padding="lg" className="space-y-5">
//         <div className="space-y-2">
//           <Typography variant="caption" weight="semibold" color="textSecondary">
//             Rating (1 to 5 Stars)
//           </Typography>
//           <div className="flex gap-2">
//             {[1, 2, 3, 4, 5].map((star) => (
//               <Button
//                 key={star}
//                 type="button"
//                 size="sm"
//                 variant={rating === star ? 'primary' : 'outline'}
//                 onClick={() => setRating(star)}
//               >
//                 {star} ★
//               </Button>
//             ))}
//           </div>
//         </div>

//         <div className="space-y-2">
//           <Typography variant="caption" weight="semibold" color="textSecondary">
//             Highlights
//           </Typography>
//           <div className="flex flex-wrap gap-2">
//             {HIGHLIGHT_TAGS.map((tag) => {
//               const active = selectedTags.includes(tag);
//               return (
//                 <Button
//                   key={tag}
//                   type="button"
//                   size="sm"
//                   variant={active ? 'primary' : 'outline'}
//                   onClick={() => toggleTag(tag)}
//                 >
//                   {tag}
//                 </Button>
//               );
//             })}
//           </div>
//         </div>

//         <Input
//           label="Detailed Review"
//           placeholder="What stood out about your stay or experience?"
//           value={comment}
//           onChangeText={setComment}
//         />
//       </Card>

//       <div className="flex justify-end gap-3">
//         <Button type="button" variant="outline" onClick={() => router.back()}>
//           Cancel
//         </Button>
//         <Button type="submit" variant="primary" isLoading={createReview.isPending}>
//           Submit Review
//         </Button>
//       </div>
//     </form>
//   );
// }
