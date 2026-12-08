'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { useLedgerBalances, useMySettlements } from '@/hooks/useSettlements';
import { formatCurrency, getInitials } from '@/lib/formatters';
import { useRegionStore } from '@/stores/region.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type TabType = 'receivable' | 'payable';

interface SettlementTransaction {
  _id?: string;
  id?: string;
  tripId?: string | { _id?: string; title?: string };
  tripName?: string;
  tripTitle?: string;
  fromName?: string;
  toName?: string;
  fromEmail?: string;
  toEmail?: string;
  fromUser?: { email?: string; displayName?: string };
  toUser?: { email?: string; displayName?: string };
  amount?: number;
  amountBase?: number;
  currency?: string;
  baseCurrency?: string;
  status?: string;
  reason?: string;
  note?: string;
}

const STATUS_BADGE: Record<
  string,
  { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  pending: { label: 'Pending', variant: 'warning' },
  initiated: { label: 'Initiated', variant: 'info' },
  confirmed: { label: 'Confirmed', variant: 'success' },
  disputed: { label: 'Disputed', variant: 'danger' },
  rejected: { label: 'Rejected', variant: 'danger' },
};

export function SettlementsListClient({ initialTab }: { initialTab?: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const regionCurrency = useRegionStore((s) => s.currency) || 'INR';
  const [activeTab, setActiveTab] = useState<TabType>(
    initialTab === 'payable' ? 'payable' : 'receivable',
  );

  const { data, isLoading, isError, refetch } = useMySettlements();
  const { data: ledgerBalances } = useLedgerBalances();

  const identitySet = useMemo(
    () =>
      new Set(
        [user?._id, user?.id, user?.firebaseUid].filter((v): v is string =>
          Boolean(v),
        ),
      ),
    [user?._id, user?.id, user?.firebaseUid],
  );

  const receivables = useMemo<SettlementTransaction[]>(() => {
    const raw = (data as { toReceive?: SettlementTransaction[]; transactions?: Array<SettlementTransaction & { from?: string; to?: string }> } | undefined);
    if (Array.isArray(raw?.toReceive) && raw.toReceive.length > 0) return raw.toReceive;
    if (Array.isArray(raw?.transactions)) {
      return raw.transactions.filter((tx) => tx.to && identitySet.has(String(tx.to)));
    }
    return [];
  }, [data, identitySet]);

  const payables = useMemo<SettlementTransaction[]>(() => {
    const raw = (data as { toPay?: SettlementTransaction[]; transactions?: Array<SettlementTransaction & { from?: string; to?: string }> } | undefined);
    if (Array.isArray(raw?.toPay) && raw.toPay.length > 0) return raw.toPay;
    if (Array.isArray(raw?.transactions)) {
      return raw.transactions.filter((tx) => tx.from && identitySet.has(String(tx.from)));
    }
    return [];
  }, [data, identitySet]);

  const summary = (data as {
    summary?: { totalToReceive?: number; totalToPay?: number; netPosition?: number };
  } | undefined)?.summary;

  const totalReceivable = useMemo(
    () =>
      typeof summary?.totalToReceive === 'number'
        ? summary.totalToReceive
        : receivables.reduce((sum, tx) => sum + (tx.amountBase ?? tx.amount ?? 0), 0),
    [receivables, summary],
  );
  const totalPayable = useMemo(
    () =>
      typeof summary?.totalToPay === 'number'
        ? summary.totalToPay
        : payables.reduce((sum, tx) => sum + (tx.amountBase ?? tx.amount ?? 0), 0),
    [payables, summary],
  );
  const netBalance =
    typeof summary?.netPosition === 'number'
      ? summary.netPosition
      : totalReceivable - totalPayable;
  const isPositiveNet = netBalance >= 0;

  const pendingCount = useMemo(
    () =>
      [...receivables, ...payables].filter((tx) => {
        const st = (tx.status || 'pending').toLowerCase();
        return st === 'pending' || st === 'initiated';
      }).length,
    [receivables, payables],
  );

  const hasCached = Boolean(data);

  if (isLoading && !hasCached) {
    return (
      <div className="space-y-4">
        <Skeleton height={160} />
        <Skeleton height={44} />
        <Skeleton height={110} />
        <Skeleton height={110} />
      </div>
    );
  }

  if (isError && !data) {
    return (
      <RetryErrorState
        title="Unable to Load Settlements"
        message="Could not retrieve your trip settlements right now."
        onRetry={() => void refetch()}
      />
    );
  }

  const displayedList = activeTab === 'receivable' ? receivables : payables;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Settlements
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Authoritative cross-trip balances and pending settlement transfers.
          </Typography>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          leftIcon={<AppIcon name="refresh-cw" size={16} />}
        >
          Refresh
        </Button>
      </div>

      {/* Executive Summary Hero */}
      <GlassCard variant="prominent" padding="lg" pattern="hero" patternDensity="subtle">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="info" size="sm">
              EXECUTIVE SETTLEMENT
            </Badge>
            {pendingCount > 0 && (
              <Badge variant="warning" size="sm">
                {pendingCount} Pending Settlement{pendingCount === 1 ? '' : 's'}
              </Badge>
            )}
          </div>

          <div className="tabular-nums">
            <Typography variant="caption" color="textSecondary">
              Net Position
            </Typography>
            <p
              className="mt-1 text-3xl font-extrabold"
              style={{
                color: isPositiveNet
                  ? 'var(--token-semantic-colors-positive)'
                  : 'var(--token-semantic-colors-negative)',
              }}
            >
              {isPositiveNet ? '+' : '−'}
              {formatCurrency(Math.abs(netBalance), regionCurrency)}
            </p>
          </div>

          <div
            className="grid grid-cols-2 gap-4 border-t pt-4 tabular-nums"
            style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
          >
            <div>
              <Typography variant="caption" color="textSecondary">
                YOU&apos;LL RECEIVE
              </Typography>
              <p
                className="text-lg font-bold"
                style={{ color: 'var(--token-semantic-colors-positive)' }}
              >
                {formatCurrency(totalReceivable, regionCurrency)}
              </p>
            </div>
            <div>
              <Typography variant="caption" color="textSecondary">
                YOU OWE
              </Typography>
              <p
                className="text-lg font-bold"
                style={{ color: 'var(--token-semantic-colors-negative)' }}
              >
                {formatCurrency(totalPayable, regionCurrency)}
              </p>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Authoritative Ledger Summary (API-288) */}
      {ledgerBalances && (
        <Card variant="outlined" padding="md" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Typography variant="subtitle" weight="bold" color="textPrimary">
              Cross-Trip Ledger Balances ({ledgerBalances.baseCurrency || regionCurrency})
            </Typography>
            <Badge
              variant={
                ledgerBalances.status === 'settled'
                  ? 'success'
                  : ledgerBalances.status === 'in_credit'
                    ? 'info'
                    : 'warning'
              }
              size="sm"
            >
              {ledgerBalances.status.replace('_', ' ').toUpperCase()}
            </Badge>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
            <div>
              <Typography variant="caption" color="textSecondary">
                TOTAL TRIP SPEND
              </Typography>
              <Typography variant="bodySm" weight="bold" color="textPrimary">
                {formatCurrency(ledgerBalances.totalTripSpend, ledgerBalances.baseCurrency || regionCurrency)}
              </Typography>
            </div>
            <div>
              <Typography variant="caption" color="textSecondary">
                YOUR SHARE
              </Typography>
              <Typography variant="bodySm" weight="bold" color="textPrimary">
                {formatCurrency(ledgerBalances.myShare, ledgerBalances.baseCurrency || regionCurrency)}
              </Typography>
            </div>
            <div>
              <Typography variant="caption" color="textSecondary">
                NET RECEIVABLE
              </Typography>
              <Typography variant="bodySm" weight="bold" color="success">
                {formatCurrency(ledgerBalances.netReceivable, ledgerBalances.baseCurrency || regionCurrency)}
              </Typography>
            </div>
            <div>
              <Typography variant="caption" color="textSecondary">
                NET PAYABLE
              </Typography>
              <Typography variant="bodySm" weight="bold" color="danger">
                {formatCurrency(ledgerBalances.netPayable, ledgerBalances.baseCurrency || regionCurrency)}
              </Typography>
            </div>
          </div>
        </Card>
      )}

      {/* Segmented Control */}
      <SegmentedTabs<TabType>
        tabs={[
          { key: 'receivable', label: `To Receive (${receivables.length})` },
          { key: 'payable', label: `To Pay (${payables.length})` },
        ]}
        activeKey={activeTab}
        onChange={setActiveTab}
      />

      {/* Settlement List */}
      {displayedList.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="check-circle"
            title={
              activeTab === 'receivable'
                ? 'No Receivables Pending'
                : 'Nothing to Pay'
            }
            description={
              activeTab === 'receivable'
                ? 'Everyone has settled up what they owe you across active trips.'
                : 'You do not owe any pending trip transfers right now.'
            }
            actionLabel="Browse Trips"
            onAction={() => router.push('/trips')}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {displayedList.map((tx, idx) => {
            const isReceivable = activeTab === 'receivable';
            const personName =
              (isReceivable
                ? tx.fromName || tx.fromUser?.displayName
                : tx.toName || tx.toUser?.displayName) || 'Traveler';
            const personEmail = isReceivable
              ? tx.fromEmail || tx.fromUser?.email
              : tx.toEmail || tx.toUser?.email;
            const tripId =
              typeof tx.tripId === 'string' ? tx.tripId : tx.tripId?._id || '';
            const tripTitle =
              tx.tripName ||
              tx.tripTitle ||
              (typeof tx.tripId === 'object' ? tx.tripId?.title : '') ||
              'Trip Ledger';
            const amount = tx.amountBase ?? tx.amount ?? 0;
            const currency = tx.baseCurrency || tx.currency || regionCurrency;
            const statusKey = (tx.status || 'pending').toLowerCase();
            const badge = STATUS_BADGE[statusKey] || STATUS_BADGE.pending;
            const key = tx._id || tx.id || `${tripId}_${idx}`;

            return (
              <Card key={key} variant="outlined" padding="md">
                <button
                  type="button"
                  onClick={() => {
                    if (tripId) router.push(`/settlements/${tripId}`);
                  }}
                  className="flex w-full flex-wrap items-center justify-between gap-4 text-left"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold"
                      style={{
                        backgroundColor: 'var(--token-semantic-colors-accent-soft)',
                        color: 'var(--token-semantic-colors-accent)',
                      }}
                    >
                      {getInitials(personName)}
                    </span>
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Typography variant="body" weight="bold" color="textPrimary">
                          {personName}
                        </Typography>
                        {personEmail && (
                          <Badge variant="default" size="sm">
                            {personEmail}
                          </Badge>
                        )}
                      </div>
                      <Typography variant="caption" color="textSecondary">
                        {tripTitle}
                        {tx.reason || tx.note ? ` · ${tx.reason || tx.note}` : ''}
                      </Typography>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right tabular-nums">
                      <p
                        className="text-base font-bold"
                        style={{
                          color: isReceivable
                            ? 'var(--token-semantic-colors-positive)'
                            : 'var(--token-semantic-colors-negative)',
                        }}
                      >
                        {isReceivable ? '+' : '−'}
                        {formatCurrency(amount, currency)}
                      </p>
                      <Badge variant={badge.variant} size="sm">
                        {badge.label}
                      </Badge>
                    </div>
                    <AppIcon
                      name="chevron-right"
                      size={18}
                      color="var(--token-semantic-colors-text-tertiary)"
                    />
                  </div>
                </button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
