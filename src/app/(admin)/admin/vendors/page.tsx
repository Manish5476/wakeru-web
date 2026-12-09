'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { localAdminApi } from '@/api/admin';
import { queryKeys } from '@/hooks/queryKeys';
import { useDebouncedValue } from '@/hooks/useDebounce';
import { useAdminOverview, useSuspendVendor } from '@/hooks/useLocal';
import {
  useAdminUpdatePlatformFlags,
  usePlatformFlags,
} from '@/hooks/usePlatformFlags';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { VendorProfile } from '@/types/local.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import {
  ChipFilterStrip,
  FilterBar,
  PageHeader,
  ResponsiveDataView,
  type ResponsiveColumn,
} from '@/design-system/components/CompactShellPrimitives';
import { KpiStrip, type KpiStripItem } from '@/design-system/components/StatCard';
import { Typography } from '@/design-system/components/Typography';

type VendorStatusFilter = 'ALL' | 'ACTIVE' | 'SUSPENDED';

export default function VendorsPage() {
  const [statusFilter, setStatusFilter] = useState<VendorStatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 250);
  const [page, setPage] = useState(1);

  const overviewQuery = useAdminOverview();
  const overview = overviewQuery.data?.data;
  const { vendorRegistrationEnabled, isLoading: flagsLoading } = usePlatformFlags();
  const updateFlags = useAdminUpdatePlatformFlags();

  const vendorsQuery = useQuery({
    queryKey: queryKeys.local.adminVendors(page, {
      limit: 20,
      status: statusFilter === 'ALL' ? undefined : statusFilter.toLowerCase(),
      search: debouncedSearch || undefined,
    }),
    queryFn: ({ signal }) =>
      localAdminApi.getVendors({
        page,
        limit: 20,
        status: statusFilter === 'ALL' ? undefined : statusFilter.toLowerCase(),
        search: debouncedSearch || undefined,
        signal,
      }),
    placeholderData: keepPreviousData,
  });

  const suspendVendor = useSuspendVendor();
  const vendors = vendorsQuery.data?.data ?? [];
  const pagination = vendorsQuery.data?.pagination;

  const handleToggleSuspend = useCallback(
    (vendor: VendorProfile) => {
      const isSuspended = String(vendor.status || '').toUpperCase() === 'SUSPENDED';
      showConfirmDialog({
        title: isSuspended ? 'Reinstate Vendor?' : 'Suspend Vendor?',
        message: `Confirm standing update for ${vendor.email || vendor.id}.`,
        confirmLabel: isSuspended ? 'Reinstate' : 'Suspend',
        destructive: !isSuspended,
        onConfirm: () => {
          suspendVendor.mutate(vendor.id, {
            onSuccess: () => {
              showToast.success('Updated', 'Vendor standing updated.');
              void vendorsQuery.refetch();
              void overviewQuery.refetch();
            },
          });
        },
      });
    },
    [suspendVendor, vendorsQuery, overviewQuery],
  );

  const kpis = useMemo<KpiStripItem[]>(
    () => [
      {
        label: 'Vendor Partners',
        value: overview?.totalVendors ?? (pagination?.total ?? vendors.length),
        tone: 'accent',
      },
      {
        label: 'Active Listings',
        value: overview?.activeBusinesses ?? 0,
        tone: 'success',
      },
      {
        label: 'Pending KYC',
        value: overview?.pendingBusinesses ?? 0,
        tone: (overview?.pendingBusinesses ?? 0) > 0 ? 'warning' : 'neutral',
      },
    ],
    [overview, pagination?.total, vendors.length],
  );

  const columns = useMemo<ResponsiveColumn<VendorProfile>[]>(
    () => [
      {
        key: 'email',
        header: 'Partner Account',
        renderCell: (vendor) => (
          <div className="min-w-0">
            <Typography variant="body" weight="semibold" color="textPrimary">
              {vendor.email || 'Unassigned email'}
            </Typography>
            <Typography variant="caption" color="textSecondary" className="truncate">
              {vendor.id}
            </Typography>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        renderCell: (vendor) => {
          const suspended = String(vendor.status || '').toUpperCase() === 'SUSPENDED';
          return (
            <Badge variant={suspended ? 'danger' : 'success'} size="sm">
              {(vendor.status || 'ACTIVE').toUpperCase()}
            </Badge>
          );
        },
      },
      {
        key: 'actions',
        header: 'Action',
        align: 'right',
        renderCell: (vendor) => {
          const suspended = String(vendor.status || '').toUpperCase() === 'SUSPENDED';
          return (
            <Button
              size="sm"
              variant={suspended ? 'outline' : 'danger'}
              disabled={suspended || suspendVendor.isPending}
              onClick={() => handleToggleSuspend(vendor)}
            >
              {suspended ? 'Suspended' : 'Suspend Partner'}
            </Button>
          );
        },
      },
    ],
    [suspendVendor.isPending, handleToggleSuspend],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Partner Network"
        title="Vendor Partners"
        subtitle="Authorized hosts, hotel operators, and experience guides on Wakeru."
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void vendorsQuery.refetch();
              void overviewQuery.refetch();
            }}
            leftIcon={<AppIcon name="refresh-cw" size={14} />}
          >
            Refresh
          </Button>
        }
      />

      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4"
        style={{
          borderColor: 'var(--token-semantic-colors-border-light)',
          backgroundColor: 'var(--token-semantic-colors-surface-raised)',
        }}
      >
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Typography variant="body" weight="semibold" color="textPrimary">
              New Vendor Registration &amp; Self-Onboarding
            </Typography>
            <Badge
              variant={vendorRegistrationEnabled ? 'success' : 'warning'}
              size="sm"
            >
              {vendorRegistrationEnabled ? 'Open' : 'Paused'}
            </Badge>
          </div>
          <Typography variant="caption" color="textSecondary">
            {vendorRegistrationEnabled
              ? 'Travelers can switch to Business mode and register new partner listings across Web & Mobile.'
              : 'New vendor signups and Business mode onboarding are blocked. Existing vendors keep access.'}
          </Typography>
        </div>
        <Button
          size="sm"
          variant={vendorRegistrationEnabled ? 'danger' : 'primary'}
          isLoading={updateFlags.isPending}
          disabled={flagsLoading}
          onClick={() =>
            updateFlags.mutate({
              vendorRegistrationEnabled: !vendorRegistrationEnabled,
            })
          }
          leftIcon={
            <AppIcon
              name={vendorRegistrationEnabled ? 'pause-circle' : 'play-circle'}
              size={14}
            />
          }
        >
          {vendorRegistrationEnabled
            ? 'Pause Vendor Registration'
            : 'Enable Vendor Registration'}
        </Button>
      </div>

      <KpiStrip items={kpis} columnsClass="grid-cols-1 sm:grid-cols-3" ariaLabel="Vendor stats" />

      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search email or vendor ID..."
        activeFilterCount={(statusFilter !== 'ALL' ? 1 : 0) + (search ? 1 : 0)}
        onResetFilters={() => {
          setStatusFilter('ALL');
          setSearch('');
          setPage(1);
        }}
        sheetTitle="Filter Vendor Partners"
      >
        <ChipFilterStrip<VendorStatusFilter>
          ariaLabel="Vendor standing filter"
          options={[
            { key: 'ALL', label: 'All' },
            { key: 'ACTIVE', label: 'Active' },
            { key: 'SUSPENDED', label: 'Suspended' },
          ]}
          activeKey={statusFilter}
          onChange={(next) => {
            setStatusFilter(next);
            setPage(1);
          }}
        />
      </FilterBar>

      <ResponsiveDataView<VendorProfile>
        items={vendors}
        getRowKey={(v) => v.id}
        columns={columns}
        isLoading={vendorsQuery.isLoading}
        onRetry={() => void vendorsQuery.refetch()}
        tableAriaLabel="Registered vendor partners"
        emptyState={{
          icon: 'users',
          title: 'No Vendor Partners',
          description: 'No vendor accounts match the selected filter.',
        }}
        pagination={
          pagination
            ? {
                page: pagination.page,
                totalPages: pagination.totalPages,
                totalItems: pagination.total,
                onPageChange: setPage,
              }
            : undefined
        }
        renderMobileRow={(vendor) => {
          const suspended = String(vendor.status || '').toUpperCase() === 'SUSPENDED';
          return {
            title: vendor.email || vendor.id,
            subtitle: `ID: ${vendor.id}`,
            status: (
              <Badge variant={suspended ? 'danger' : 'success'} size="sm">
                {(vendor.status || 'ACTIVE').toUpperCase()}
              </Badge>
            ),
            actions: (
              <Button
                size="sm"
                variant={suspended ? 'outline' : 'danger'}
                disabled={suspended || suspendVendor.isPending}
                onClick={() => handleToggleSuspend(vendor)}
              >
                {suspended ? 'Suspended' : 'Suspend'}
              </Button>
            ),
          };
        }}
      />
    </div>
  );
}
