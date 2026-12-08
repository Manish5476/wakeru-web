'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import {
  useBusinessDetail,
  useBusinessOffers,
  useBusinessReviews,
  useBusinessServices,
  useCreateBookingRequest,
  useCreateReview,
  useCreateServiceHold,
  usePublicBusinessServices,
  usePublicBusinessServicesByType,
  useRecordInteraction,
  useReleaseServiceHold,
  useReportBusiness,
  useReportReview,
  useReviewsSummary,
  useServiceAvailability,
  useServiceBlueprint,
  useServiceTimeSlots,
  useStartTravelerConversation,
} from '@/hooks/useLocal';
import { useMyTrips } from '@/hooks/useTrips';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';
import type { BusinessService, InventoryHold } from '@/types/local.types';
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
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const businessId = typeof params.id === 'string' ? params.id : '';

  const [selectedService, setSelectedService] = useState<BusinessService | null>(null);

  const [serviceTypeFilter, setServiceTypeFilter] = useState<string>('ALL');

  const { data: business, isLoading, isError, refetch } = useBusinessDetail(businessId);
  const { data: services = [] } = useBusinessServices(businessId);
  const { data: offers = [] } = useBusinessOffers(businessId);
  const { data: reviews = [] } = useBusinessReviews(businessId);
  const { data: reviewSummary } = useReviewsSummary(businessId);
  const { data: catalogServices = [] } = usePublicBusinessServices(businessId);
  const { data: typedServices = [] } = usePublicBusinessServicesByType(
    businessId,
    serviceTypeFilter !== 'ALL' ? serviceTypeFilter : undefined,
  );
  const { data: tripsPages } = useMyTrips();

  const resolvedServices = useMemo(() => {
    if (serviceTypeFilter !== 'ALL') return typedServices;
    return catalogServices.length > 0 ? catalogServices : services;
  }, [serviceTypeFilter, typedServices, catalogServices, services]);

  const serviceTypeOptions = useMemo(() => {
    const base = catalogServices.length > 0 ? catalogServices : services;
    const types = Array.from(
      new Set(base.map((s) => String(s.serviceType || '').trim()).filter(Boolean)),
    );
    return types;
  }, [catalogServices, services]);

  const createBooking = useCreateBookingRequest();
  const createReview = useCreateReview();
  const reportBusiness = useReportBusiness();
  const recordInteraction = useRecordInteraction();
  const startConversation = useStartTravelerConversation();
  const createHold = useCreateServiceHold();
  const releaseHold = useReleaseServiceHold();
  const reportReviewMutation = useReportReview();

  const trips = useMemo(
    () => tripsPages?.pages.flatMap((p) => p?.trips || []) ?? [],
    [tripsPages],
  );

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [checkIn, setCheckIn] = useState(
    () => searchParams.get('checkIn') || new Date().toISOString().slice(0, 10),
  );
  const [checkOut, setCheckOut] = useState(() => searchParams.get('checkOut') || '');
  const [guests, setGuests] = useState(() => searchParams.get('guests') || '2');
  const [selectedTripId, setSelectedTripId] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [pickupLocation, setPickupLocation] = useState('');
  const [dropoffLocation, setDropoffLocation] = useState('');
  const [bookingNotes, setBookingNotes] = useState('');
  const [priceDetailsOpen, setPriceDetailsOpen] = useState(false);
  const [activeHold, setActiveHold] = useState<InventoryHold | null>(null);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState<number>(0);

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState('5');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Inaccurate listing info');
  const [reportDetails, setReportDetails] = useState('');
  const [reportReviewTargetId, setReportReviewTargetId] = useState<string | null>(null);
  const [reportReviewReason, setReportReviewReason] = useState('Spam or misleading review');

  const { data: availabilityData, isFetching: checkingAvailability } =
    useServiceAvailability(
      businessId,
      bookingModalOpen && checkIn
        ? {
            serviceId: selectedService?.id,
            checkIn,
            checkOut: checkOut || undefined,
            unitsNeeded: 1,
          }
        : undefined,
    );

  const { data: serviceBlueprint } = useServiceBlueprint(
    selectedService?.serviceType || undefined,
  );
  const { data: timeSlots = [] } = useServiceTimeSlots(
    selectedService?.id,
    checkIn ? { from: checkIn, to: checkOut || checkIn } : undefined,
  );

  useEffect(() => {
    if (!activeHold?.expiresAt) return undefined;
    const expiryMs = new Date(activeHold.expiresAt).getTime();
    const tick = () => {
      const diff = Math.max(0, Math.floor((expiryMs - Date.now()) / 1000));
      setHoldSecondsLeft(diff);
      if (diff <= 0) {
        setActiveHold(null);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeHold]);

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

  const isOwnerPreview = Boolean(
    business.isOwnedByCurrentUser ||
      (user?._id &&
        business.ownerMongoUserId &&
        business.ownerMongoUserId === user._id),
  );

  const schedulingMode = serviceBlueprint?.schedulingMode || 'DATE_RANGE';
  const unitPriceMinor =
    selectedService?.basePriceMinor ?? selectedService?.priceMinor ?? 0;
  const serviceCurrency =
    selectedService?.currency || business.currency || 'INR';
  const durationDays = (() => {
    if (!checkIn || !checkOut) return 1;
    const diffMs = new Date(checkOut).getTime() - new Date(checkIn).getTime();
    return Math.max(1, Math.round(diffMs / 86_400_000));
  })();
  const subtotalMajor = (unitPriceMinor / 100) * durationDays;
  const estimatedTaxMajor = Math.round(subtotalMajor * 0.12 * 100) / 100;
  const estimatedTotalMajor = subtotalMajor + estimatedTaxMajor;

  const photoUrls = (() => {
    const urls: string[] = [];
    if (business.coverImageUrl) urls.push(business.coverImageUrl);
    (business.media || []).forEach((m) => {
      if (m.url && !urls.includes(m.url)) urls.push(m.url);
    });
    return urls.slice(0, 6);
  })();

  const whatsappNum = (business.whatsappNumber || business.whatsapp || '').replace(
    /\D/g,
    '',
  );

  const handleOpenBooking = (service: BusinessService | null) => {
    if (isOwnerPreview) {
      showToast.info(
        'Owner Preview Mode',
        'You own this listing. Switch to Vendor Console to edit services or manage bookings.',
      );
      return;
    }
    setSelectedService(service);
    setSelectedSlotId('');
    setActiveHold(null);
    setBookingModalOpen(true);
  };

  const handleLockHold = () => {
    if (!selectedService?.id) return;
    createHold.mutate(
      {
        serviceId: selectedService.id,
        payload: {
          businessId: business.id,
          schedulingMode,
          startAt: `${checkIn}T00:00:00.000Z`,
          endAt: `${checkOut || checkIn}T23:59:59.000Z`,
          slotId: selectedSlotId || undefined,
          quantity: 1,
          ttlMinutes: 10,
        },
      },
      {
        onSuccess: (res) => {
          const hold = (
            res as { data?: InventoryHold } | undefined
          )?.data;
          if (hold?.id) {
            setActiveHold(hold);
            showToast.success('Inventory Reserved', 'Price & capacity locked for 10 minutes.');
          }
        },
        onError: (err: unknown) => {
          showToast.error(
            'Hold Unavailable',
            err instanceof Error ? err.message : 'Unable to lock inventory slot.',
          );
        },
      },
    );
  };

  const handleReleaseHold = () => {
    if (!activeHold?.id) return;
    releaseHold.mutate(activeHold.id, {
      onSuccess: () => {
        setActiveHold(null);
        showToast.info('Hold Released', 'Temporary inventory lock cleared.');
      },
    });
  };

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const guestCount = Math.max(1, Number.parseInt(guests || '1', 10) || 1);
    const customInputs: Record<string, unknown> = {};
    if (selectedSlotId) customInputs.slotId = selectedSlotId;
    if (pickupLocation.trim()) customInputs.pickupLocation = pickupLocation.trim();
    if (dropoffLocation.trim()) customInputs.dropoffLocation = dropoffLocation.trim();

    createBooking.mutate(
      {
        businessId: business.id,
        payload: {
          serviceId: selectedService?.id,
          bookingDate: checkIn,
          checkInDate: checkIn,
          checkOutDate: checkOut || undefined,
          guestCount,
          tripId: selectedTripId || undefined,
          holdId: activeHold?.id,
          blueprintId: selectedService?.blueprintId || undefined,
          notes: bookingNotes.trim() || undefined,
          ...(Object.keys(customInputs).length > 0 ? { customInputs } : {}),
        },
      },
      {
        onSuccess: (res) => {
          const newId =
            (res as { data?: { id?: string; _id?: string } } | undefined)?.data?.id ||
            (res as { data?: { id?: string; _id?: string } } | undefined)?.data?._id;
          setBookingModalOpen(false);
          setActiveHold(null);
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
          comment: [reviewTitle.trim(), reviewComment.trim()]
            .filter(Boolean)
            .join(' — '),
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
    if (isOwnerPreview) {
      router.push('/vendor/inbox');
      return;
    }
    startConversation.mutate(
      {
        businessId: business.id,
        message: `Hi ${business.businessName}, I have a question before booking.`,
      },
      {
        onSuccess: (res) => {
          const convId = res?.data?.conversation?.id;
          showToast.success('Conversation Started', 'Opening traveler-host chat.');
          if (convId) {
            router.push(`/vendor/inbox/${encodeURIComponent(convId)}?asTraveler=1`);
          } else {
            router.push('/vendor/inbox?asTraveler=1');
          }
        },
        onError: (err: unknown) => {
          showToast.error(
            'Inbox Error',
            err instanceof Error ? err.message : 'Unable to message host.',
          );
        },
      },
    );
  };

  const avgRating = reviewSummary?.averageRating ?? business.rating ?? 0;
  const reviewCount =
    reviewSummary?.totalReviews ?? business.counts?.reviews ?? reviews.length;
  const orgSummary = (
    business as { organization?: { slug?: string; displayName?: string } }
  ).organization;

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
          {business.phone && (
            <a
              href={`tel:${business.phone}`}
              onClick={() =>
                recordInteraction.mutate({ id: business.id, type: 'call' })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{
                borderColor: 'var(--token-semantic-colors-border)',
                color: 'var(--token-semantic-colors-text-primary)',
              }}
            >
              <AppIcon name="phone" size={14} />
              Call
            </a>
          )}
          {whatsappNum && (
            <a
              href={`https://wa.me/${whatsappNum}`}
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                recordInteraction.mutate({ id: business.id, type: 'whatsapp' })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{
                borderColor: 'var(--token-semantic-colors-border)',
                color: 'var(--token-semantic-colors-text-primary)',
              }}
            >
              WhatsApp
            </a>
          )}
          <Button
            variant="outline"
            size="sm"
            isLoading={startConversation.isPending}
            onClick={handleMessageVendor}
          >
            {isOwnerPreview ? 'Open Vendor Inbox' : 'Message Host'}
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

      {isOwnerPreview && (
        <Card variant="outlined" padding="md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Typography variant="bodySm" weight="semibold" color="textPrimary">
              Host Preview — self-booking is disabled for your own listing.
            </Typography>
            <Button
              size="sm"
              variant="primary"
              onClick={() => router.push(`/vendor/businesses/${business.id}`)}
            >
              Manage Listing
            </Button>
          </div>
        </Card>
      )}

      {/* Photo Gallery */}
      {photoUrls.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {photoUrls.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="h-48 overflow-hidden rounded-2xl border"
              style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`${business.businessName} photo ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </div>
      )}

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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Typography variant="h3" weight="bold" color="textPrimary">
            Bookable Services ({resolvedServices.length})
          </Typography>
          <div className="flex flex-wrap items-center gap-2">
            {serviceTypeOptions.length > 1 && (
              <div className="flex flex-wrap gap-1">
                {['ALL', ...serviceTypeOptions].map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={serviceTypeFilter === st ? 'primary' : 'outline'}
                    onClick={() => setServiceTypeFilter(st)}
                  >
                    {st === 'ALL' ? 'All' : st.replace(/_/g, ' ')}
                  </Button>
                ))}
              </div>
            )}
            {!isOwnerPreview && (
              <Button variant="primary" size="sm" onClick={() => handleOpenBooking(null)}>
                Request Custom Booking
              </Button>
            )}
          </div>
        </div>

        {resolvedServices.length === 0 ? (
          <Typography variant="caption" color="textSecondary">
            Send a custom booking inquiry using the button above.
          </Typography>
        ) : (
          <div className="space-y-3">
            {resolvedServices.map((svc) => {
              const priceMajor =
                (svc.basePriceMinor ?? svc.priceMinor ?? 0) / 100;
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
                    {!isOwnerPreview && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleOpenBooking(svc)}
                      >
                        Book
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Location Map */}
      {typeof business.latitude === 'number' &&
        typeof business.longitude === 'number' && (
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
                  <div className="flex items-center gap-2">
                    <Badge variant="success" size="sm">
                      {rev.rating} / 5 ★
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setReportReviewReason('Spam or misleading review');
                        setReportReviewTargetId(rev.id);
                      }}
                    >
                      Report
                    </Button>
                  </div>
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
            <Input
              label="Check-in / Start Date"
              type="date"
              value={checkIn}
              onChangeText={setCheckIn}
            />
            <Input
              label="Check-out / End Date"
              type="date"
              value={checkOut}
              onChangeText={setCheckOut}
            />
          </div>

          {schedulingMode === 'TIME_SLOT' && timeSlots.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-secondary">
                Select Time Slot
              </label>
              <select
                value={selectedSlotId}
                onChange={(e) => setSelectedSlotId(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{
                  borderColor: 'var(--token-semantic-colors-border)',
                  backgroundColor: 'var(--token-semantic-colors-surface)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                <option value="">Choose available window...</option>
                {timeSlots
                  .filter((s) => !s.isBlocked && s.availableSeats > 0)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.slotDate} {s.startTime}
                      {s.endTime ? `–${s.endTime}` : ''} ({s.availableSeats} left)
                    </option>
                  ))}
              </select>
            </div>
          )}

          {schedulingMode === 'ROUTE_DISPATCH' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Pickup Location"
                placeholder="Airport / Station / Hotel"
                value={pickupLocation}
                onChangeText={setPickupLocation}
              />
              <Input
                label="Drop-off Location"
                placeholder="Destination address"
                value={dropoffLocation}
                onChangeText={setDropoffLocation}
              />
            </div>
          )}

          <Input label="Guests" type="number" min="1" value={guests} onChangeText={setGuests} />

          {checkIn && (
            <div
              className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
            >
              <Typography variant="caption" color="textSecondary">
                Live Availability Check
              </Typography>
              {checkingAvailability ? (
                <Badge variant="neutral" size="sm" label="Checking..." />
              ) : availabilityData ? (
                <Badge
                  variant={availabilityData.available === false ? 'danger' : 'success'}
                  size="sm"
                  label={
                    availabilityData.available === false
                      ? 'Limited / Unavailable'
                      : typeof availabilityData.availableUnits === 'number'
                        ? `${availabilityData.availableUnits} units available`
                        : 'Available'
                  }
                />
              ) : (
                <Badge variant="neutral" size="sm" label="On request" />
              )}
            </div>
          )}

          {/* Inventory Hold Bar */}
          {selectedService?.id && (
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"
              style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
            >
              <div>
                <Typography variant="caption" weight="semibold" color="textPrimary">
                  {activeHold
                    ? `Inventory Hold Active (${Math.floor(holdSecondsLeft / 60)}m ${holdSecondsLeft % 60}s left)`
                    : 'Optional 10-Min Rate Hold'}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  Locks selected dates & capacity while submitting
                </Typography>
              </div>
              {activeHold ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  isLoading={releaseHold.isPending}
                  onClick={handleReleaseHold}
                >
                  Release Hold
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  isLoading={createHold.isPending}
                  onClick={handleLockHold}
                >
                  Lock Slot
                </Button>
              )}
            </div>
          )}

          {/* Price Details Accordion */}
          {unitPriceMinor > 0 && (
            <div
              className="rounded-xl border p-3 space-y-2"
              style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
            >
              <button
                type="button"
                onClick={() => setPriceDetailsOpen((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-semibold text-text-primary"
              >
                <span>
                  Estimated Total: {formatCurrency(estimatedTotalMajor, serviceCurrency)}
                </span>
                <span>{priceDetailsOpen ? 'Hide breakdown' : 'Price details'}</span>
              </button>
              {priceDetailsOpen && (
                <div className="space-y-1 border-t pt-2 text-xs text-text-secondary tabular-nums" style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}>
                  <div className="flex justify-between">
                    <span>Base ({durationDays} unit(s))</span>
                    <span>{formatCurrency(subtotalMajor, serviceCurrency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estimated Taxes & Fees (12%)</span>
                    <span>{formatCurrency(estimatedTaxMajor, serviceCurrency)}</span>
                  </div>
                </div>
              )}
            </div>
          )}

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

      {/* Report Review Modal */}
      <Modal
        isOpen={Boolean(reportReviewTargetId)}
        onClose={() => setReportReviewTargetId(null)}
        title="Report Review"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reportReviewTargetId) return;
            reportReviewMutation.mutate(
              {
                reviewId: reportReviewTargetId,
                reason: reportReviewReason.trim() || 'Inappropriate content',
              },
              {
                onSuccess: () => {
                  setReportReviewTargetId(null);
                  showToast.success('Reported', 'Review flagged for moderation.');
                },
                onError: (err) => showToast.fromError(err, 'Report Failed'),
              },
            );
          }}
          className="space-y-4"
        >
          <Input
            label="Reason"
            value={reportReviewReason}
            onChangeText={setReportReviewReason}
            required
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setReportReviewTargetId(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              isLoading={reportReviewMutation.isPending}
            >
              Flag Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
