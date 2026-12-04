'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateTransaction } from '@/hooks/useFinance';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Input } from '@/design-system/components/Input';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type FinancePaymentMethod = 'Cash' | 'Card' | 'UPI' | 'Net Banking' | 'Wallet' | 'Other';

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

const PAYMENT_METHODS: readonly FinancePaymentMethod[] = [
  'Cash',
  'Card',
  'UPI',
  'Net Banking',
  'Wallet',
  'Other',
];

export function TransactionCreateClient() {
  const router = useRouter();
  const createTransaction = useCreateTransaction();

  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<FinancePaymentMethod | ''>('');
  const [notes, setNotes] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number.parseFloat(amount);
    if (!amount || !title.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      showToast.warning('Missing Info', 'Please enter a valid amount and title.');
      return;
    }
    if (type === 'expense' && !category) {
      showToast.warning('Missing Info', 'Please select a category for the expense.');
      return;
    }
    if (type === 'expense' && !paymentMethod) {
      showToast.warning('Missing Info', 'Please select a payment method.');
      return;
    }

    createTransaction.mutate(
      {
        title: title.trim(),
        amount: numericAmount,
        type,
        category: type === 'expense' ? category : 'Income',
        paymentMethod: type === 'expense' ? paymentMethod || 'Other' : 'Other',
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: () => {
          showToast.success('Created', 'Transaction created successfully.');
          router.back();
        },
        onError: (err: unknown) => {
          showToast.error(
            'Create Failed',
            err instanceof Error ? err.message : 'Failed to create transaction.',
          );
        },
      },
    );
  };

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-2xl space-y-6">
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
          {type === 'expense' ? 'Add Expense' : 'Add Income'}
        </Typography>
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
          placeholder="What was this transaction for?"
          value={title}
          onChangeText={setTitle}
        />

        <Input
          label="Amount (INR)"
          type="number"
          step="0.01"
          min="0"
          placeholder="0.00"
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
                {PAYMENT_METHODS.map((pm) => {
                  const selected = paymentMethod === pm;
                  return (
                    <Button
                      key={pm}
                      type="button"
                      size="sm"
                      variant={selected ? 'primary' : 'outline'}
                      onClick={() => setPaymentMethod(pm)}
                    >
                      {pm}
                    </Button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        <Input
          label="Notes (Optional)"
          placeholder="Additional details..."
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
          isLoading={createTransaction.isPending}
          leftIcon={<AppIcon name="check" size={16} />}
        >
          Save Transaction
        </Button>
      </div>
    </form>
  );
}
