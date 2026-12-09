'use client';

import React, { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { BusinessNavTabs } from '@/features/vendor/BusinessNavTabs';
import {
  GeoCascadingSelects,
  type GeoLocationSelection,
} from '@/features/vendor/GeoCascadingSelects';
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
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { PageHeader } from '@/design-system/components/CompactShellPrimitives';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { KpiStrip, type KpiStripItem } from '@/design-system/components/StatCard';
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
  const [editDetailsOpen, setEditDetailsOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editGeo, setEditGeo] = useState<GeoLocationSelection>({
    countryIso2: '',
    countryName: '',
    stateCode: '',
    stateName: '',
    city: '',
  });

  const { data: business, isLoading, refetch } = useVendorBusinessDetail(businessId);
  const { data: services = [], isLoading: loadingServices } = useVendorServices(
    businessId,
    tab === 'services' || tab === 'overview',
  );
  const { data: offers = [], isLoading: loadingOffers } = useVendorOffers(
    businessId,
    tab === 'offers',
  );
  const { data: bookings = [], isLoading: loadingBookings } = useVendorBookingRequests(
    businessId,
    tab === 'bookings',
  );
  const { data: reviews = [], isLoading: loadingReviews } = useVendorReviews(
    businessId,
    tab === 'reviews',
  );
  const { data: leads = [], isLoading: loadingLeads } = useVendorLeads(
    businessId,
    tab === 'leads',
  );

  const requestVerify = useRequestBusinessVerification();
  const updateBusiness = useUpdateVendorBusiness();
  const createService = useCreateVendorService();
  const duplicateService = useDuplicateVendorService();
  const createOffer = useCreateVendorOffer();
  const replyReview = useReplyToReview();
  const updateBooking = useUpdateBookingRequestStatus();

  const kpis = useMemo<KpiStripItem[]>(() => {
    const verified = String(business?.verificationStatus || '').toUpperCase() === 'VERIFIED';
    return [
      {
        label: 'Verification',
        value: verified ? 'Verified' : String(business?.verificationStatus || 'Pending'),
        tone: verified ? 'success' : 'warning',
      },
      {
        label: 'Completeness',
        value: `${business?.completenessScore ?? 0}%`,
        tone: 'accent',
      },
      {
        label: 'Services',
        value: services.length,
        tone: 'neutral',
      },
      {
        label: 'Rating',
        value: business?.rating ? `${business.rating.toFixed(1)} ★` : '—',
        tone: 'neutral',
      },
    ];
  }, [business, services.length]);

  if (isLoading && !business) {
    return (
      <div className="space-y-4">
        <Skeleton height={48} />
        <Skeleton height={180} />
      </div>
    );
  }

  if (!business) {
    return (
      <Card variant="outlined" padding="md">
        <EmptyState
          compact
          contained={false}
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

  const openEditDetails = () => {
    if (!business) return;
    setEditName(business.businessName || '');
    setEditDesc(business.description || '');
    setEditAddress(business.address || '');
    setEditGeo({
      countryIso2: '',
      countryName: business.country || 'India',
      stateCode: '',
      stateName: business.state || '',
      city: business.city || '',
      lat: business.latitude,
      lng: business.longitude,
    });
    setEditDetailsOpen(true);
  };

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!business) return;
    if (!editName.trim() || !editAddress.trim() || !editGeo.city.trim()) {
      showToast.warning('Missing Info', 'Business name, street address, and city are required.');
      return;
    }
    updateBusiness.mutate(
      {
        id: business.id,
        data: {
          businessName: editName.trim(),
          description: editDesc.trim() || undefined,
          address: editAddress.trim(),
          city: editGeo.city.trim(),
          state: editGeo.stateName.trim() || undefined,
          country: editGeo.countryName.trim() || business.country || 'India',
          ...(typeof editGeo.lat === 'number' ? { latitude: editGeo.lat } : {}),
          ...(typeof editGeo.lng === 'number' ? { longitude: editGeo.lng } : {}),
        },
      },
      {
        onSuccess: () => {
          setEditDetailsOpen(false);
          showToast.success('Updated', 'Listing location & details saved.');
          void refetch();
        },
        onError: (err) => showToast.fromError(err, 'Update Failed'),
      },
    );
  };

  const verified = String(business.verificationStatus || '').toUpperCase() === 'VERIFIED';
  const currentlyOpen = business.isOpen !== false && business.status !== 'inactive';

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={`${business.city}${business.country ? `, ${business.country}` : ''} · ${String(business.category).toUpperCase()}`}
        title={business.businessName}
        backLabel="Vendor Hub"
        onBack={() => router.push('/vendor')}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              isLoading={updateBusiness.isPending}
              onClick={() =>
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
                )
              }
            >
              {currentlyOpen ? 'Pause Listing' : 'Open Listing'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/discover/business/${business.id}?preview=vendor`)}
            >
              Preview
            </Button>
            {!verified ? (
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
                Verify KYC
              </Button>
            ) : null}
          </div>
        }
      />

      <BusinessNavTabs businessId={businessId} activeTab="details" />

      <ScrollableTabs<PortalTab>
        tabs={[
          { key: 'overview', label: 'Overview' },
          { key: 'services', label: 'Services' },
          { key: 'offers', label: 'Offers' },
          { key: 'bookings', label: 'Bookings' },
          { key: 'reviews', label: 'Reviews' },
          { key: 'leads', label: 'Leads' },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {tab === 'overview' ? (
        <div className="space-y-3">
          <KpiStrip items={kpis} ariaLabel="Listing summary metrics" />
          <Card variant="outlined" padding="md" className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Typography variant="h3" weight="bold" color="textPrimary">
                Listing Details
              </Typography>
              <Button size="sm" variant="outline" onClick={openEditDetails}>
                Edit Location &amp; Info
              </Button>
            </div>
            <Typography variant="caption" color="textSecondary">
              Address: {[business.address, business.city, business.state, business.country].filter(Boolean).join(', ') || '—'}
            </Typography>
            {business.description ? (
              <Typography variant="body" color="textPrimary">
                {business.description}
              </Typography>
            ) : null}
          </Card>
        </div>
      ) : null}

      {tab === 'services' ? (
        <Card variant="outlined" padding="md" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Typography variant="h3" weight="bold" color="textPrimary">
              Bookable Services ({services.length})
            </Typography>
            <Button variant="primary" size="sm" onClick={() => setServiceModalOpen(true)}>
              + Add Service
            </Button>
          </div>
          {loadingServices ? (
            <Skeleton height={120} />
          ) : services.length === 0 ? (
            <EmptyState
              compact
              contained={false}
              icon="tag"
              title="No Services Published"
              description="Add rooms, menus, rentals, or tour packages for travelers to book."
              actionLabel="Add Service"
              onAction={() => setServiceModalOpen(true)}
            />
          ) : (
            <div className="space-y-2">
              {services.map((svc) => (
                <div
                  key={svc.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
                  style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                >
                  <div className="min-w-0">
                    <Typography variant="body" weight="bold" color="textPrimary">
                      {svc.name || svc.serviceName}
                    </Typography>
                    {svc.description ? (
                      <Typography variant="caption" color="textSecondary">
                        {svc.description}
                      </Typography>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Typography variant="body" weight="bold" color="textPrimary" className="tabular-nums">
                      {formatCurrency(
                        (svc.basePriceMinor ?? svc.priceMinor ?? 0) / 100,
                        svc.currency || 'INR',
                      )}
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
      ) : null}

      {tab === 'offers' ? (
        <Card variant="outlined" padding="md" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Typography variant="h3" weight="bold" color="textPrimary">
              Promotional Offers ({offers.length})
            </Typography>
            <Button variant="primary" size="sm" onClick={() => setOfferModalOpen(true)}>
              + New Offer
            </Button>
          </div>
          {loadingOffers ? (
            <Skeleton height={120} />
          ) : offers.length === 0 ? (
            <EmptyState
              compact
              contained={false}
              icon="tag"
              title="No Active Offers"
              description="Create seasonal discounts or promotional packages."
              actionLabel="New Offer"
              onAction={() => setOfferModalOpen(true)}
            />
          ) : (
            <div className="space-y-2">
              {offers.map((off) => (
                <div
                  key={off.id}
                  className="flex items-center justify-between rounded-lg border p-3"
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
      ) : null}

      {tab === 'bookings' ? (
        loadingBookings ? (
          <Skeleton height={140} />
        ) : bookings.length === 0 ? (
          <Card variant="outlined" padding="md">
            <EmptyState
              compact
              contained={false}
              icon="calendar"
              title="No Booking Requests"
              description="Incoming booking inquiries for this listing appear here."
            />
          </Card>
        ) : (
          <div className="space-y-2">
            {bookings.map((bk) => (
              <Card key={bk.id} variant="outlined" padding="sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Typography variant="body" weight="bold" color="textPrimary">
                      Ref #{bk.bookingReference || bk.id.slice(-6)} · {bk.guestCount ?? 1} guests
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {bk.bookingDate ? formatDate(bk.bookingDate) : ''} · Status: {bk.status}
                    </Typography>
                  </div>
                  {bk.status === 'REQUESTED' || bk.status === 'PENDING' ? (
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
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
        )
      ) : null}

      {tab === 'reviews' ? (
        loadingReviews ? (
          <Skeleton height={140} />
        ) : reviews.length === 0 ? (
          <Card variant="outlined" padding="md">
            <EmptyState
              compact
              contained={false}
              icon="message-circle"
              title="No Reviews Yet"
              description="Traveler feedback after stays appears here."
            />
          </Card>
        ) : (
          <div className="space-y-2">
            {reviews.map((rev) => (
              <Card key={rev.id} variant="outlined" padding="sm" className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Badge variant="success" size="sm">
                    {rev.rating} / 5 ★
                  </Badge>
                  {!rev.vendorReply ? (
                    <Button size="sm" variant="outline" onClick={() => setReplyReviewId(rev.id)}>
                      Reply
                    </Button>
                  ) : null}
                </div>
                {rev.comment ? (
                  <Typography variant="body" color="textPrimary">
                    {rev.comment}
                  </Typography>
                ) : null}
              </Card>
            ))}
          </div>
        )
      ) : null}

      {tab === 'leads' ? (
        loadingLeads ? (
          <Skeleton height={140} />
        ) : leads.length === 0 ? (
          <Card variant="outlined" padding="md">
            <EmptyState
              compact
              contained={false}
              icon="users"
              title="No Leads Yet"
              description="Traveler inquiries and callback requests appear here."
            />
          </Card>
        ) : (
          <div className="space-y-2">
            {leads.map((lead, idx) => (
              <Card key={lead.id || idx} variant="outlined" padding="sm">
                <Typography variant="body" weight="semibold" color="textPrimary">
                  Traveler Inquiry · {lead.status}
                </Typography>
              </Card>
            ))}
          </div>
        )
      ) : null}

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

      <Modal
        isOpen={editDetailsOpen}
        onClose={() => setEditDetailsOpen(false)}
        title="Edit Listing Location & Info"
        size="lg"
      >
        <form onSubmit={handleSaveDetails} className="space-y-4">
          <Input
            label="Business Name *"
            value={editName}
            onChangeText={setEditName}
          />
          <Input
            label="Street Address *"
            value={editAddress}
            onChangeText={setEditAddress}
          />
          <GeoCascadingSelects value={editGeo} onChange={setEditGeo} />
          <Input
            label="Description"
            value={editDesc}
            onChangeText={setEditDesc}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditDetailsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={updateBusiness.isPending}>
              Save Details
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
