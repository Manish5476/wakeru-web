'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useDeleteTransaction,
  useLendingDetails,
  useRecordRepayment,
  useRestoreTransaction,
  useTransaction,
} from '@/hooks/useFinance';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { Typography } from '@/design-system/components/Typography';

interface DetailTransaction {
  _id: string;
  title?: string;
  type: string;
  category?: string;
  amount: number;
  myShare?: number;
  totalExpenseAmount?: number;
  currency?: string;
  localCurrency?: string;
  date: string;
  paymentMethod?: string;
  notes?: string;
  relationshipId?: string;
  personName?: string;
  personPhone?: string;
  paidByName?: string;
  splitWith?: string[];
  tripId?: string | { _id: string; title?: string };
}

interface DebtSummary {
  _id: string;
  personName?: string;
  phone?: string;
  outstandingAmount: number;
  originalAmount?: number;
  status?: string;
}

interface RepaymentItem {
  _id?: string;
  amount: number;
  paymentMethod?: string;
  date?: string;
  createdAt?: string;
  notes?: string;
}

type RepaymentPaymentMethod = 'UPI' | 'Cash' | 'Card' | 'Net Banking' | 'Other';
const REPAYMENT_METHODS: readonly RepaymentPaymentMethod[] = [
  'UPI',
  'Cash',
  'Card',
  'Net Banking',
  'Other',
];

export function TransactionDetailsClient({ transactionId }: { transactionId: string }) {
  const router = useRouter();

  const {
    data: rawTx,
    isLoading,
    isError,
    refetch: refetchTx,
  } = useTransaction(transactionId);

  const tx = rawTx as unknown as DetailTransaction | undefined;
  const relationshipId = tx?.relationshipId || '';

  const { data: debtRaw, refetch: refetchDebt } = useLendingDetails(relationshipId);
  const debtData = debtRaw as
    | { debt?: DebtSummary; repayments?: RepaymentItem[] }
    | undefined;
  const debt = debtData?.debt;
  const repayments = debtData?.repayments || [];

  const { mutate: deleteTx, isPending: isDeleting } = useDeleteTransaction();
  const restoreTx = useRestoreTransaction();
  const recordRepayment = useRecordRepayment();
  const [archivedNow, setArchivedNow] = useState(false);

  const [repayModalOpen, setRepayModalOpen] = useState(false);
  const [repayAmount, setRepayAmount] = useState('');
  const [repayMethod, setRepayMethod] = useState<RepaymentPaymentMethod>('UPI');
  const [repayNotes, setRepayNotes] = useState('');

  const hasCached = Boolean(tx);

  if (isLoading && !hasCached) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={180} />
        <Skeleton height={220} />
      </div>
    );
  }

  if (isError && !tx) {
    return (
      <RetryErrorState
        title="Unable to Load Transaction"
        message="Could not fetch this transaction record."
        onRetry={() => void refetchTx()}
      />
    );
  }

  if (!tx) {
    return (
      <Card variant="outlined" padding="lg">
        <EmptyState
          icon="file-text"
          title={archivedNow ? 'Transaction Archived' : 'Transaction Not Found'}
          description={
            archivedNow
              ? 'This transaction was archived. You can restore it immediately or return to all transactions.'
              : 'This transaction may have been removed or archived.'
          }
          actionLabel={archivedNow ? 'Restore Transaction' : 'All Transactions'}
          onAction={() => {
            if (archivedNow) {
              restoreTx.mutate(transactionId, {
                onSuccess: () => {
                  setArchivedNow(false);
                  showToast.success('Restored', 'Transaction restored to ledger.');
                  void refetchTx();
                },
                onError: (err: unknown) => {
                  showToast.error(
                    'Restore Failed',
                    err instanceof Error ? err.message : 'Unable to restore transaction.',
                  );
                },
              });
              return;
            }
            router.push('/finance/transactions');
          }}
        />
      </Card>
    );
  }

  const isLent = tx.type === 'lent';
  const isBorrowed = tx.type === 'borrowed';
  const isRepayment = tx.type === 'repayment';
  const isLendingTx = isLent || isBorrowed || isRepayment || Boolean(relationshipId);
  const isExpense = tx.type === 'expense' || tx.type === 'trip_expense' || tx.type === 'settlement_paid';
  const shareAmount = tx.myShare ?? tx.amount ?? 0;
  const currency = tx.localCurrency || tx.currency || 'INR';
  const isDebit = isExpense || isBorrowed;
  const outstandingAmount = debt ? debt.outstandingAmount : tx.amount || 0;
  const resolvedTripId =
    typeof tx.tripId === 'string' ? tx.tripId : tx.tripId?._id;
  const resolvedTripTitle =
    typeof tx.tripId === 'object' && tx.tripId !== null ? tx.tripId.title : undefined;

  const handleArchive = () => {
    showConfirmDialog({
      title: 'Archive Transaction',
      message: 'Move this transaction out of your active ledger? You can restore it anytime.',
      confirmLabel: 'Archive',
      destructive: true,
      onConfirm: () => {
        deleteTx(
          { id: tx._id, permanent: false },
          {
            onSuccess: () => {
              setArchivedNow(true);
              showToast.success('Archived', 'Transaction archived. You can restore it now.');
            },
            onError: (err: unknown) => {
              showToast.error(
                'Archive Failed',
                err instanceof Error ? err.message : 'Unable to archive transaction.',
              );
            },
          },
        );
      },
    });
  };

  const handleDelete = () => {
    showConfirmDialog({
      title: 'Delete Transaction Permanently',
      message: 'Are you sure you want to delete this transaction forever? This cannot be undone.',
      confirmLabel: 'Delete Permanently',
      destructive: true,
      onConfirm: () => {
        deleteTx(
          { id: tx._id, permanent: true },
          {
            onSuccess: () => {
              showToast.success('Deleted', 'Transaction removed.');
              router.push('/finance/transactions');
            },
            onError: (err: unknown) => {
              showToast.error(
                'Delete Failed',
                err instanceof Error ? err.message : 'Unable to delete transaction.',
              );
            },
          },
        );
      },
    });
  };

  const handleCopy = async () => {
    try {
      const prefix = isDebit ? '−' : '+';
      await navigator.clipboard.writeText(
        `${tx.title || tx.category || 'Transaction'}: ${prefix}${formatCurrency(shareAmount, currency)} (${formatDate(tx.date)})`,
      );
      showToast.success('Copied', 'Transaction details copied to clipboard.');
    } catch {
      showToast.error('Copy Failed', 'Could not access clipboard.');
    }
  };

  const handleOpenRepay = () => {
    setRepayAmount(String(outstandingAmount));
    setRepayMethod('UPI');
    setRepayNotes('');
    setRepayModalOpen(true);
  };

  const handleSubmitRepayment = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(repayAmount);
    if (!repayAmount || Number.isNaN(numeric) || numeric <= 0) {
      showToast.warning('Invalid Amount', 'Please enter a valid positive amount.');
      return;
    }
    if (numeric > outstandingAmount) {
      showToast.warning(
        'Amount Exceeds Balance',
        `Maximum outstanding balance is ${formatCurrency(outstandingAmount, currency)}.`,
      );
      return;
    }

    const targetDebtId = debt?._id || relationshipId;
    if (!targetDebtId) {
      showToast.error('Error', 'No associated lending record found.');
      return;
    }

    recordRepayment.mutate(
      {
        id: targetDebtId,
        data: {
          amount: numeric,
          paymentMethod: repayMethod,
          notes: repayNotes.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          setRepayModalOpen(false);
          showToast.success(
            'Repayment Recorded',
            `${formatCurrency(numeric, currency)} recorded successfully.`,
          );
          void refetchTx();
          void refetchDebt();
        },
        onError: (err: unknown) => {
          showToast.error(
            'Repayment Failed',
            err instanceof Error ? err.message : 'Could not record repayment.',
          );
        },
      },
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            leftIcon={<AppIcon name="arrow-left" size={18} />}
          >
            Back
          </Button>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Transaction Details
          </Typography>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleCopy()}
            leftIcon={<AppIcon name="copy" size={16} />}
          >
            Copy
          </Button>
          {tx.type !== 'trip_expense' ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/finance/transaction/edit/${tx._id}`)}
              leftIcon={<AppIcon name="edit-2" size={16} />}
            >
              Edit
            </Button>
          ) : resolvedTripId ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/trips/${resolvedTripId}`)}
              leftIcon={<AppIcon name="map" size={16} />}
            >
              Open Trip
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            isLoading={isDeleting}
            onClick={handleArchive}
            leftIcon={<AppIcon name="archive" size={16} />}
          >
            Archive
          </Button>
          <Button
            variant="danger"
            size="sm"
            isLoading={isDeleting}
            onClick={handleDelete}
            leftIcon={<AppIcon name="trash-2" size={16} />}
          >
            Delete
          </Button>
        </div>
      </div>

      {archivedNow ? (
        <Card variant="outlined" padding="md" className="flex flex-wrap items-center justify-between gap-3">
          <Typography variant="bodySm" color="textSecondary">
            This transaction has been archived.
          </Typography>
          <Button
            variant="primary"
            size="sm"
            loading={restoreTx.isPending}
            onClick={() =>
              restoreTx.mutate(tx._id, {
                onSuccess: () => {
                  setArchivedNow(false);
                  showToast.success('Restored', 'Transaction restored to active ledger.');
                  void refetchTx();
                },
                onError: (err: unknown) => {
                  showToast.error(
                    'Restore Failed',
                    err instanceof Error ? err.message : 'Unable to restore transaction.',
                  );
                },
              })
            }
            leftIcon={<AppIcon name="refresh-cw" size={15} />}
          >
            Restore Transaction
          </Button>
        </Card>
      ) : null}

      {/* Hero Summary Card */}
      <GlassCard variant="prominent" padding="lg">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="default" size="sm">
              {(tx.type || 'expense').replace('_', ' ').toUpperCase()}
            </Badge>
            {tx.category && (
              <Badge variant="info" size="sm">
                {tx.category}
              </Badge>
            )}
          </div>

          <Typography variant="h2" weight="bold" color="textPrimary">
            {tx.title || tx.personName || tx.category || 'Transaction'}
          </Typography>

          <p
            className="text-3xl font-extrabold tabular-nums"
            style={{
              color: isDebit
                ? 'var(--token-semantic-colors-negative)'
                : 'var(--token-semantic-colors-positive)',
            }}
          >
            {isDebit ? '−' : '+'}
            {formatCurrency(shareAmount, currency)}
          </p>

          {typeof tx.totalExpenseAmount === 'number' && tx.totalExpenseAmount !== shareAmount && (
            <Typography variant="caption" color="textSecondary" className="tabular-nums">
              Total bill amount: {formatCurrency(tx.totalExpenseAmount, currency)}
            </Typography>
          )}
        </div>
      </GlassCard>

      {/* Metadata */}
      <Card variant="outlined" padding="md" className="space-y-3">
        <Typography variant="h3" weight="bold" color="textPrimary">
          Ledger Metadata
        </Typography>

        <div className="divide-y" style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}>
          <div className="flex justify-between py-2.5 text-sm">
            <span className="text-text-secondary">Date</span>
            <span className="font-semibold text-text-primary">{formatDate(tx.date)}</span>
          </div>
          {tx.paymentMethod && (
            <div className="flex justify-between py-2.5 text-sm">
              <span className="text-text-secondary">Payment Method</span>
              <span className="font-semibold text-text-primary">{tx.paymentMethod}</span>
            </div>
          )}
          {resolvedTripId && (
            <div className="flex justify-between py-2.5 text-sm">
              <span className="text-text-secondary">Trip</span>
              <button
                type="button"
                onClick={() => router.push(`/trips/${resolvedTripId}`)}
                className="font-semibold underline-offset-2 hover:underline"
                style={{ color: 'var(--token-semantic-colors-interaction-primary-default)' }}
              >
                {resolvedTripTitle || 'View Trip'}
              </button>
            </div>
          )}
          {tx.personName && (
            <div className="flex justify-between py-2.5 text-sm">
              <span className="text-text-secondary">Counterparty</span>
              <span className="font-semibold text-text-primary">{tx.personName}</span>
            </div>
          )}
          {tx.paidByName && (
            <div className="flex justify-between py-2.5 text-sm">
              <span className="text-text-secondary">Paid By</span>
              <span className="font-semibold text-text-primary">{tx.paidByName}</span>
            </div>
          )}
          {Array.isArray(tx.splitWith) && tx.splitWith.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <span className="text-text-secondary">Split With ({tx.splitWith.length})</span>
              <div className="flex flex-wrap gap-1.5">
                {tx.splitWith.map((member, idx) => (
                  <Badge key={`${member}-${idx}`} variant="neutral" size="sm">
                    {member}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {tx.notes && (
          <div
            className="rounded-xl border p-3"
            style={{
              borderColor: 'var(--token-semantic-colors-border-light)',
              backgroundColor: 'var(--token-semantic-colors-surface-muted)',
            }}
          >
            <Typography variant="caption" weight="semibold" color="textSecondary">
              Notes
            </Typography>
            <Typography variant="body" color="textPrimary" className="mt-1">
              {tx.notes}
            </Typography>
          </div>
        )}
      </Card>

      {/* Lending / Repayment Panel */}
      {isLendingTx && (
        <Card variant="outlined" padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Typography variant="h3" weight="bold" color="textPrimary">
                Lending & Repayment Tracker
              </Typography>
              <Typography variant="caption" color="textSecondary" className="tabular-nums">
                Outstanding balance: {formatCurrency(outstandingAmount, currency)}
              </Typography>
            </div>

            {outstandingAmount > 0 && (
              <div className="flex flex-wrap gap-2">
                {isLent && (
                  <a
                    href={`https://wa.me/${(debt?.phone || tx.personPhone || '').replace(/\D/g, '')}?text=${encodeURIComponent(
                      `Hi ${debt?.personName || tx.personName || 'there'}, quick reminder regarding ${formatCurrency(outstandingAmount, currency)} (${tx.title || 'IOU'}) on Wakeru.`,
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center rounded-xl border px-3 py-1.5 text-xs font-semibold"
                    style={{
                      borderColor: 'var(--token-semantic-colors-border)',
                      color: 'var(--token-semantic-colors-text-primary)',
                    }}
                  >
                    WhatsApp Remind
                  </a>
                )}
                <Button variant="primary" size="sm" onClick={handleOpenRepay}>
                  Record Repayment
                </Button>
              </div>
            )}
          </div>

          {repayments.length > 0 && (
            <div className="space-y-2">
              <Typography variant="caption" weight="semibold" color="textSecondary">
                Repayment History
              </Typography>
              {repayments.map((rep, idx) => (
                <div
                  key={rep._id || idx}
                  className="flex items-center justify-between rounded-xl border p-3 text-sm"
                  style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
                >
                  <div>
                    <Typography variant="body" weight="medium" color="textPrimary">
                      {rep.paymentMethod || 'Transfer'}
                    </Typography>
                    {rep.notes && (
                      <Typography variant="caption" color="textSecondary">
                        {rep.notes}
                      </Typography>
                    )}
                  </div>
                  <Typography variant="body" weight="bold" color="textPrimary" className="tabular-nums">
                    {formatCurrency(rep.amount, currency)}
                  </Typography>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Record Repayment Modal */}
      <Modal
        isOpen={repayModalOpen}
        onClose={() => setRepayModalOpen(false)}
        title="Record Repayment"
        description={`Outstanding balance: ${formatCurrency(outstandingAmount, currency)}`}
      >
        <form onSubmit={handleSubmitRepayment} className="space-y-4">
          <Input
            label={`Repayment Amount (${currency})`}
            type="number"
            step="0.01"
            min="0"
            value={repayAmount}
            onChangeText={setRepayAmount}
          />

          <div className="space-y-2">
            <Typography variant="caption" weight="semibold" color="textSecondary">
              Payment Method
            </Typography>
            <div className="flex flex-wrap gap-2">
              {REPAYMENT_METHODS.map((m) => (
                <Button
                  key={m}
                  type="button"
                  size="sm"
                  variant={repayMethod === m ? 'primary' : 'outline'}
                  onClick={() => setRepayMethod(m)}
                >
                  {m}
                </Button>
              ))}
            </div>
          </div>

          <Input
            label="Notes (Optional)"
            placeholder="UPI reference or memo"
            value={repayNotes}
            onChangeText={setRepayNotes}
          />

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRepayModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={recordRepayment.isPending}>
              Save Repayment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
