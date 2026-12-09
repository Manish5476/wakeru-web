'use client';

import React, { useState } from 'react';
import {
  useAdminPayoutAccounts,
  useAdminPayoutBatches,
  useGenerateAdminPayoutInvoice,
  useReviewAdminPayoutKyc,
  useUpdateAdminPayoutBatchStatus,
} from '@/hooks/useLocal';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import {
  ChipFilterStrip,
  FilterBar,
  PageHeader,
} from '@/design-system/components/CompactShellPrimitives';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type PayoutTab = 'ACCOUNTS' | 'BATCHES';
type KycFilter = 'ALL' | 'PENDING' | 'SUBMITTED' | 'VERIFIED' | 'REJECTED';
type BatchFilter = 'ALL' | 'PENDING' | 'PROCESSING' | 'PAID_OUT' | 'FAILED';

function minorToMajorSafe(val?: string | number | null): number {
  if (val === undefined || val === null || val === '') return 0;
  try {
    return Number(BigInt(String(val).split('.')[0] || '0')) / 100;
  } catch {
    return Number(val) / 100 || 0;
  }
}

export default function AdminPayoutsPage() {
  const [activeTab, setActiveTab] = useState<PayoutTab>('ACCOUNTS');
  const [kycFilter, setKycFilter] = useState<KycFilter>('ALL');
  const [accountSearch, setAccountSearch] = useState('');
  const [batchFilter, setBatchFilter] = useState<BatchFilter>('ALL');

  const accountsQuery = useAdminPayoutAccounts(
    { kycStatus: kycFilter, search: accountSearch.trim() || undefined },
    activeTab === 'ACCOUNTS',
  );
  const batchesQuery = useAdminPayoutBatches(
    { status: batchFilter },
    activeTab === 'BATCHES',
  );

  const reviewKyc = useReviewAdminPayoutKyc();
  const updateBatch = useUpdateAdminPayoutBatchStatus();
  const generateInvoice = useGenerateAdminPayoutInvoice();

  const accounts = accountsQuery.data ?? [];
  const batches = batchesQuery.data ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Finance Operations"
        title="Payouts, Bank KYC & GST Invoices"
        subtitle="Approve partner settlement destinations, track payout batches, and issue GST commission invoices."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (activeTab === 'ACCOUNTS') void accountsQuery.refetch();
              else void batchesQuery.refetch();
            }}
          >
            Refresh
          </Button>
        }
      />

      <ScrollableTabs<PayoutTab>
        tabs={[
          { key: 'ACCOUNTS', label: 'Payout KYC Queue' },
          { key: 'BATCHES', label: 'Settlement Batches' },
        ]}
        activeKey={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'ACCOUNTS' ? (
        <div className="space-y-3">
          <FilterBar
            searchValue={accountSearch}
            onSearchChange={setAccountSearch}
            searchPlaceholder="Search partner email, UPI, or holder..."
          >
            <ChipFilterStrip<KycFilter>
              ariaLabel="Filter payout accounts by KYC status"
              options={[
                { key: 'ALL', label: 'All' },
                { key: 'PENDING', label: 'Pending' },
                { key: 'SUBMITTED', label: 'Submitted' },
                { key: 'VERIFIED', label: 'Verified' },
                { key: 'REJECTED', label: 'Rejected' },
              ]}
              activeKey={kycFilter}
              onChange={setKycFilter}
            />
          </FilterBar>

          {accountsQuery.isLoading ? (
            <Skeleton height={160} />
          ) : accounts.length === 0 ? (
            <Card variant="outlined" padding="md">
              <EmptyState
                compact
                contained={false}
                icon="banknote"
                title="No Payout Accounts"
                description="No partner payout accounts match the current KYC filter."
              />
            </Card>
          ) : (
            <div className="space-y-2">
              {accounts.map((acc) => {
                const kyc = String(acc.kycStatus || 'PENDING').toUpperCase();
                return (
                  <Card key={acc.id} variant="outlined" padding="sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Typography variant="body" weight="semibold" color="textPrimary">
                            {acc.accountHolderName || acc.vendorAccount?.email || acc.vendorAccountId}
                          </Typography>
                          <Badge
                            variant={
                              kyc === 'VERIFIED' ? 'success' : kyc === 'REJECTED' ? 'danger' : 'warning'
                            }
                            size="sm"
                          >
                            {kyc}
                          </Badge>
                          <Badge variant={acc.payoutsEnabled ? 'success' : 'neutral'} size="sm">
                            {acc.payoutsEnabled ? 'Payouts Enabled' : 'Payouts Locked'}
                          </Badge>
                        </div>
                        <Typography variant="caption" color="textSecondary">
                          {acc.vendorAccount?.email || acc.vendorAccountId} ·{' '}
                          {acc.upiId ? `UPI: ${acc.upiId}` : acc.accountNumberLast4 ? `Bank ****${acc.accountNumberLast4}` : 'No rail'} ·{' '}
                          Wallet: {formatCurrency(minorToMajorSafe(acc.walletBalanceMinor), acc.payoutCurrency || 'INR')}
                        </Typography>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {kyc !== 'VERIFIED' ? (
                          <Button
                            size="sm"
                            variant="primary"
                            isLoading={reviewKyc.isPending}
                            onClick={() =>
                              reviewKyc.mutate(
                                {
                                  accountId: acc.id,
                                  data: { status: 'VERIFIED', payoutsEnabled: true },
                                },
                                {
                                  onSuccess: () => showToast.success('Approved', 'Payout KYC verified & unlocked.'),
                                  onError: (err) => showToast.fromError(err, 'Review Failed'),
                                },
                              )
                            }
                          >
                            Verify Payout KYC
                          </Button>
                        ) : null}
                        {kyc !== 'REJECTED' ? (
                          <Button
                            size="sm"
                            variant="danger"
                            isLoading={reviewKyc.isPending}
                            onClick={() =>
                              reviewKyc.mutate(
                                {
                                  accountId: acc.id,
                                  data: {
                                    status: 'REJECTED',
                                    payoutsEnabled: false,
                                    reason: 'Bank/UPI holder details require re-verification.',
                                  },
                                },
                                {
                                  onSuccess: () => showToast.info('Rejected', 'Payout KYC rejected.'),
                                  onError: (err) => showToast.fromError(err, 'Review Failed'),
                                },
                              )
                            }
                          >
                            Reject
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <ChipFilterStrip<BatchFilter>
            ariaLabel="Filter payout batches by status"
            options={[
              { key: 'ALL', label: 'All Batches' },
              { key: 'PENDING', label: 'Pending' },
              { key: 'PROCESSING', label: 'Processing' },
              { key: 'PAID_OUT', label: 'Paid Out' },
              { key: 'FAILED', label: 'Failed' },
            ]}
            activeKey={batchFilter}
            onChange={setBatchFilter}
          />

          {batchesQuery.isLoading ? (
            <Skeleton height={160} />
          ) : batches.length === 0 ? (
            <Card variant="outlined" padding="md">
              <EmptyState
                compact
                contained={false}
                icon="banknote"
                title="No Payout Batches"
                description="Partner settlement batches appear here once triggered."
              />
            </Card>
          ) : (
            <div className="space-y-2">
              {batches.map((b) => {
                const st = String(b.status || 'PENDING').toUpperCase();
                const hasInvoice = Boolean(b.invoices && b.invoices.length > 0);
                return (
                  <Card key={b.id} variant="outlined" padding="sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-primary">{b.id}</span>
                          <Badge
                            variant={st === 'PAID_OUT' ? 'success' : st === 'FAILED' ? 'danger' : 'warning'}
                            size="sm"
                          >
                            {st}
                          </Badge>
                          {hasInvoice ? (
                            <Badge variant="info" size="sm">
                              {b.invoices![0].invoiceNumber}
                            </Badge>
                          ) : null}
                        </div>
                        <Typography variant="caption" color="textSecondary">
                          {b.vendorAccount?.email || b.vendorAccountId} · Amount:{' '}
                          <strong className="text-primary tabular-nums">
                            {formatCurrency(minorToMajorSafe(b.totalAmountMinor), b.currency || 'INR')}
                          </strong>{' '}
                          · {formatDate(b.processedAt || b.createdAt)}
                        </Typography>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {st !== 'PAID_OUT' ? (
                          <Button
                            size="sm"
                            variant="primary"
                            isLoading={updateBatch.isPending}
                            onClick={() =>
                              updateBatch.mutate(
                                { batchId: b.id, data: { status: 'PAID_OUT' } },
                                {
                                  onSuccess: () => showToast.success('Marked Paid', 'Batch marked PAID_OUT.'),
                                  onError: (err) => showToast.fromError(err, 'Update Failed'),
                                },
                              )
                            }
                          >
                            Mark Paid Out
                          </Button>
                        ) : null}
                        {!hasInvoice ? (
                          <Button
                            size="sm"
                            variant="outline"
                            isLoading={generateInvoice.isPending}
                            onClick={() =>
                              generateInvoice.mutate(b.id, {
                                onSuccess: (res) =>
                                  showToast.success(
                                    'Invoice Issued',
                                    `Generated ${res.data?.invoiceNumber || 'GST invoice'}.`,
                                  ),
                                onError: (err) => showToast.fromError(err, 'Invoice Generation Failed'),
                              })
                            }
                          >
                            Generate GST Invoice
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
