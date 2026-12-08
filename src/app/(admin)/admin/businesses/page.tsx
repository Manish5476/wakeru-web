'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { localAdminApi } from '@/api/admin';
import { queryKeys } from '@/hooks/queryKeys';
import { useDebouncedValue } from '@/hooks/useDebounce';
import {
  useAdminBusinessDetail,
  useAdminBusinessesPaged,
  useAdminBusinessSection,
  useAdminOverview,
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
import {
  ChipFilterStrip,
  FilterBar,
  PageHeader,
  ResponsiveDataView,
  type ResponsiveColumn,
} from '@/design-system/components/CompactShellPrimitives';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { KpiStrip, type KpiStripItem } from '@/design-system/components/StatCard';
import { Typography } from '@/design-system/components/Typography';

type AdminTab = 'VERIFY' | 'MEDIA' | 'VENDORS';
type BizFilter = 'ALL' | 'PENDING' | 'VERIFIED' | 'REJECTED';
type InspectSection = 'overview' | 'services' | 'media' | 'verifications';

function normalizeStatus(status?: string): 'VERIFIED' | 'REJECTED' | 'PENDING' {
  const s = String(status || '').toUpperCase();
  if (s === 'VERIFIED' || s === 'APPROVED') return 'VERIFIED';
  if (s === 'REJECTED' || s === 'REVOKED') return 'REJECTED';
  return 'PENDING';
}

function statusBadgeVariant(status: 'VERIFIED' | 'REJECTED' | 'PENDING') {
  if (status === 'VERIFIED') return 'success' as const;
  if (status === 'REJECTED') return 'danger' as const;
  return 'warning' as const;
}

export default function AdminBusinessesPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('VERIFY');

  const [bizFilter, setBizFilter] = useState<BizFilter>('ALL');
  const [bizSearch, setBizSearch] = useState('');
  const debouncedBizSearch = useDebouncedValue(bizSearch.trim(), 250);
  const [bizPage, setBizPage] = useState(1);

  const [mediaPage, setMediaPage] = useState(1);
  const [vendorSearch, setVendorSearch] = useState('');
  const debouncedVendorSearch = useDebouncedValue(vendorSearch.trim(), 250);
  const [vendorPage, setVendorPage] = useState(1);

  const [inspectId, setInspectId] = useState<string | null>(null);
  const [inspectSection, setInspectSection] = useState<InspectSection>('overview');
  const [rejectBizId, setRejectBizId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const overviewQuery = useAdminOverview();
  const overview = overviewQuery.data?.data;

  const businessesQuery = useAdminBusinessesPaged({
    page: bizPage,
    limit: 20,
    status: bizFilter === 'ALL' ? undefined : bizFilter.toLowerCase(),
    search: debouncedBizSearch || undefined,
    enabled: activeTab === 'VERIFY',
  });

  const mediaQuery = useQuery({
    queryKey: queryKeys.local.adminMediaQueue({ page: mediaPage, limit: 20 }),
    queryFn: ({ signal }) =>
      localAdminApi.getMediaQueue({ page: mediaPage, limit: 20, view: 'summary', signal }),
    enabled: activeTab === 'MEDIA',
    placeholderData: keepPreviousData,
  });

  const vendorsQuery = useQuery({
    queryKey: queryKeys.local.adminVendors(vendorPage, {
      limit: 20,
      search: debouncedVendorSearch || undefined,
    }),
    queryFn: ({ signal }) =>
      localAdminApi.getVendors({
        page: vendorPage,
        limit: 20,
        search: debouncedVendorSearch || undefined,
        signal,
      }),
    enabled: activeTab === 'VENDORS',
    placeholderData: keepPreviousData,
  });

  const detailQuery = useAdminBusinessDetail(inspectId || undefined, 'summary');
  const sectionQuery = useAdminBusinessSection(
    inspectId || undefined,
    inspectSection === 'overview' ? undefined : inspectSection,
    1,
    Boolean(inspectId && inspectSection !== 'overview'),
  );

  const verifyBusiness = useVerifyBusiness();
  const reviewMedia = useReviewMedia();
  const suspendVendor = useSuspendVendor();

  const businesses = businessesQuery.data?.data ?? [];
  const bizPagination = businessesQuery.data?.pagination;
  const mediaQueue = mediaQuery.data?.data ?? [];
  const mediaPagination = mediaQuery.data?.pagination;
  const vendors = vendorsQuery.data?.data ?? [];
  const vendorPagination = vendorsQuery.data?.pagination;

  const kpiItems = useMemo<KpiStripItem[]>(
    () => [
      {
        label: 'Businesses',
        value: overview?.totalBusinesses ?? (bizPagination?.total ?? businesses.length),
        hint: `${overview?.verifiedBusinesses ?? 0} verified`,
        tone: 'neutral',
      },
      {
        label: 'Pending KYC',
        value: overview?.pendingBusinesses ?? 0,
        tone: (overview?.pendingBusinesses ?? 0) > 0 ? 'warning' : 'success',
      },
      {
        label: 'Media Queue',
        value: overview?.pendingMedia ?? mediaQueue.length,
        tone: (overview?.pendingMedia ?? 0) > 0 ? 'warning' : 'neutral',
      },
      {
        label: 'Vendors',
        value: overview?.totalVendors ?? (vendorPagination?.total ?? vendors.length),
        tone: 'accent',
      },
    ],
    [overview, bizPagination?.total, businesses.length, mediaQueue.length, vendorPagination?.total, vendors.length],
  );

  const handleRefresh = () => {
    void overviewQuery.refetch();
    if (activeTab === 'VERIFY') void businessesQuery.refetch();
    if (activeTab === 'MEDIA') void mediaQuery.refetch();
    if (activeTab === 'VENDORS') void vendorsQuery.refetch();
  };

  const handleApproveBiz = useCallback(
    (businessId: string) => {
      verifyBusiness.mutate(
        { id: businessId, status: 'VERIFIED' },
        {
          onSuccess: () => {
            showToast.success('Approved', 'Business verified and live in Explore.');
            void businessesQuery.refetch();
            void overviewQuery.refetch();
            if (inspectId === businessId) void detailQuery.refetch();
          },
        },
      );
    },
    [verifyBusiness, businessesQuery, overviewQuery, inspectId, detailQuery],
  );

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
          void businessesQuery.refetch();
          void overviewQuery.refetch();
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
          void mediaQuery.refetch();
          void overviewQuery.refetch();
        },
      },
    );
  };

  const handleToggleVendor = useCallback(
    (v: VendorProfile) => {
      const currentlySuspended = String(v.status || '').toUpperCase() === 'SUSPENDED';
      showConfirmDialog({
        title: currentlySuspended ? 'Reinstate Vendor?' : 'Suspend Vendor?',
        message: `Confirm updating standing for ${v.email || v.id}.`,
        confirmLabel: currentlySuspended ? 'Reinstate' : 'Suspend',
        destructive: !currentlySuspended,
        onConfirm: () => {
          suspendVendor.mutate(v.id, {
            onSuccess: () => {
              showToast.info('Updated', 'Vendor status updated.');
              void vendorsQuery.refetch();
            },
          });
        },
      });
    },
    [suspendVendor, vendorsQuery],
  );

  const bizColumns = useMemo<ResponsiveColumn<Business>[]>(
    () => [
      {
        key: 'business',
        header: 'Business',
        renderCell: (biz) => (
          <div className="min-w-0">
            <Typography variant="body" weight="semibold" color="textPrimary">
              {biz.businessName}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {biz.city}, {biz.country} · {String(biz.category || '').toUpperCase()}
            </Typography>
          </div>
        ),
      },
      {
        key: 'kyc',
        header: 'KYC',
        hideBelowLg: true,
        renderCell: (biz) => (
          <Typography variant="caption" color="textSecondary">
            {biz.kycState || 'Not submitted'}
          </Typography>
        ),
      },
      {
        key: 'status',
        header: 'Verification',
        renderCell: (biz) => {
          const st = normalizeStatus(biz.verificationStatus);
          return (
            <Badge variant={statusBadgeVariant(st)} size="sm">
              {st}
            </Badge>
          );
        },
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        renderCell: (biz) => {
          const st = normalizeStatus(biz.verificationStatus);
          return (
            <div className="flex flex-wrap justify-end gap-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setInspectId(biz.id);
                  setInspectSection('overview');
                }}
              >
                Inspect
              </Button>
              {st !== 'VERIFIED' ? (
                <Button
                  size="sm"
                  variant="primary"
                  isLoading={verifyBusiness.isPending}
                  onClick={() => handleApproveBiz(biz.id)}
                >
                  Approve
                </Button>
              ) : null}
              {st !== 'REJECTED' ? (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => setRejectBizId(biz.id)}
                >
                  Reject
                </Button>
              ) : null}
            </div>
          );
        },
      },
    ],
    [verifyBusiness.isPending, handleApproveBiz],
  );

  const vendorColumns = useMemo<ResponsiveColumn<VendorProfile>[]>(
    () => [
      {
        key: 'vendor',
        header: 'Partner',
        renderCell: (v) => (
          <div className="min-w-0">
            <Typography variant="body" weight="semibold" color="textPrimary">
              {v.email || v.id}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              ID: {v.id}
            </Typography>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Standing',
        renderCell: (v) => {
          const suspended = String(v.status || '').toUpperCase() === 'SUSPENDED';
          return (
            <Badge variant={suspended ? 'danger' : 'success'} size="sm">
              {(v.status || 'ACTIVE').toUpperCase()}
            </Badge>
          );
        },
      },
      {
        key: 'action',
        header: 'Action',
        align: 'right',
        renderCell: (v) => {
          const suspended = String(v.status || '').toUpperCase() === 'SUSPENDED';
          return (
            <Button
              size="sm"
              variant={suspended ? 'primary' : 'danger'}
              onClick={() => handleToggleVendor(v)}
            >
              {suspended ? 'Reinstate' : 'Suspend'}
            </Button>
          );
        },
      },
    ],
    [handleToggleVendor],
  );

  const bizFilterCount = (bizFilter !== 'ALL' ? 1 : 0) + (bizSearch ? 1 : 0);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Trust & Safety"
        title="Businesses & KYC"
        subtitle="Verify partner listings, moderate uploaded media, and manage vendor standing."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            leftIcon={<AppIcon name="refresh-cw" size={14} />}
          >
            Refresh
          </Button>
        }
      />

      <KpiStrip items={kpiItems} ariaLabel="Trust operations metrics" />

      <ScrollableTabs<AdminTab>
        tabs={[
          { key: 'VERIFY', label: `Businesses (${overview?.totalBusinesses ?? businesses.length})` },
          { key: 'MEDIA', label: `Media (${overview?.pendingMedia ?? mediaQueue.length})` },
          { key: 'VENDORS', label: `Vendors (${overview?.totalVendors ?? vendors.length})` },
        ]}
        activeKey={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'VERIFY' ? (
        <div className="space-y-3">
          <FilterBar
            searchValue={bizSearch}
            onSearchChange={(val) => {
              setBizSearch(val);
              setBizPage(1);
            }}
            searchPlaceholder="Search business or city..."
            activeFilterCount={bizFilterCount}
            onResetFilters={() => {
              setBizFilter('ALL');
              setBizSearch('');
              setBizPage(1);
            }}
            sheetTitle="Filter Businesses"
          >
            <ChipFilterStrip<BizFilter>
              ariaLabel="Business verification status"
              options={[
                { key: 'ALL', label: 'All' },
                { key: 'PENDING', label: 'Pending' },
                { key: 'VERIFIED', label: 'Verified' },
                { key: 'REJECTED', label: 'Rejected' },
              ]}
              activeKey={bizFilter}
              onChange={(next) => {
                setBizFilter(next);
                setBizPage(1);
              }}
            />
          </FilterBar>

          <ResponsiveDataView<Business>
            items={businesses}
            getRowKey={(b) => b.id}
            columns={bizColumns}
            isLoading={businessesQuery.isLoading}
            onRetry={() => void businessesQuery.refetch()}
            tableAriaLabel="Businesses verification queue"
            emptyState={{
              icon: 'briefcase',
              title: 'No Businesses Match',
              description: 'Try clearing search filters or changing status.',
            }}
            pagination={
              bizPagination
                ? {
                    page: bizPagination.page,
                    totalPages: bizPagination.totalPages,
                    totalItems: bizPagination.total,
                    onPageChange: setBizPage,
                  }
                : undefined
            }
            renderMobileRow={(biz) => {
              const st = normalizeStatus(biz.verificationStatus);
              return {
                title: biz.businessName,
                subtitle: `${biz.city}${biz.country ? `, ${biz.country}` : ''} · ${String(biz.category || '').toUpperCase()}`,
                meta: `KYC: ${biz.kycState || 'Not submitted'}`,
                status: (
                  <Badge variant={statusBadgeVariant(st)} size="sm">
                    {st}
                  </Badge>
                ),
                actions: (
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setInspectId(biz.id);
                        setInspectSection('overview');
                      }}
                    >
                      Inspect
                    </Button>
                    {st !== 'VERIFIED' ? (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleApproveBiz(biz.id)}
                      >
                        Approve
                      </Button>
                    ) : null}
                    {st !== 'REJECTED' ? (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setRejectBizId(biz.id)}
                      >
                        Reject
                      </Button>
                    ) : null}
                  </div>
                ),
              };
            }}
          />
        </div>
      ) : null}

      {activeTab === 'MEDIA' ? (
        mediaQuery.isLoading && mediaQueue.length === 0 ? (
          <Skeleton height={180} />
        ) : mediaQueue.length === 0 ? (
          <Card variant="outlined" padding="md">
            <EmptyState
              compact
              contained={false}
              icon="image"
              title="Media Queue Clear"
              description="All partner images and videos have been reviewed."
            />
          </Card>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {mediaQueue.map((item: BusinessMedia) => (
                <Card key={item.id} variant="outlined" padding="sm" className="space-y-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt={item.altText || 'Moderation target'}
                    className="h-40 w-full rounded-lg object-cover"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <Typography variant="caption" color="textSecondary" className="truncate">
                      {item.mediaType || 'photo'}
                    </Typography>
                    <div className="flex gap-1.5">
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
                  </div>
                </Card>
              ))}
            </div>
            {mediaPagination && mediaPagination.totalPages > 1 ? (
              <div className="flex items-center justify-between pt-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={mediaPage <= 1}
                  onClick={() => setMediaPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Typography variant="caption" color="textSecondary">
                  Page {mediaPagination.page} of {mediaPagination.totalPages}
                </Typography>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={mediaPage >= mediaPagination.totalPages}
                  onClick={() => setMediaPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            ) : null}
          </div>
        )
      ) : null}

      {activeTab === 'VENDORS' ? (
        <div className="space-y-3">
          <FilterBar
            searchValue={vendorSearch}
            onSearchChange={(val) => {
              setVendorSearch(val);
              setVendorPage(1);
            }}
            searchPlaceholder="Search vendor email or ID..."
          />

          <ResponsiveDataView<VendorProfile>
            items={vendors}
            getRowKey={(v) => v.id}
            columns={vendorColumns}
            isLoading={vendorsQuery.isLoading}
            onRetry={() => void vendorsQuery.refetch()}
            tableAriaLabel="Vendor accounts table"
            emptyState={{
              icon: 'users',
              title: 'No Vendors Found',
              description: 'Try adjusting your search query.',
            }}
            pagination={
              vendorPagination
                ? {
                    page: vendorPagination.page,
                    totalPages: vendorPagination.totalPages,
                    totalItems: vendorPagination.total,
                    onPageChange: setVendorPage,
                  }
                : undefined
            }
            renderMobileRow={(v) => {
              const suspended = String(v.status || '').toUpperCase() === 'SUSPENDED';
              return {
                title: v.email || v.id,
                subtitle: `ID: ${v.id}`,
                status: (
                  <Badge variant={suspended ? 'danger' : 'success'} size="sm">
                    {(v.status || 'ACTIVE').toUpperCase()}
                  </Badge>
                ),
                actions: (
                  <Button
                    size="sm"
                    variant={suspended ? 'primary' : 'danger'}
                    onClick={() => handleToggleVendor(v)}
                  >
                    {suspended ? 'Reinstate' : 'Suspend'}
                  </Button>
                ),
              };
            }}
          />
        </div>
      ) : null}

      {/* Lazy Business Inspection Modal */}
      <Modal
        isOpen={Boolean(inspectId)}
        onClose={() => setInspectId(null)}
        title={detailQuery.data?.businessName || 'Business Inspection'}
        size="lg"
      >
        <div className="space-y-3">
          <ScrollableTabs<InspectSection>
            tabs={[
              { key: 'overview', label: 'Overview' },
              { key: 'services', label: 'Services' },
              { key: 'media', label: 'Media' },
              { key: 'verifications', label: 'KYC Logs' },
            ]}
            activeKey={inspectSection}
            onChange={setInspectSection}
          />

          {inspectSection === 'overview' ? (
            detailQuery.isLoading ? (
              <Skeleton height={120} />
            ) : detailQuery.data ? (
              <div className="space-y-2 text-sm">
                <p className="text-text-secondary">
                  <strong>Location:</strong> {detailQuery.data.address || '—'},{' '}
                  {detailQuery.data.city}, {detailQuery.data.country}
                </p>
                <p className="text-text-secondary">
                  <strong>Category:</strong> {detailQuery.data.category} ·{' '}
                  <strong>KYC:</strong> {detailQuery.data.kycState || 'Not submitted'}
                </p>
                <p className="text-text-secondary">
                  <strong>Completeness:</strong> {detailQuery.data.completenessScore ?? 0}%
                </p>
                {detailQuery.data.description ? (
                  <p className="text-text-primary">{detailQuery.data.description}</p>
                ) : null}
              </div>
            ) : (
              <EmptyState
                compact
                contained={false}
                icon="alert-circle"
                title="Details Unavailable"
                description="Could not load business profile."
              />
            )
          ) : sectionQuery.isLoading ? (
            <Skeleton height={120} />
          ) : (sectionQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              compact
              contained={false}
              icon="layers"
              title={`No ${inspectSection}`}
              description="Nothing recorded for this section yet."
            />
          ) : (
            <div className="space-y-2">
              {(sectionQuery.data?.data ?? []).map((entry, idx) => (
                <div
                  key={String(entry.id || idx)}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5 text-xs"
                  style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                >
                  <div>
                    <Typography variant="body" weight="semibold" color="textPrimary">
                      {String(
                        entry.title ||
                          entry.name ||
                          entry.mediaType ||
                          entry.verificationType ||
                          entry.status ||
                          `Entry ${idx + 1}`,
                      )}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {String(entry.status || entry.moderationStatus || entry.url || 'Recorded')}
                    </Typography>
                  </div>
                  {inspectSection === 'verifications' && typeof entry.id === 'string' ? (
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={async () => {
                          try {
                            await localAdminApi.reviewVerification(String(entry.id), {
                              action: 'verify',
                              documentsVerified: true,
                              locationVerified: true,
                            });
                            showToast.success('Verified', 'Verification record approved.');
                            void sectionQuery.refetch();
                            void businessesQuery.refetch();
                          } catch (err: unknown) {
                            showToast.fromError(err, 'Verification review failed');
                          }
                        }}
                      >
                        Approve Audit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={async () => {
                          try {
                            await localAdminApi.reviewVerification(String(entry.id), {
                              action: 'reject',
                              reason: 'Verification check rejected by admin.',
                            });
                            showToast.info('Rejected', 'Verification record rejected.');
                            void sectionQuery.refetch();
                            void businessesQuery.refetch();
                          } catch (err: unknown) {
                            showToast.fromError(err, 'Verification review failed');
                          }
                        }}
                      >
                        Reject Audit
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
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
