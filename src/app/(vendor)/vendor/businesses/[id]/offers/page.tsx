'use client';

import React, { useCallback, useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { vendorApi } from '@/api/vendor';
import type { BusinessOffer } from '@/types/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/design-system/components/Card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/components/Table';
import { Button } from '@/design-system/components/Button';
import { Badge } from '@/design-system/components/Badge';
import { Input } from '@/design-system/components/Input';
import { BusinessNavTabs } from '@/features/vendor/BusinessNavTabs';

export default function OffersPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();

  const [offers, setOffers] = useState<BusinessOffer[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState('15');
  const [isCreating, setIsCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);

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
    } catch (error) {
      console.error(error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (offerId: string) => {
    if (!confirm('Are you sure you want to delete this special offer?')) return;
    try {
      await vendorApi.deleteOffer(offerId);
      await reloadOffers();
    } catch (error) {
      console.error(error);
    }
  };

  const handleToggleStatus = async (offerId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
      await vendorApi.updateOfferStatus(offerId, newStatus);
      await reloadOffers();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => router.push('/vendor')}>
            &larr; Back
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary">
              Special Offers &amp; Group Discounts
            </h1>
            <p className="text-xs text-secondary mt-0.5">
              Incentivize group getaways and advance bookings with promotional badges.
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          onClick={() => setShowForm(!showForm)}
          className="text-xs font-semibold gap-1.5"
        >
          <span>{showForm ? 'Close Form' : '+ Add Special Offer'}</span>
        </Button>
      </div>

      <BusinessNavTabs businessId={id} activeTab="offers" />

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
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Promotion Details</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {offers.map(offer => (
                <TableRow key={offer.id}>
                  <TableCell>
                    <div className="font-bold text-sm text-primary">
                      {offer.title}
                    </div>
                    {offer.description && (
                      <div className="text-xs text-secondary mt-0.5">
                        {offer.description}
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="font-bold text-xs text-success">
                    {offer.discountValue
                      ? `${offer.discountValue}${offer.discountType === 'FIXED_AMOUNT' ? '₹' : '%'}`
                      : 'Special Deal'}
                  </TableCell>

                  <TableCell>
                    <Badge variant={offer.status === 'active' ? 'success' : 'default'} className="text-xs">
                      {offer.status}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-right space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleStatus(offer.id, offer.status)}
                      className="text-xs"
                    >
                      {offer.status === 'active' ? 'Pause' : 'Activate'}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDelete(offer.id)}
                      className="text-xs"
                    >
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}

              {offers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12 text-xs text-secondary">
                    No active offers yet. Create your first promotion to boost booking volume!
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
