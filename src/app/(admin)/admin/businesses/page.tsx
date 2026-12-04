'use client';

import React, { useMemo, useState } from 'react';
import {
  useAdminBusinesses,
  useAdminMediaQueue,
  useAdminVendors,
  useReviewMedia,
  useSuspendVendor,
  useVerifyBusiness,
} from '@/hooks/useLocal';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { Business, BusinessMedia, VendorProfile } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type AdminTab = 'VERIFY' | 'MEDIA' | 'VENDORS';
type BizFilter = 'ALL' | 'PENDING' | 'VERIFIED' | 'REJECTED';

function normalizeStatus(status?: string): 'VERIFIED' | 'REJECTED' | 'PENDING' {
  const s = String(status || '').toUpperCase();
  if (s === 'VERIFIED' || s === 'APPROVED') return 'VERIFIED';
  if (s === 'REJECTED' || s === 'REVOKED') return 'REJECTED';
  return 'PENDING';
}

export default function AdminBusinessesPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('VERIFY');
  const [bizFilter, setBizFilter] = useState<BizFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectBiz, setInspectBiz] = useState<Business | null>(null);
  const [rejectBizId, setRejectBizId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data: businesses = [], isLoading: loadingBiz, refetch: refetchBiz } =
    useAdminBusinesses(1);
  const { data: mediaQueue = [], isLoading: loadingMedia, refetch: refetchMedia } =
    useAdminMediaQueue();
  const { data: vendors = [], isLoading: loadingVendors, refetch: refetchVendors } =
    useAdminVendors(1);

  const verifyBusiness = useVerifyBusiness();
  const reviewMedia = useReviewMedia();
  const suspendVendor = useSuspendVendor();

  const filteredBusinesses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return businesses.filter((b) => {
      const st = normalizeStatus(b.verificationStatus);
      if (bizFilter !== 'ALL' && st !== bizFilter) return false;
      if (!q) return true;
      return (
        b.businessName.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q)
      );
    });
  }, [businesses, bizFilter, searchQuery]);

  const handleApproveBiz = (businessId: string) => {
    verifyBusiness.mutate(
      { id: businessId, status: 'VERIFIED' },
      {
        onSuccess: () => {
          showToast.success('Approved', 'Business verified and live in Explore.');
          void refetchBiz();
        },
      },
    );
  };

  const handleRejectBiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectBizId) return;
    verifyBusiness.mutate(
      {
        id: rejectBizId,
        status: 'REJECTED',
        rejectionReason: rejectReason.trim() || 'Incomplete KYC documentation',
      },
      {
        onSuccess: () => {
          setRejectBizId(null);
          setRejectReason('');
          showToast.info('Rejected', 'Listing marked as rejected.');
          void refetchBiz();
        },
      },
    );
  };

  const handleMediaAction = (
    mediaId: string,
    status: 'APPROVED' | 'REJECTED' | 'HIDDEN',
  ) => {
    reviewMedia.mutate(
      { id: mediaId, status },
      {
        onSuccess: () => {
          showToast.success('Moderated', `Media status set to ${status}.`);
          void refetchMedia();
        },
      },
    );
  };

  const handleToggleVendor = (v: VendorProfile) => {
    const currentlySuspended = String(v.status || '').toUpperCase() === 'SUSPENDED';
    showConfirmDialog({
      title: currentlySuspended ? 'Reinstate Vendor?' : 'Suspend Vendor?',
      message: `Confirm suspending or reviewing standing for ${v.email || v.id}.`,
      confirmLabel: currentlySuspended ? 'Done' : 'Suspend',
      destructive: !currentlySuspended,
      onConfirm: () => {
        suspendVendor.mutate(v.id, {
          onSuccess: () => {
            showToast.info('Updated', 'Vendor status updated.');
            void refetchVendors();
          },
        });
      },
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Businesses & Trust Operations
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Verify marketplace partners, moderate media uploads, and manage vendor standing.
          </Typography>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void refetchBiz();
            void refetchMedia();
            void refetchVendors();
          }}
          leftIcon={<AppIcon name="refresh-cw" size={14} />}
        >
          Refresh Queues
        </Button>
      </div>

      {/* KPI Strip */}
      <GlassCard variant="prominent" padding="md">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 tabular-nums">
          <div>
            <Typography variant="caption" color="textSecondary">
              TOTAL BUSINESSES
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {businesses.length}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              MEDIA MODERATION QUEUE
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {mediaQueue.length}
            </Typography>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              REGISTERED VENDORS
            </Typography>
            <Typography variant="h2" weight="bold" color="textPrimary">
              {vendors.length}
            </Typography>
          </div>
        </div>
      </GlassCard>

      <SegmentedTabs<AdminTab>
        tabs={[
          { key: 'VERIFY', label: `Businesses (${businesses.length})` },
          { key: 'MEDIA', label: `Media Queue (${mediaQueue.length})` },
          { key: 'VENDORS', label: `Vendors (${vendors.length})` },
        ]}
        activeKey={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'VERIFY' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <Input
                placeholder="Search businesses or cities..."
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </div>
            <div className="sm:col-span-6 flex flex-wrap gap-2">
              {(['ALL', 'PENDING', 'VERIFIED', 'REJECTED'] as BizFilter[]).map((f) => (
                <Button
                  key={f}
                  size="sm"
                  variant={bizFilter === f ? 'primary' : 'outline'}
                  onClick={() => setBizFilter(f)}
                >
                  {f}
                </Button>
              ))}
            </div>
          </div>

          {loadingBiz && businesses.length === 0 ? (
            <Skeleton height={220} />
          ) : filteredBusinesses.length === 0 ? (
            <Card variant="outlined" padding="lg">
              <EmptyState
                icon="briefcase"
                title="No Businesses Match"
                description="Try switching status filter or search query."
              />
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredBusinesses.map((biz) => {
                const st = normalizeStatus(biz.verificationStatus);
                return (
                  <Card key={biz.id} variant="outlined" padding="md">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <Typography variant="body" weight="bold" color="textPrimary">
                            {biz.businessName}
                          </Typography>
                          <Badge
                            variant={
                              st === 'VERIFIED'
                                ? 'success'
                                : st === 'REJECTED'
                                  ? 'danger'
                                  : 'warning'
                            }
                            size="sm"
                          >
                            {st}
                          </Badge>
                        </div>
                        <Typography variant="caption" color="textSecondary">
                          {biz.city}, {biz.country} · {String(biz.category).toUpperCase()}
                        </Typography>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setInspectBiz(biz)}
                        >
                          Inspect
                        </Button>
                        {st !== 'VERIFIED' && (
                          <Button
                            size="sm"
                            variant="primary"
                            isLoading={verifyBusiness.isPending}
                            onClick={() => handleApproveBiz(biz.id)}
                          >
                            Approve
                          </Button>
                        )}
                        {st !== 'REJECTED' && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setRejectBizId(biz.id)}
                          >
                            Reject
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'MEDIA' && (
        loadingMedia && mediaQueue.length === 0 ? (
          <Skeleton height={200} />
        ) : mediaQueue.length === 0 ? (
          <Card variant="outlined" padding="lg">
            <EmptyState
              icon="image"
              title="Media Queue Clear"
              description="All partner images and videos have been reviewed."
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mediaQueue.map((item: BusinessMedia) => (
              <Card key={item.id} variant="outlined" padding="md" className="space-y-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.url}
                  alt={item.altText || 'Moderation target'}
                  className="h-44 w-full rounded-xl object-cover"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => handleMediaAction(item.id, 'REJECTED')}
                  >
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => handleMediaAction(item.id, 'APPROVED')}
                  >
                    Approve
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )
      )}

      {activeTab === 'VENDORS' && (
        loadingVendors && vendors.length === 0 ? (
          <Skeleton height={200} />
        ) : (
          <div className="space-y-3">
            {vendors.map((v) => {
              const suspended = String(v.status || '').toUpperCase() === 'SUSPENDED';
              return (
                <Card key={v.id} variant="outlined" padding="md">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <Typography variant="body" weight="bold" color="textPrimary">
                        {v.email || v.id}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        Status: {(v.status || 'ACTIVE').toUpperCase()}
                      </Typography>
                    </div>
                    <Button
                      size="sm"
                      variant={suspended ? 'primary' : 'danger'}
                      onClick={() => handleToggleVendor(v)}
                    >
                      {suspended ? 'Reinstate' : 'Suspend'}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      )}

      {/* Inspect Modal */}
      <Modal
        isOpen={Boolean(inspectBiz)}
        onClose={() => setInspectBiz(null)}
        title={inspectBiz?.businessName || 'Business Inspection'}
      >
        {inspectBiz && (
          <div className="space-y-3 text-sm">
            <p className="text-text-secondary">
              <strong>Address:</strong> {inspectBiz.address}, {inspectBiz.city}, {inspectBiz.country}
            </p>
            {inspectBiz.description && (
              <p className="text-text-primary">{inspectBiz.description}</p>
            )}
            <p className="text-text-secondary">
              <strong>KYC State:</strong> {inspectBiz.kycState || 'Not submitted'}
            </p>
          </div>
        )}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectBizId)}
        onClose={() => setRejectBizId(null)}
        title="Reject Business Verification"
      >
        <form onSubmit={handleRejectBiz} className="space-y-4">
          <Input
            label="Rejection Reason"
            placeholder="Explain missing documents or address discrepancy..."
            value={rejectReason}
            onChangeText={setRejectReason}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRejectBizId(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" isLoading={verifyBusiness.isPending}>
              Confirm Reject
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
