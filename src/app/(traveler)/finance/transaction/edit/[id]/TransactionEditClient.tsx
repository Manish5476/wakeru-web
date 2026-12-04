'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { financeApi } from '@/api/finance';
import { useDeleteTransaction, useTransaction } from '@/hooks/useFinance';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

const CATEGORIES = [
  'Food',
  'Transport',
  'Shopping',
  'Entertainment',
  'Bills',
  'Healthcare',
  'Education',
  'Rent',
  'Travel',
  'Other',
];

const PAYMENT_METHODS = ['Cash', 'Card', 'UPI', 'Net Banking', 'Wallet', 'Other'];

interface EditableTransaction {
  _id: string;
  type: string;
  amount: number;
  title: string;
  category?: string;
  paymentMethod?: string;
  notes?: string;
}

function TransactionEditInner({ transaction }: { transaction: EditableTransaction }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [type, setType] = useState<'income' | 'expense'>(
    transaction.type === 'income' ? 'income' : 'expense',
  );
  const [amount, setAmount] = useState<string>(String(transaction.amount ?? ''));
  const [title, setTitle] = useState<string>(transaction.title ?? '');
  const [category, setCategory] = useState<string>(transaction.category ?? 'Food');
  const [paymentMethod, setPaymentMethod] = useState<string>(
    transaction.paymentMethod ?? 'UPI',
  );
  const [notes, setNotes] = useState<string>(transaction.notes ?? '');

  const updateMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      financeApi.updateTransaction(transaction._id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['all-transactions'] });
      void queryClient.invalidateQueries({ queryKey: ['finance'] });
      showToast.success('Updated', 'Transaction saved.');
      router.push(`/finance/transaction/${transaction._id}`);
    },
    onError: (err: unknown) => {
      showToast.error(
        'Update Failed',
        err instanceof Error ? err.message : 'Failed to update transaction.',
      );
    },
  });

  const { mutate: deleteTx, isPending: isDeleting } = useDeleteTransaction();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number.parseFloat(amount);
    if (!amount || !title.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      showToast.warning('Missing Info', 'Please enter a valid amount and title.');
      return;
    }
    if (type === 'expense' && !category) {
      showToast.warning('Missing Info', 'Please select a category.');
      return;
    }
    if (type === 'expense' && !paymentMethod) {
      showToast.warning('Missing Info', 'Please select a payment method.');
      return;
    }

    updateMutation.mutate({
      title: title.trim(),
      amount: numericAmount,
      type,
      category: type === 'expense' ? category : 'Income',
      paymentMethod: type === 'expense' ? paymentMethod : 'N/A',
      notes: notes.trim() || undefined,
    });
  };

  const handleDelete = () => {
    showConfirmDialog({
      title: 'Delete Transaction?',
      message: 'This action permanently deletes this transaction.',
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        deleteTx(
          { id: transaction._id, permanent: true },
          {
            onSuccess: () => {
              showToast.success('Deleted', 'Transaction deleted.');
              router.push('/finance/transactions');
            },
          },
        );
      },
    });
  };

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            leftIcon={<AppIcon name="arrow-left" size={18} />}
          >
            Back
          </Button>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Edit Transaction
          </Typography>
        </div>

        <Button
          type="button"
          variant="danger"
          size="sm"
          isLoading={isDeleting}
          onClick={handleDelete}
          leftIcon={<AppIcon name="trash-2" size={16} />}
        >
          Delete
        </Button>
      </div>

      <SegmentedTabs<'expense' | 'income'>
        tabs={[
          { key: 'expense', label: 'Expense' },
          { key: 'income', label: 'Income' },
        ]}
        activeKey={type}
        onChange={setType}
      />

      <Card variant="outlined" padding="lg" className="space-y-4">
        <Input
          label="Title"
          placeholder="Description"
          value={title}
          onChangeText={setTitle}
        />

        <Input
          label="Amount (INR)"
          type="number"
          step="0.01"
          min="0"
          value={amount}
          onChangeText={setAmount}
        />

        {type === 'expense' && (
          <>
            <div className="space-y-2">
              <Typography variant="caption" weight="semibold" color="textSecondary">
                Category
              </Typography>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((item) => {
                  const selected = category === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      className="rounded-full border px-3 py-1.5 text-xs font-medium"
                      style={{
                        borderColor: selected
                          ? 'var(--token-semantic-colors-accent)'
                          : 'var(--token-semantic-colors-border)',
                        backgroundColor: selected
                          ? 'var(--token-semantic-colors-accent)'
                          : 'var(--token-semantic-colors-surface)',
                        color: selected
                          ? 'var(--token-semantic-colors-accent-on)'
                          : 'var(--token-semantic-colors-text-secondary)',
                      }}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Typography variant="caption" weight="semibold" color="textSecondary">
                Payment Method
              </Typography>
              <div className="flex flex-wrap gap-2">
                {PAYMENT_METHODS.map((pm) => (
                  <Button
                    key={pm}
                    type="button"
                    size="sm"
                    variant={paymentMethod === pm ? 'primary' : 'outline'}
                    onClick={() => setPaymentMethod(pm)}
                  >
                    {pm}
                  </Button>
                ))}
              </div>
            </div>
          </>
        )}

        <Input
          label="Notes (Optional)"
          value={notes}
          onChangeText={setNotes}
        />
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          isLoading={updateMutation.isPending}
          leftIcon={<AppIcon name="check" size={16} />}
        >
          Save Changes
        </Button>
      </div>
    </form>
  );
}

export function TransactionEditClient({ transactionId }: { transactionId: string }) {
  const router = useRouter();
  const { data: rawTx, isLoading, isError, refetch } = useTransaction(transactionId);
  const transaction = rawTx as unknown as EditableTransaction | undefined;
  const hasCached = Boolean(transaction);

  if (isLoading && !hasCached) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Skeleton height={48} />
        <Skeleton height={280} />
      </div>
    );
  }

  if (isError && !transaction) {
    return (
      <RetryErrorState
        title="Unable to Load Transaction"
        message="Could not fetch this transaction for editing."
        onRetry={() => void refetch()}
      />
    );
  }

  if (!transaction) {
    return (
      <Card variant="outlined" padding="lg">
        <EmptyState
          icon="file-text"
          title="Transaction Not Found"
          description="We could not locate the transaction you tried to edit."
          actionLabel="All Transactions"
          onAction={() => router.push('/finance/transactions')}
        />
      </Card>
    );
  }

  return <TransactionEditInner key={transaction._id} transaction={transaction} />;
}
