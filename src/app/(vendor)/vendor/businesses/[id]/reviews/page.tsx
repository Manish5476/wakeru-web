'use client';

import React, { use, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { vendorApi } from '@/api/vendor';
import type { BusinessReview } from '@/types/api';
import { BusinessDetailDrawer } from '@/features/vendor/BusinessDetailDrawer';
import { BusinessNavTabs } from '@/features/vendor/BusinessNavTabs';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card, CardContent } from '@/design-system/components/Card';
import { Skeleton } from '@/design-system/components/Feedback';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/components/Table';
import { formatDate } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';

type ReviewFilter = 'ALL' | 'UNREPLIED' | 'REPLIED';

function getReplyText(reply: BusinessReview['vendorReply']) {
  return typeof reply === 'string' ? reply : reply?.replyText;
}

function isReplied(review: BusinessReview) {
  return Boolean(getReplyText(review.vendorReply)?.trim());
}

function getReviewRating(rating: number) {
  return Math.max(0, Math.min(5, Math.round(rating || 0)));
}

export default function VendorReviewsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [reviews, setReviews] = useState<BusinessReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ReviewFilter>('ALL');
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);

  useEffect(() => {
    let active = true;
    vendorApi
      .getReviews(id)
      .then((res) => {
        if (active) setReviews(res.data || []);
      })
      .catch((error: unknown) => {
        console.error('Error fetching reviews:', error);
        if (active) setLoadError('Could not load reviews. Try refreshing the page.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const filteredReviews = useMemo(() => {
    if (filter === 'UNREPLIED') return reviews.filter((review) => !isReplied(review));
    if (filter === 'REPLIED') return reviews.filter(isReplied);
    return reviews;
  }, [filter, reviews]);
  const selectedReview = filteredReviews.find((review) => review.id === selectedReviewId);
  const averageRating = reviews.length
    ? (reviews.reduce((total, review) => total + (review.rating || 0), 0) / reviews.length).toFixed(1)
    : '—';
  const repliedCount = reviews.filter(isReplied).length;

  const openReview = (reviewId: string) => {
    setReplyText('');
    setSelectedReviewId(reviewId);
  };

  const handleReply = async () => {
    const text = replyText.trim();
    if (!selectedReview || !text || replying) return;

    setReplying(true);
    try {
      const res = await vendorApi.replyToReview(selectedReview.id, text);
      const updatedReview = res.data;
      setReviews((previous) =>
        previous.map((review) =>
          review.id === selectedReview.id
            ? { ...review, ...updatedReview, vendorReply: updatedReview.vendorReply || text }
            : review,
        ),
      );
      setReplyText('');
      showToast.success('Reply posted', 'Your response is now visible with the review.');
    } catch (error) {
      console.error('Error replying to review:', error);
      showToast.error(
        'Could not post reply',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setReplying(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-secondary">
            <button type="button" onClick={() => router.push('/vendor')} className="cursor-pointer hover:underline">
              Businesses
            </button>
            <AppIcon name="chevron-right" size={12} />
            <span>Customer feedback</span>
          </div>
          <h1 className="text-xl font-bold text-primary">Reviews</h1>
          <p className="mt-1 text-xs text-secondary">
            Read customer feedback and respond to reviews that need attention.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border px-3 py-2"
          style={{
            borderColor: 'var(--token-semantic-colors-border-default)',
            backgroundColor: 'var(--token-semantic-colors-surface-raised)',
          }}>
          <div>
            <p className="text-[10px] uppercase tracking-wide text-tertiary">Average rating</p>
            <p className="text-sm font-bold text-primary">
              <span className="text-warning">★</span> {averageRating} / 5
            </p>
          </div>
          <div className="border-l pl-3" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
            <p className="text-[10px] uppercase tracking-wide text-tertiary">Reviews</p>
            <p className="text-sm font-bold tabular-nums text-primary">{reviews.length}</p>
          </div>
        </div>
      </div>

      <BusinessNavTabs businessId={id} activeTab="reviews" />

      <div className="flex flex-wrap items-center gap-2">
        {([
          ['ALL', 'All reviews', reviews.length],
          ['UNREPLIED', 'Needs reply', reviews.length - repliedCount],
          ['REPLIED', 'Replied', repliedCount],
        ] as const).map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setFilter(key);
              setReplyText('');
              setSelectedReviewId(null);
            }}
            aria-pressed={filter === key}
            className="rounded-full border px-3 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: filter === key
                ? 'var(--token-semantic-colors-interaction-primary-default)'
                : 'var(--token-semantic-colors-surface-raised)',
              borderColor: filter === key
                ? 'var(--token-semantic-colors-interaction-primary-default)'
                : 'var(--token-semantic-colors-border-default)',
              color: filter === key
                ? 'var(--token-semantic-colors-interaction-on-primary)'
                : 'var(--token-semantic-colors-text-secondary)',
            }}
          >
            {label} <span className="ml-1 tabular-nums">{count}</span>
          </button>
        ))}
      </div>

      {loadError ? (
        <p role="alert" className="rounded-lg border px-3 py-2 text-xs"
          style={{
            borderColor: 'var(--token-semantic-colors-feedback-error-border)',
            backgroundColor: 'var(--token-semantic-colors-feedback-error-background)',
            color: 'var(--token-semantic-colors-feedback-error-text)',
          }}>
          {loadError}
        </p>
      ) : null}

      {loading ? (
        <Skeleton height={280} />
      ) : filteredReviews.length === 0 ? (
        <Card variant="outlined">
          <CardContent className="py-10 text-center">
            <h2 className="text-sm font-bold text-primary">
              {filter === 'ALL' ? 'No reviews yet' : `No ${filter === 'REPLIED' ? 'replied' : 'unanswered'} reviews`}
            </h2>
            <p className="mt-1 text-xs text-secondary">
              {filter === 'ALL'
                ? 'Verified customer reviews will appear here after their booking.'
                : 'Reviews matching this response status will appear here.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div>
          <Table className="min-w-[700px]">
            <TableHeader>
              <TableRow>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Customer / source</TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Rating / review</TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Service</TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Received</TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Response</TableHead>
                <TableHead className="!h-9 !px-2 !py-2"><span className="sr-only">View details</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredReviews.map((review) => (
                <TableRow
                  key={review.id}
                  tabIndex={0}
                  aria-label={`View ${review.rating} star review from ${review.travelerHash || 'guest'}`}
                  aria-selected={selectedReviewId === review.id}
                  onClick={() => openReview(review.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      openReview(review.id);
                    }
                  }}
                  className="cursor-pointer outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-inset"
                  style={{
                    backgroundColor: selectedReviewId === review.id
                      ? 'var(--token-semantic-colors-interaction-primary-soft)'
                      : undefined,
                  }}
                >
                  <TableCell className="!px-3 !py-2.5">
                    <p className="text-xs font-semibold text-primary">
                      Traveler · {review.travelerHash ? review.travelerHash.slice(-8) : 'Guest'}
                    </p>
                    <p className="mt-0.5 text-[10px] text-tertiary">{review.provenance || 'Customer review'}</p>
                  </TableCell>
                  <TableCell className="max-w-[360px] !px-3 !py-2.5">
                    <p className="whitespace-nowrap text-xs font-bold text-warning">
                      {'★'.repeat(getReviewRating(review.rating))}
                      <span className="text-tertiary">{'☆'.repeat(5 - getReviewRating(review.rating))}</span>
                      <span className="ml-1 text-primary">{review.rating}/5</span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-secondary">{review.title || review.comment || 'No written comment'}</p>
                  </TableCell>
                  <TableCell className="!px-3 !py-2.5 text-xs text-secondary">
                    {review.serviceName || review.serviceType || 'Business review'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap !px-3 !py-2.5 text-xs text-secondary">
                    {formatDate(review.createdAt)}
                  </TableCell>
                  <TableCell className="!px-3 !py-2.5">
                    <Badge variant={isReplied(review) ? 'success' : 'warning'} size="sm">
                      {isReplied(review) ? 'Replied' : 'Needs reply'}
                    </Badge>
                  </TableCell>
                  <TableCell className="!px-2 !py-2.5">
                    <AppIcon name="chevron-right" size={14} color="var(--token-semantic-colors-text-tertiary)" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="px-3 pt-2 text-xs text-tertiary">
            Showing {filteredReviews.length} of {reviews.length} reviews
          </p>
        </div>
      )}

      {selectedReview ? (
        <BusinessDetailDrawer
          eyebrow={`Customer review · ${selectedReview.provenance || 'Review'}`}
          title={`Traveler · ${selectedReview.travelerHash ? selectedReview.travelerHash.slice(-8) : 'Guest'}`}
          subtitle={`Received ${formatDate(selectedReview.createdAt)}`}
          onClose={() => setSelectedReviewId(null)}
          headerActions={<Badge variant={isReplied(selectedReview) ? 'success' : 'warning'}>{isReplied(selectedReview) ? 'Replied' : 'Needs reply'}</Badge>}
          footer={
            isReplied(selectedReview) ? null : (
              <Button
                variant="primary"
                size="sm"
                isLoading={replying}
                disabled={!replyText.trim()}
                onClick={() => void handleReply()}
              >
                Post reply
              </Button>
            )
          }
        >
          <div className="space-y-4">
            <section className="rounded-xl border p-3"
              style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
              <p className="text-xl font-bold text-warning">
                {'★'.repeat(getReviewRating(selectedReview.rating))}
                <span className="text-tertiary">{'☆'.repeat(5 - getReviewRating(selectedReview.rating))}</span>
                <span className="ml-2 text-base text-primary">{selectedReview.rating} / 5</span>
              </p>
              {selectedReview.title ? <h3 className="mt-3 text-sm font-bold text-primary">{selectedReview.title}</h3> : null}
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-primary">
                {selectedReview.comment || 'No written comment was included with this review.'}
              </p>
            </section>

            <section>
              <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-tertiary">Review details</h3>
              <dl className="grid grid-cols-2 gap-2">
                {[
                  ['Service', selectedReview.serviceName || selectedReview.serviceType || 'Business review'],
                  ['Source', selectedReview.provenance || 'Customer review'],
                  ['Received', formatDate(selectedReview.createdAt)],
                  ['Review ID', selectedReview.id],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border p-3"
                    style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                    <dt className="text-[10px] uppercase tracking-wide text-tertiary">{label}</dt>
                    <dd className="mt-1 break-words text-xs font-semibold text-primary">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {isReplied(selectedReview) ? (
              <section className="rounded-xl border p-3"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-subtle)',
                  backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                }}>
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-secondary">Your response</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-primary">
                  {getReplyText(selectedReview.vendorReply)}
                </p>
                {selectedReview.vendorRepliedAt ? (
                  <p className="mt-2 text-[10px] text-tertiary">Posted {formatDate(selectedReview.vendorRepliedAt)}</p>
                ) : null}
              </section>
            ) : (
              <section>
                <label htmlFor="review-reply" className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-tertiary">
                  Respond to this review
                </label>
                <textarea
                  id="review-reply"
                  rows={5}
                  maxLength={2000}
                  placeholder="Thank the customer or clarify their feedback..."
                  value={replyText}
                  onChange={(event) => setReplyText(event.target.value)}
                  className="w-full rounded-xl border bg-surface px-3 py-2.5 text-sm text-primary outline-none focus:ring-2"
                  style={{ borderColor: 'var(--token-semantic-colors-border-default)' }}
                />
                <p className="mt-1 text-right text-[10px] text-tertiary">{replyText.length}/2000</p>
              </section>
            )}
          </div>
        </BusinessDetailDrawer>
      ) : null}
    </div>
  );
}
