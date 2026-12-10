'use client';

import React, { useCallback, useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { vendorApi } from '@/api/vendor';
import {
  useUpdateVendorOffer,
  useVendorOfferDetail,
} from '@/hooks/useLocal';
import type { BusinessOffer } from '@/types/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/design-system/components/Card';
import { PageHeader } from '@/design-system/components/CompactShellPrimitives';
import { showConfirmDialog } from '@/stores/dialog.store';
import { BusinessDetailDrawer } from '@/features/vendor/BusinessDetailDrawer';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/components/Table';
import { Button } from '@/design-system/components/Button';
import { Badge } from '@/design-system/components/Badge';
import { Input } from '@/design-system/components/Input';
import { AppIcon } from '@/design-system/components/AppIcon';
import { BusinessNavTabs } from '@/features/vendor/BusinessNavTabs';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';

function getDiscountLabel(offer: BusinessOffer) {
  const value = offer.discountValue;
  if (value === undefined) return 'Special deal';
  if (offer.discountType === 'PERCENTAGE') return `${value}% off`;
  if (offer.discountType === 'FIXED' || offer.discountType === 'FIXED_AMOUNT') {
    return `${formatCurrency(value, offer.currency || 'INR')} off`;
  }
  return 'Special deal';
}

export default function OffersPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();

  const [offers, setOffers] = useState<BusinessOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState('15');
  const [isCreating, setIsCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingOffer, setEditingOffer] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editDiscountType, setEditDiscountType] = useState('PERCENTAGE');
  const [editDiscountValue, setEditDiscountValue] = useState('');

  const { data: fetchedOfferDetail } = useVendorOfferDetail(selectedOfferId);
  const updateOfferMutation = useUpdateVendorOffer();

  const selectedOffer =
    fetchedOfferDetail || offers.find((offer) => offer.id === selectedOfferId);

  const reloadOffers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await vendorApi.getOffers(id);
      setOffers(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    vendorApi
      .getOffers(id)
      .then(res => {
        if (!active) return;
        setOffers(res.data || []);
      })
      .catch(err => {
        console.error(err);
        setError('Could not load offers. Try refreshing the page.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsCreating(true);
    setError(null);
    try {
      await vendorApi.createOffer(id, {
        title: title.trim(),
        description: description.trim(),
        discountType,
        discountValue: Number(discountValue) || 10,
        status: 'active',
      });
      setTitle('');
      setDescription('');
      setDiscountValue('15');
      setShowForm(false);
      await reloadOffers();
      showToast.success('Offer created', 'The offer is now available to travelers.');
    } catch (error) {
      console.error(error);
      setError(error instanceof Error ? error.message : 'Could not create offer.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = (offerId: string) => {
    showConfirmDialog({
      title: 'Delete Offer',
      message: 'Are you sure you want to delete this special offer?',
      confirmLabel: 'Delete Offer',
      destructive: true,
      onConfirm: async () => {
        try {
          await vendorApi.deleteOffer(offerId);
          setSelectedOfferId(null);
          await reloadOffers();
          showToast.info('Offer deleted', 'The offer has been removed.');
        } catch (error) {
          console.error(error);
          setError(error instanceof Error ? error.message : 'Could not delete offer.');
        }
      },
    });
  };

  const handleToggleStatus = async (offerId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
      await vendorApi.updateOfferStatus(offerId, newStatus);
      await reloadOffers();
      showToast.success('Offer updated', `Offer ${newStatus}.`);
    } catch (error) {
      console.error(error);
      setError(error instanceof Error ? error.message : 'Could not update offer status.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <PageHeader
        pattern
        eyebrow="Promotions"
        title="Offers & Discounts"
        subtitle="Review seasonal promotions, discount values, and availability."
        backLabel="Businesses"
        onBack={() => router.push('/vendor')}
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowForm(!showForm)}
            className="text-xs font-semibold gap-1.5"
          >
            <span>{showForm ? 'Close Form' : '+ Add Special Offer'}</span>
          </Button>
        }
      />

      <BusinessNavTabs businessId={id} activeTab="offers" />

      {error ? (
        <p role="alert" className="rounded-lg border border-feedback-error bg-feedback-error px-3 py-2 text-xs text-error">
          {error}
        </p>
      ) : null}

      {showForm && (
        <Card className="border-default shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">Create New Promotional Offer</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateOffer} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Offer Headline"
                  placeholder="e.g. Early Bird Sunset Package - 15% OFF"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-secondary">
                      Discount Type
                    </label>
                    <select
                      className="h-10 rounded-control border border-default bg-surface px-3 text-xs font-medium text-primary focus:outline-none focus:ring-2"
                      value={discountType}
                      onChange={e => setDiscountType(e.target.value)}
                    >
                      <option value="PERCENTAGE">Percentage (%)</option>
                      <option value="FIXED_AMOUNT">Fixed Amount (₹)</option>
                    </select>
                  </div>
                  <Input
                    label="Value"
                    type="number"
                    value={discountValue}
                    onChange={e => setDiscountValue(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1">
                  Conditions &amp; Description
                </label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="e.g. Valid for bookings of 3 nights or more booked at least 14 days prior to check-in."
                  className="w-full h-20 p-2.5 rounded-control border border-default bg-surface text-xs text-primary focus:outline-none focus:ring-2"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={isCreating}>
                  {isCreating ? 'Publishing...' : 'Publish Offer'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <Card className="animate-pulse h-48 bg-surface-muted" />
      ) : (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold text-primary">Promotions</h2>
            <span className="text-xs text-secondary">{offers.length} total</span>
          </div>
          <Table className="min-w-[620px]">
            <TableHeader>
              <TableRow>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Offer</TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Discount</TableHead>
                <TableHead className="!h-9 !px-3 !py-2 text-[10px] uppercase tracking-wider">Status</TableHead>
                <TableHead className="!h-9 !px-2 !py-2">
                  <span className="sr-only">View details</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {offers.map(offer => (
                <TableRow
                  key={offer.id}
                  tabIndex={0}
                  aria-selected={selectedOfferId === offer.id}
                  onClick={() => {
                    setEditingOffer(false);
                    setSelectedOfferId(offer.id);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setEditingOffer(false);
                      setSelectedOfferId(offer.id);
                    }
                  }}
                  className="cursor-pointer outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-inset"
                  style={{
                    backgroundColor:
                      selectedOfferId === offer.id
                        ? 'var(--token-semantic-colors-interaction-primary-soft)'
                        : undefined,
                  }}
                >
                  <TableCell className="!px-3 !py-2.5">
                    <p className="text-xs font-semibold text-primary">{offer.title}</p>
                    <p className="mt-0.5 max-w-lg truncate text-[10px] text-tertiary">
                      {offer.description || offer.terms || 'No conditions listed'}
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap !px-3 !py-2.5 text-xs font-semibold text-primary">
                    {getDiscountLabel(offer)}
                  </TableCell>
                  <TableCell className="!px-3 !py-2.5">
                    <Badge variant={offer.status === 'active' ? 'success' : offer.status === 'expired' ? 'danger' : 'neutral'} size="sm">
                      {offer.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="!px-2 !py-2.5">
                    <AppIcon name="chevron-right" size={14} color="var(--token-semantic-colors-text-tertiary)" />
                  </TableCell>
                </TableRow>
              ))}

              {offers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="!py-8 text-center text-xs text-secondary">
                    No offers yet. Add a promotion to show it to travelers.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <p className="px-3 pt-2 text-xs text-tertiary">Showing {offers.length} offers</p>
        </div>
      )}

      {selectedOffer ? (
        <BusinessDetailDrawer
          eyebrow="Offer details"
          title={selectedOffer.title}
          subtitle={`Created ${selectedOffer.createdAt ? formatDate(selectedOffer.createdAt) : 'date unavailable'}`}
          onClose={() => {
            setEditingOffer(false);
            setSelectedOfferId(null);
          }}
          headerActions={
            <Badge variant={selectedOffer.status === 'active' ? 'success' : selectedOffer.status === 'expired' ? 'danger' : 'neutral'}>
              {selectedOffer.status}
            </Badge>
          }
          footer={
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingOffer(false);
                  setSelectedOfferId(null);
                }}
              >
                Close
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setEditTitle(selectedOffer.title || '');
                  setEditDescription(selectedOffer.description || '');
                  setEditDiscountType(selectedOffer.discountType || 'PERCENTAGE');
                  setEditDiscountValue(String(selectedOffer.discountValue ?? ''));
                  setEditingOffer((v) => !v);
                }}
              >
                {editingOffer ? 'Cancel Edit' : 'Edit Offer'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void handleToggleStatus(selectedOffer.id, selectedOffer.status)}
              >
                {selectedOffer.status === 'active' ? 'Pause offer' : 'Activate offer'}
              </Button>
              <Button variant="danger" size="sm" onClick={() => void handleDelete(selectedOffer.id)}>
                Delete
              </Button>
            </>
          }
        >
          {editingOffer ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateOfferMutation.mutate(
                  {
                    offerId: selectedOffer.id,
                    businessId: id,
                    data: {
                      title: editTitle.trim(),
                      description: editDescription.trim(),
                      discountType: editDiscountType,
                      discountValue: Number(editDiscountValue) || 0,
                    },
                  },
                  {
                    onSuccess: () => {
                      setEditingOffer(false);
                      void reloadOffers();
                      showToast.success('Offer Updated', 'Changes saved to promotion.');
                    },
                    onError: (err) => showToast.fromError(err, 'Offer Update Failed'),
                  },
                );
              }}
              className="space-y-3"
            >
              <Input label="Offer Headline" value={editTitle} onChangeText={setEditTitle} required />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Type</label>
                  <select
                    value={editDiscountType}
                    onChange={(e) => setEditDiscountType(e.target.value)}
                    className="w-full h-10 rounded-control border border-default bg-surface px-3 text-xs"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED_AMOUNT">Fixed Amount (₹)</option>
                  </select>
                </div>
                <Input
                  label="Discount Value"
                  type="number"
                  value={editDiscountValue}
                  onChangeText={setEditDiscountValue}
                  required
                />
              </div>
              <Input
                label="Description"
                value={editDescription}
                onChangeText={setEditDescription}
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={updateOfferMutation.isPending}
                >
                  Save Offer
                </Button>
              </div>
            </form>
          ) : (
          <div className="space-y-4">
            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
              <p className="text-[10px] font-bold uppercase tracking-wider text-tertiary">Discount</p>
              <p className="mt-1 text-2xl font-bold text-primary">{getDiscountLabel(selectedOffer)}</p>
              <p className="mt-1 text-xs text-secondary">
                {selectedOffer.discountType.replace(/_/g, ' ').toLowerCase()}
              </p>
            </div>
            <section>
              <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-tertiary">Description</h3>
              <p className="whitespace-pre-wrap rounded-xl border p-3 text-sm leading-relaxed text-primary"
                style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                {selectedOffer.description || 'No description provided.'}
              </p>
            </section>
            <section className="space-y-2">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-tertiary">Conditions</h3>
              <p className="rounded-xl border p-3 text-xs leading-relaxed text-secondary"
                style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                {selectedOffer.terms || 'No conditions listed.'}
              </p>
              <p className="rounded-xl border p-3 text-xs leading-relaxed text-secondary"
                style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                {selectedOffer.redemptionInstructions || 'No redemption instructions listed.'}
              </p>
            </section>
            <dl className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border p-3" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                <dt className="text-[10px] uppercase tracking-wide text-tertiary">Starts</dt>
                <dd className="mt-1 text-xs font-semibold text-primary">{formatDate(selectedOffer.startAt)}</dd>
              </div>
              <div className="rounded-lg border p-3" style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}>
                <dt className="text-[10px] uppercase tracking-wide text-tertiary">Ends</dt>
                <dd className="mt-1 text-xs font-semibold text-primary">{formatDate(selectedOffer.endAt)}</dd>
              </div>
            </dl>
          </div>
          )}
        </BusinessDetailDrawer>
      ) : null}
    </div>
  );
}
