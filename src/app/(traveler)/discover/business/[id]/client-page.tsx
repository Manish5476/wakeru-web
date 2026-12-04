'use client';

import React, { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  useBusinessDetail,
  useBusinessOffers,
  useBusinessReviews,
  useBusinessServices,
  useCreateBookingRequest,
  useCreateReview,
  useReportBusiness,
  useReviewsSummary,
  useStartTravelerConversation,
} from '@/hooks/useLocal';
import { useMyTrips } from '@/hooks/useTrips';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';
import type { BusinessService } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { Typography } from '@/design-system/components/Typography';
import { VenueLocationMapCard } from '@/design-system/components/VenueLocationMapCard';

export default function BusinessDetailClientPage() {
  const params = useParams();
  const router = useRouter();
  const businessId = typeof params.id === 'string' ? params.id : '';

  const { data: business, isLoading, isError, refetch } = useBusinessDetail(businessId);
  const { data: services = [] } = useBusinessServices(businessId);
  const { data: offers = [] } = useBusinessOffers(businessId);
  const { data: reviews = [] } = useBusinessReviews(businessId);
  const { data: reviewSummary } = useReviewsSummary(businessId);
  const { data: tripsPages } = useMyTrips();

  const createBooking = useCreateBookingRequest();
  const createReview = useCreateReview();
  const reportBusiness = useReportBusiness();
  const startConversation = useStartTravelerConversation();

  const trips = useMemo(
    () => tripsPages?.pages.flatMap((p) => p?.trips || []) ?? [],
    [tripsPages],
  );

  const [selectedService, setSelectedService] = useState<BusinessService | null>(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [checkIn, setCheckIn] = useState(() => new Date().toISOString().slice(0, 10));
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState('2');
  const [selectedTripId, setSelectedTripId] = useState('');
  const [bookingNotes, setBookingNotes] = useState('');

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState('5');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Inaccurate listing info');
  const [reportDetails, setReportDetails] = useState('');

  const hasCached = Boolean(business);

  if (isLoading && !hasCached) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={220} />
        <Skeleton height={260} />
      </div>
    );
  }

  if (isError && !business) {
    return (
      <RetryErrorState
        title="Unable to Load Listing"
        message="We couldn't load this venue right now."
        onRetry={() => void refetch()}
      />
    );
  }

  if (!business) {
    return (
      <Card variant="outlined" padding="lg">
        <EmptyState
          icon="compass"
          title="Venue Not Found"
          description="This business listing may no longer be active in your selected region."
          actionLabel="Back to Explore"
          onAction={() => router.push('/discover')}
        />
      </Card>
    );
  }

  const handleOpenBooking = (service: BusinessService | null) => {
    setSelectedService(service);
    setBookingModalOpen(true);
  };

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const guestCount = Math.max(1, Number.parseInt(guests || '1', 10) || 1);
    createBooking.mutate(
      {
        businessId: business.id,
        payload: {
          serviceId: selectedService?.id,
          bookingDate: checkIn,
          checkInDate: checkIn,
          checkOutDate: checkOut || undefined,
          guestCount: guestCount,
          tripId: selectedTripId || undefined,
          notes: bookingNotes.trim() || undefined,
        },
      },
      {
        onSuccess: (res) => {
          const newId =
            (res as { data?: { id?: string; _id?: string } } | undefined)?.data?.id ||
            (res as { data?: { id?: string; _id?: string } } | undefined)?.data?._id;
          setBookingModalOpen(false);
          showToast.success('Request Sent', 'Your booking request has been submitted.');
          if (newId) {
            router.push(`/bookings/${newId}`);
          } else {
            router.push('/bookings');
          }
        },
        onError: (err: unknown) => {
          showToast.error(
            'Request Failed',
            err instanceof Error ? err.message : 'Unable to send booking request.',
          );
        },
      },
    );
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    createReview.mutate(
      {
        businessId: business.id,
        payload: {
          rating: Number.parseInt(reviewRating, 10) || 5,
          comment: [reviewTitle.trim(), reviewComment.trim()].filter(Boolean).join(' — '),
          provenance: 'DIRECT',
        },
      },
      {
        onSuccess: () => {
          setReviewModalOpen(false);
          setReviewTitle('');
          setReviewComment('');
          showToast.success('Review Published', 'Thank you for rating this venue.');
        },
      },
    );
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    reportBusiness.mutate(
      {
        id: business.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      },
      {
        onSuccess: () => {
          setReportModalOpen(false);
          setReportDetails('');
          showToast.info('Reported', 'Thank you for keeping marketplace listings accurate.');
        },
      },
    );
  };

  const handleMessageVendor = () => {
    startConversation.mutate(
      {
        businessId: business.id,
        message: `Hi ${business.businessName}, I have a question before booking.`,
      },
      {
        onSuccess: () => {
          showToast.success('Conversation Started', 'Message sent to host inbox.');
        },
      },
    );
  };

  const avgRating = reviewSummary?.averageRating ?? business.rating ?? 0;
  const reviewCount = reviewSummary?.totalReviews ?? business.counts?.reviews ?? reviews.length;
  const orgSummary = (business as { organization?: { slug?: string; displayName?: string } }).organization;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          leftIcon={<AppIcon name="arrow-left" size={18} />}
        >
          Explore
        </Button>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/compare?ids=${encodeURIComponent(business.id)}`)}
          >
            Compare
          </Button>
          <Button
            variant="outline"
            size="sm"
            isLoading={startConversation.isPending}
            onClick={handleMessageVendor}
          >
            Message Host
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setReportModalOpen(true)}
          >
            Report
          </Button>
        </div>
      </div>

      {/* Hero Overview */}
      <GlassCard variant="prominent" padding="lg">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default" size="sm">
              {String(business.category).toUpperCase()}
            </Badge>
            {business.verificationStatus === 'VERIFIED' && (
              <Badge variant="success" size="sm">
                Wakeru Verified
              </Badge>
            )}
            {avgRating > 0 && (
              <Badge variant="info" size="sm">
                ★ {avgRating.toFixed(1)} ({reviewCount} reviews)
              </Badge>
            )}
          </div>

          <Typography variant="h1" weight="bold" color="textPrimary">
            {business.businessName}
          </Typography>

          <Typography variant="body" color="textSecondary">
            {business.address ? `${business.address}, ` : ''}
            {business.city}, {business.country}
          </Typography>

          {business.description && (
            <Typography variant="body" color="textPrimary">
              {business.description}
            </Typography>
          )}

          {orgSummary?.slug && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/discover/org/${orgSummary.slug}`)}
            >
              Operator Portfolio: {orgSummary.displayName || orgSummary.slug}
            </Button>
          )}
        </div>
      </GlassCard>

      {/* Offers */}
      {offers.length > 0 && (
        <Card variant="outlined" padding="md" className="space-y-3">
          <Typography variant="h3" weight="bold" color="textPrimary">
            Active Offers
          </Typography>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-xl border p-3"
                style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <Typography variant="body" weight="bold" color="textPrimary">
                    {offer.title}
                  </Typography>
                  <Badge variant="success" size="sm">
                    {offer.discountType}
                  </Badge>
                </div>
                {offer.description && (
                  <Typography variant="caption" color="textSecondary" className="mt-1">
                    {offer.description}
                  </Typography>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Services / Rooms */}
      <Card variant="outlined" padding="md" className="space-y-4">
        <div className="flex items-center justify-between">
          <Typography variant="h3" weight="bold" color="textPrimary">
            Bookable Services ({services.length})
          </Typography>
          <Button variant="primary" size="sm" onClick={() => handleOpenBooking(null)}>
            Request Custom Booking
          </Button>
        </div>

        {services.length === 0 ? (
          <Typography variant="caption" color="textSecondary">
            Send a custom booking inquiry using the button above.
          </Typography>
        ) : (
          <div className="space-y-3">
            {services.map((svc) => {
              const priceMajor = ((svc.basePriceMinor ?? svc.priceMinor ?? 0) / 100);
              return (
                <div
                  key={svc.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-3"
                  style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                >
                  <div className="space-y-1">
                    <Typography variant="body" weight="bold" color="textPrimary">
                      {svc.name || svc.serviceName || 'Service Package'}
                    </Typography>
                    {svc.description && (
                      <Typography variant="caption" color="textSecondary">
                        {svc.description}
                      </Typography>
                    )}
                  </div>

                  <div className="flex items-center gap-3 tabular-nums">
                    {priceMajor > 0 && (
                      <Typography variant="body" weight="bold" color="textPrimary">
                        {formatCurrency(priceMajor, svc.currency || 'INR')}
                      </Typography>
                    )}
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleOpenBooking(svc)}
                    >
                      Book
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Location Map */}
      {typeof business.latitude === 'number' && typeof business.longitude === 'number' && (
        <VenueLocationMapCard
          venueName={business.businessName}
          category={String(business.category)}
          address={business.address}
          city={business.city}
          country={business.country}
          latitude={business.latitude}
          longitude={business.longitude}
          googleMapsUrl={business.googleMapsUrl}
          rating={avgRating}
          reviewCount={reviewCount}
        />
      )}

      {/* Reviews */}
      <Card variant="outlined" padding="md" className="space-y-4">
        <div className="flex items-center justify-between">
          <Typography variant="h3" weight="bold" color="textPrimary">
            Traveler Reviews ({reviews.length})
          </Typography>
          <Button variant="outline" size="sm" onClick={() => setReviewModalOpen(true)}>
            Write Review
          </Button>
        </div>

        {reviews.length === 0 ? (
          <Typography variant="caption" color="textSecondary">
            No reviews yet for this listing.
          </Typography>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border p-3"
                style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <Typography variant="body" weight="semibold" color="textPrimary">
                    {rev.title || 'Verified Stay Review'}
                  </Typography>
                  <Badge variant="success" size="sm">
                    {rev.rating} / 5 ★
                  </Badge>
                </div>
                {rev.comment && (
                  <Typography variant="body" color="textSecondary" className="mt-1">
                    {rev.comment}
                  </Typography>
                )}
                <Typography variant="caption" color="textSecondary" className="mt-1">
                  {formatDate(rev.createdAt)} · {rev.provenance}
                </Typography>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Booking Modal */}
      <Modal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        title={`Request Booking · ${selectedService?.name || selectedService?.serviceName || business.businessName}`}
      >
        <form onSubmit={handleCreateBooking} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Check-in Date" type="date" value={checkIn} onChangeText={setCheckIn} />
            <Input label="Check-out Date" type="date" value={checkOut} onChangeText={setCheckOut} />
          </div>
          <Input label="Guests" type="number" min="1" value={guests} onChangeText={setGuests} />

          {trips.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-secondary">
                Link to Trip (Optional)
              </label>
              <select
                value={selectedTripId}
                onChange={(e) => setSelectedTripId(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{
                  borderColor: 'var(--token-semantic-colors-border)',
                  backgroundColor: 'var(--token-semantic-colors-surface)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                <option value="">No trip linked</option>
                {trips.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Input
            label="Special Requests / Notes"
            placeholder="Arrival time, dietary needs, etc."
            value={bookingNotes}
            onChangeText={setBookingNotes}
          />

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setBookingModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={createBooking.isPending}>
              Send Booking Request
            </Button>
          </div>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        title="Write a Review"
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <Input
            label="Rating (1 - 5)"
            type="number"
            min="1"
            max="5"
            value={reviewRating}
            onChangeText={setReviewRating}
          />
          <Input
            label="Headline"
            placeholder="Memorable hospitality!"
            value={reviewTitle}
            onChangeText={setReviewTitle}
          />
          <Input
            label="Comment"
            placeholder="Share what stood out during your visit..."
            value={reviewComment}
            onChangeText={setReviewComment}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReviewModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={createReview.isPending}>
              Publish Review
            </Button>
          </div>
        </form>
      </Modal>

      {/* Report Modal */}
      <Modal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="Report Listing"
      >
        <form onSubmit={handleSubmitReport} className="space-y-4">
          <Input
            label="Reason"
            value={reportReason}
            onChangeText={setReportReason}
          />
          <Input
            label="Details (Optional)"
            placeholder="Describe what needs review..."
            value={reportDetails}
            onChangeText={setReportDetails}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReportModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" isLoading={reportBusiness.isPending}>
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
