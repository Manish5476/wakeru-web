'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { BusinessNavTabs } from '@/features/vendor/BusinessNavTabs';
import {
  useCreateVendorOffer,
  useCreateVendorService,
  useDuplicateVendorService,
  useReplyToReview,
  useRequestBusinessVerification,
  useUpdateBookingRequestStatus,
  useUpdateVendorBusiness,
  useVendorBookingRequests,
  useVendorBusinessDetail,
  useVendorLeads,
  useVendorOffers,
  useVendorReviews,
  useVendorServices,
} from '@/hooks/useLocal';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type PortalTab = 'overview' | 'services' | 'offers' | 'bookings' | 'reviews' | 'leads';

export default function VendorBusinessManagePage() {
  const params = useParams();
  const router = useRouter();
  const businessId = typeof params.id === 'string' ? params.id : '';

  const [tab, setTab] = useState<PortalTab>('overview');
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [svcName, setSvcName] = useState('');
  const [svcPrice, setSvcPrice] = useState('');
  const [svcDesc, setSvcDesc] = useState('');

  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDiscount, setOfferDiscount] = useState('15');

  const [replyReviewId, setReplyReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const { data: business, isLoading, refetch } = useVendorBusinessDetail(businessId);
  const { data: services = [] } = useVendorServices(businessId);
  const { data: offers = [] } = useVendorOffers(businessId);
  const { data: bookings = [] } = useVendorBookingRequests(businessId);
  const { data: reviews = [] } = useVendorReviews(businessId);
  const { data: leads = [] } = useVendorLeads(businessId);

  const requestVerify = useRequestBusinessVerification();
  const updateBusiness = useUpdateVendorBusiness();
  const createService = useCreateVendorService();
  const duplicateService = useDuplicateVendorService();
  const createOffer = useCreateVendorOffer();
  const replyReview = useReplyToReview();
  const updateBooking = useUpdateBookingRequestStatus();

  if (isLoading && !business) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={200} />
      </div>
    );
  }

  if (!business) {
    return (
      <Card variant="outlined" padding="lg">
        <EmptyState
          icon="briefcase"
          title="Business Not Found"
          description="Could not load this business portal."
          actionLabel="Vendor Hub"
          onAction={() => router.push('/vendor')}
        />
      </Card>
    );
  }

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    const major = Number.parseFloat(svcPrice || '0') || 0;
    createService.mutate(
      {
        businessId,
        data: {
          name: svcName.trim(),
          serviceName: svcName.trim(),
          description: svcDesc.trim() || undefined,
          basePriceMinor: Math.round(major * 100),
          priceMinor: Math.round(major * 100),
          currency: 'INR',
        },
      },
      {
        onSuccess: () => {
          setServiceModalOpen(false);
          setSvcName('');
          setSvcPrice('');
          setSvcDesc('');
          showToast.success('Service Added', 'Published to listing services.');
        },
      },
    );
  };

  const handleAddOffer = (e: React.FormEvent) => {
    e.preventDefault();
    createOffer.mutate(
      {
        businessId,
        data: {
          title: offerTitle.trim(),
          discountType: 'PERCENTAGE',
          discountValue: Number.parseFloat(offerDiscount || '10') || 10,
        },
      },
      {
        onSuccess: () => {
          setOfferModalOpen(false);
          setOfferTitle('');
          showToast.success('Offer Created', 'Promotional deal is active.');
        },
      },
    );
  };

  const handleReplyReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyReviewId || !replyText.trim()) return;
    replyReview.mutate(
      { reviewId: replyReviewId, reply: replyText.trim() },
      {
        onSuccess: () => {
          setReplyReviewId(null);
          setReplyText('');
          showToast.success('Replied', 'Host response posted publicly.');
        },
      },
    );
  };

  const verified = String(business.verificationStatus || '').toUpperCase() === 'VERIFIED';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/vendor')}
            leftIcon={<AppIcon name="arrow-left" size={18} />}
          >
            Vendor Hub
          </Button>
          <div>
            <Typography variant="h1" weight="bold" color="textPrimary">
              {business.businessName}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {business.city}, {business.country} · {String(business.category).toUpperCase()}
            </Typography>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            isLoading={updateBusiness.isPending}
            onClick={() => {
              const currentlyOpen = business.isOpen !== false && business.status !== 'inactive';
              updateBusiness.mutate(
                {
                  id: business.id,
                  data: {
                    isOpen: !currentlyOpen,
                    status: currentlyOpen ? 'inactive' : 'active',
                  },
                },
                {
                  onSuccess: () => {
                    showToast.success(
                      currentlyOpen ? 'Listing Paused' : 'Listing Live',
                      currentlyOpen
                        ? 'Temporarily hidden from traveler search.'
                        : 'Visible in local discovery again.',
                    );
                    void refetch();
                  },
                },
              );
            }}
          >
            {business.isOpen !== false && business.status !== 'inactive'
              ? 'Pause Listing'
              : 'Open Listing'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/discover/business/${business.id}?preview=vendor`)}
          >
            Customer Preview
          </Button>
          {!verified && (
            <Button
              variant="primary"
              size="sm"
              isLoading={requestVerify.isPending}
              onClick={() =>
                requestVerify.mutate(
                  { businessId: business.id },
                  {
                    onSuccess: () => {
                      showToast.success('Verification Submitted', 'KYC review requested.');
                      void refetch();
                    },
                  },
                )
              }
            >
              Submit for Verification
            </Button>
          )}
        </div>
      </div>

      <BusinessNavTabs businessId={businessId} activeTab="details" />

      <ScrollableTabs<PortalTab>
        tabs={[
          { key: 'overview', label: 'Overview' },
          { key: 'services', label: `Services (${services.length})` },
          { key: 'offers', label: `Offers (${offers.length})` },
          { key: 'bookings', label: `Bookings (${bookings.length})` },
          { key: 'reviews', label: `Reviews (${reviews.length})` },
          { key: 'leads', label: `Leads (${leads.length})` },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {tab === 'overview' && (
        <GlassCard variant="prominent" padding="lg">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 tabular-nums">
            <div>
              <Typography variant="caption" color="textSecondary">
                VERIFICATION
              </Typography>
              <Badge variant={verified ? 'success' : 'warning'} size="sm" className="mt-1">
                {business.verificationStatus || 'PENDING'}
              </Badge>
            </div>
            <div>
              <Typography variant="caption" color="textSecondary">
                SERVICES
              </Typography>
              <Typography variant="h2" weight="bold" color="textPrimary">
                {services.length}
              </Typography>
            </div>
            <div>
              <Typography variant="caption" color="textSecondary">
                PENDING REQUESTS
              </Typography>
              <Typography variant="h2" weight="bold" color="textPrimary">
                {bookings.filter((b) => b.status === 'REQUESTED' || b.status === 'PENDING').length}
              </Typography>
            </div>
            <div>
              <Typography variant="caption" color="textSecondary">
                RATING
              </Typography>
              <Typography variant="h2" weight="bold" color="textPrimary">
                {business.rating ? `★ ${business.rating.toFixed(1)}` : '—'}
              </Typography>
            </div>
          </div>
        </GlassCard>
      )}

      {tab === 'services' && (
        <Card variant="outlined" padding="md" className="space-y-4">
          <div className="flex items-center justify-between">
            <Typography variant="h3" weight="bold" color="textPrimary">
              Bookable Services & Packages
            </Typography>
            <Button variant="primary" size="sm" onClick={() => setServiceModalOpen(true)}>
              + Add Service
            </Button>
          </div>
          {services.length === 0 ? (
            <EmptyState
              icon="tag"
              title="No Services Published"
              description="Add rooms, menus, rentals, or tour packages for travelers to book."
              actionLabel="Add Service"
              onAction={() => setServiceModalOpen(true)}
            />
          ) : (
            <div className="space-y-2.5">
              {services.map((svc) => (
                <div
                  key={svc.id}
                  className="flex items-center justify-between rounded-xl border p-3"
                  style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                >
                  <div>
                    <Typography variant="body" weight="bold" color="textPrimary">
                      {svc.name || svc.serviceName}
                    </Typography>
                    {svc.description && (
                      <Typography variant="caption" color="textSecondary">
                        {svc.description}
                      </Typography>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <Typography variant="body" weight="bold" color="textPrimary" className="tabular-nums">
                      {formatCurrency((svc.basePriceMinor ?? svc.priceMinor ?? 0) / 100, svc.currency || 'INR')}
                    </Typography>
                    <Button
                      size="sm"
                      variant="outline"
                      isLoading={duplicateService.isPending}
                      onClick={() =>
                        duplicateService.mutate(
                          { businessId, serviceId: svc.id },
                          {
                            onSuccess: () =>
                              showToast.success('Duplicated', 'Service copy created.'),
                          },
                        )
                      }
                    >
                      Duplicate
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'offers' && (
        <Card variant="outlined" padding="md" className="space-y-4">
          <div className="flex items-center justify-between">
            <Typography variant="h3" weight="bold" color="textPrimary">
              Promotional Offers
            </Typography>
            <Button variant="primary" size="sm" onClick={() => setOfferModalOpen(true)}>
              + New Offer
            </Button>
          </div>
          {offers.length === 0 ? (
            <Typography variant="caption" color="textSecondary">
              No active deals configured yet.
            </Typography>
          ) : (
            <div className="space-y-2.5">
              {offers.map((off) => (
                <div
                  key={off.id}
                  className="flex items-center justify-between rounded-xl border p-3"
                  style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                >
                  <Typography variant="body" weight="semibold" color="textPrimary">
                    {off.title}
                  </Typography>
                  <Badge variant="success" size="sm">
                    {off.discountValue}% OFF
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'bookings' && (
        <div className="space-y-3">
          {bookings.length === 0 ? (
            <Card variant="outlined" padding="lg">
              <EmptyState
                icon="calendar"
                title="No Booking Requests"
                description="Incoming booking inquiries for this listing appear here."
              />
            </Card>
          ) : (
            bookings.map((bk) => (
              <Card key={bk.id} variant="outlined" padding="md">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Typography variant="body" weight="bold" color="textPrimary">
                      Ref #{bk.bookingReference || bk.id.slice(-6)} · {bk.guestCount ?? 1} guests
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {bk.bookingDate ? formatDate(bk.bookingDate) : ''} · Status: {bk.status}
                    </Typography>
                  </div>
                  {(bk.status === 'REQUESTED' || bk.status === 'PENDING') && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => updateBooking.mutate({ requestId: bk.id, status: 'DECLINED' })}
                      >
                        Decline
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => updateBooking.mutate({ requestId: bk.id, status: 'ACCEPTED' })}
                      >
                        Accept
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'reviews' && (
        <div className="space-y-3">
          {reviews.length === 0 ? (
            <Card variant="outlined" padding="lg">
              <EmptyState
                icon="message-circle"
                title="No Reviews Yet"
                description="Traveler feedback after stays appears here."
              />
            </Card>
          ) : (
            reviews.map((rev) => (
              <Card key={rev.id} variant="outlined" padding="md" className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="success" size="sm">
                    {rev.rating} / 5 ★
                  </Badge>
                  {!rev.vendorReply && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setReplyReviewId(rev.id)}
                    >
                      Reply
                    </Button>
                  )}
                </div>
                {rev.comment && (
                  <Typography variant="body" color="textPrimary">
                    {rev.comment}
                  </Typography>
                )}
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'leads' && (
        <div className="space-y-3">
          {leads.length === 0 ? (
            <Card variant="outlined" padding="lg">
              <EmptyState
                icon="users"
                title="No Leads Yet"
                description="Traveler inquiries and callback requests appear here."
              />
            </Card>
          ) : (
            leads.map((lead, idx) => (
              <Card key={lead.id || idx} variant="outlined" padding="md">
                <Typography variant="body" weight="semibold" color="textPrimary">
                  Traveler Inquiry · {lead.status}
                </Typography>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Service Modal */}
      <Modal
        isOpen={serviceModalOpen}
        onClose={() => setServiceModalOpen(false)}
        title="Add Service Package"
      >
        <form onSubmit={handleAddService} className="space-y-4">
          <Input label="Service Name" value={svcName} onChangeText={setSvcName} />
          <Input label="Price (INR)" type="number" min="0" value={svcPrice} onChangeText={setSvcPrice} />
          <Input label="Description" value={svcDesc} onChangeText={setSvcDesc} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setServiceModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={createService.isPending}>
              Create Service
            </Button>
          </div>
        </form>
      </Modal>

      {/* Offer Modal */}
      <Modal
        isOpen={offerModalOpen}
        onClose={() => setOfferModalOpen(false)}
        title="Create Offer"
      >
        <form onSubmit={handleAddOffer} className="space-y-4">
          <Input label="Offer Title" value={offerTitle} onChangeText={setOfferTitle} />
          <Input
            label="Discount (%)"
            type="number"
            min="1"
            max="90"
            value={offerDiscount}
            onChangeText={setOfferDiscount}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOfferModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={createOffer.isPending}>
              Publish Offer
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reply Review Modal */}
      <Modal
        isOpen={Boolean(replyReviewId)}
        onClose={() => setReplyReviewId(null)}
        title="Reply to Review"
      >
        <form onSubmit={handleReplyReview} className="space-y-4">
          <Input
            label="Host Response"
            placeholder="Thank you for staying with us..."
            value={replyText}
            onChangeText={setReplyText}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReplyReviewId(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={replyReview.isPending}>
              Post Reply
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
