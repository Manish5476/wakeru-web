'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ledgerApi } from '@/api/ledger';
import { formatCurrency } from '@/lib/formatters';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { Modal } from '@/design-system/components/Modal';
import { Typography } from '@/design-system/components/Typography';

export function BalanceBreakdownModal({
  visible,
  onClose,
  currency = 'INR',
}: {
  visible: boolean;
  onClose: () => void;
  currency?: string;
}) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['ledger', 'breakdown'],
    queryFn: async () => {
      const res = await ledgerApi.getBreakdown();
      if (!res.success || !res.data) {
        throw new Error(res.message || 'Could not fetch breakdown');
      }
      return res.data;
    },
    enabled: visible,
    staleTime: 30_000,
  });

  const netBalance = data?.netBalance ?? 0;
  const isPositive = netBalance > 0;
  const isZero = Math.abs(netBalance) < 0.01;

  return (
    <Modal
      isOpen={visible}
      onClose={onClose}
      title="Balance Calculation"
      description="Deterministic Canonical Ledger Engine"
      size="lg"
    >
      {isLoading ? (
        <div className="space-y-4 py-4">
          <Skeleton height={110} />
          <Skeleton height={160} />
        </div>
      ) : isError || !data ? (
        <RetryErrorState
          title="Unable to load calculation data"
          message={
            error instanceof Error
              ? error.message
              : 'Failed to load ledger breakdown'
          }
          onRetry={() => void refetch()}
        />
      ) : (
        <div className="space-y-5">
          <div
            className="rounded-2xl border p-4 space-y-2"
            style={{
              backgroundColor: isZero
                ? 'var(--token-semantic-colors-surface-sunken)'
                : isPositive
                  ? 'var(--token-semantic-colors-feedback-success-background)'
                  : 'var(--token-semantic-colors-feedback-error-background)',
              borderColor: isZero
                ? 'var(--token-semantic-colors-border-default)'
                : isPositive
                  ? 'var(--token-semantic-colors-feedback-success-border)'
                  : 'var(--token-semantic-colors-feedback-error-border)',
            }}
          >
            <Typography variant="overline" weight="bold" color="textSecondary">
              YOUR NET POSITION
            </Typography>
            <p
              className="text-3xl font-extrabold"
              style={{
                fontVariantNumeric: 'var(--token-domain-typography-currency-variant)',
                color: isZero
                  ? 'var(--token-semantic-colors-text-primary)'
                  : isPositive
                    ? 'var(--token-domain-colors-balance-positive)'
                    : 'var(--token-domain-colors-balance-negative)',
              }}
            >
              {isZero ? '' : isPositive ? '+' : '-'}
              {formatCurrency(Math.abs(netBalance), currency)}
            </p>
            <Typography variant="bodySm" color="textPrimary">
              {isZero
                ? 'All trip expenses and debts are completely settled up.'
                : isPositive
                  ? `You have paid ${formatCurrency(Math.abs(netBalance), currency)} more for group expenses than your personal share. Your friends owe this amount to you.`
                  : `You have consumed ${formatCurrency(Math.abs(netBalance), currency)} more in shared expenses than you paid upfront. You owe this amount to your friends.`}
            </Typography>
          </div>

          <div className="space-y-2">
            <Typography variant="overline" weight="bold" color="textSecondary">
              HOW THIS WAS CALCULATED
            </Typography>
            <div
              className="rounded-xl border divide-y"
              style={{
                backgroundColor: 'var(--token-semantic-colors-surface-elevated)',
                borderColor: 'var(--token-semantic-colors-border-default)',
              }}
            >
              <div className="flex items-center justify-between p-3.5 gap-3">
                <div>
                  <Typography variant="bodySm" weight="semibold" color="textPrimary">
                    Total Paid by You
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Expenses you covered upfront
                  </Typography>
                </div>
                <Typography variant="bodySm" weight="bold" color="success">
                  +{formatCurrency(data.totalPaidByUser, currency)}
                </Typography>
              </div>

              <div className="flex items-center justify-between p-3.5 gap-3">
                <div>
                  <Typography variant="bodySm" weight="semibold" color="textPrimary">
                    Your Consumption Share
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Your splits across all trip expenses
                  </Typography>
                </div>
                <Typography variant="bodySm" weight="bold" color="danger">
                  -{formatCurrency(data.userShareOfExpenses, currency)}
                </Typography>
              </div>

              {data.settledPaid > 0 ? (
                <div className="flex items-center justify-between p-3.5 gap-3">
                  <div>
                    <Typography variant="bodySm" weight="semibold" color="textPrimary">
                      Settlements Paid Out
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Confirmed repayments sent by you
                    </Typography>
                  </div>
                  <Typography variant="bodySm" weight="bold" color="success">
                    +{formatCurrency(data.settledPaid, currency)}
                  </Typography>
                </div>
              ) : null}

              {data.settledReceived > 0 ? (
                <div className="flex items-center justify-between p-3.5 gap-3">
                  <div>
                    <Typography variant="bodySm" weight="semibold" color="textPrimary">
                      Settlements Received
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Confirmed repayments collected by you
                    </Typography>
                  </div>
                  <Typography variant="bodySm" weight="bold" color="danger">
                    -{formatCurrency(data.settledReceived, currency)}
                  </Typography>
                </div>
              ) : null}
            </div>
          </div>

          {data.formula ? (
            <div
              className="flex items-start gap-2 rounded-xl border p-3"
              style={{
                backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                borderColor: 'var(--token-semantic-colors-border-subtle)',
              }}
            >
              <AppIcon
                name="info"
                size={16}
                color="var(--token-semantic-colors-text-secondary)"
                className="shrink-0 mt-0.5"
              />
              <Typography variant="caption" color="textSecondary">
                {data.formula}
              </Typography>
            </div>
          ) : null}

          <div className="flex justify-end">
            <Button variant="primary" size="md" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
