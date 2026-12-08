'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useDeleteTransaction,
  useFinanceCategories,
  useFinanceTags,
  useTransaction,
  useUpdateTransaction,
} from '@/hooks/useFinance';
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

const PAYMENT_METHODS = ['Cash', 'Card', 'UPI', 'Net Banking', 'Wallet', 'Other'] as const;
type PaymentMethodValue = (typeof PAYMENT_METHODS)[number];

interface EditableTransaction {
  _id: string;
  type: string;
  amount: number;
  title: string;
  category?: string;
  paymentMethod?: string;
  tags?: string[];
  notes?: string;
}

function TransactionEditInner({ transaction }: { transaction: EditableTransaction }) {
  const router = useRouter();

  const [type, setType] = useState<'income' | 'expense'>(
    transaction.type === 'income' ? 'income' : 'expense',
  );
  const [amount, setAmount] = useState<string>(String(transaction.amount ?? ''));
  const [title, setTitle] = useState<string>(transaction.title ?? '');
  const [category, setCategory] = useState<string>(transaction.category ?? 'Food');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodValue>(
    (PAYMENT_METHODS.includes(transaction.paymentMethod as PaymentMethodValue)
      ? transaction.paymentMethod
      : 'UPI') as PaymentMethodValue,
  );
  const [notes, setNotes] = useState<string>(transaction.notes ?? '');
  const [tags, setTags] = useState<string[]>(transaction.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');

  const { data: savedCategories = [] } = useFinanceCategories({
    type: type === 'income' ? 'income' : 'expense',
  });
  const { data: savedTags = [] } = useFinanceTags();

  const mergedCategories = useMemo(() => {
    const set = new Set<string>(CATEGORIES);
    savedCategories.forEach((item) => {
      const cat = String(item.category || '').trim();
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [savedCategories]);

  const tagSuggestions = useMemo(
    () =>
      savedTags
        .map((t) => (typeof t === 'string' ? t : String(t.tag || '')).trim())
        .filter((t) => Boolean(t) && !tags.includes(t))
        .slice(0, 8),
    [savedTags, tags],
  );

  const updateMutation = useUpdateTransaction();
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

    updateMutation.mutate(
      {
        id: transaction._id,
        data: {
          title: title.trim(),
          amount: numericAmount,
          type,
          category: type === 'expense' ? category : 'Income',
          paymentMethod: type === 'expense' ? paymentMethod : 'Other',
          tags: tags.length > 0 ? tags : undefined,
          notes: notes.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          showToast.success('Updated', 'Transaction saved.');
          router.push(`/finance/transaction/${transaction._id}`);
        },
        onError: (err: unknown) => {
          showToast.error(
            'Update Failed',
            err instanceof Error ? err.message : 'Failed to update transaction.',
          );
        },
      },
    );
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
                {mergedCategories.map((item) => {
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

        <div className="space-y-2">
          <Typography variant="caption" weight="semibold" color="textSecondary">
            Tags (Optional)
          </Typography>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-44">
              <Input
                placeholder="Add tag..."
                value={tagDraft}
                onChangeText={setTagDraft}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const cleaned = tagDraft.trim().replace(/^#/, '');
                if (cleaned && !tags.includes(cleaned)) {
                  setTags((prev) => [...prev, cleaned]);
                }
                setTagDraft('');
              }}
            >
              Add Tag
            </Button>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                  className="rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer"
                  style={{
                    borderColor: 'var(--token-semantic-colors-interaction-primary-default)',
                    backgroundColor: 'var(--token-semantic-colors-interaction-primary-default)',
                    color: 'var(--token-semantic-colors-text-inverse)',
                  }}
                >
                  #{tag} ×
                </button>
              ))}
            </div>
          )}
          {tagSuggestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {tagSuggestions.map((tag) => (
                <button
                  key={`sug-${tag}`}
                  type="button"
                  onClick={() => setTags((prev) => [...prev, tag])}
                  className="rounded-full border px-2.5 py-0.5 text-xs cursor-pointer"
                  style={{
                    borderColor: 'var(--token-semantic-colors-border-light)',
                    color: 'var(--token-semantic-colors-text-secondary)',
                  }}
                >
                  +{tag}
                </button>
              ))}
            </div>
          )}
        </div>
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
