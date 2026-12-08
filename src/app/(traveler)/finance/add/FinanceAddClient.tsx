'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useCreateLending,
  useCreateTransaction,
  useFinanceCategories,
  useFinanceTags,
} from '@/hooks/useFinance';
import { useFriends } from '@/hooks/useFriends';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

export type TransactionFormType = 'expense' | 'income' | 'lent' | 'borrowed';
type FinancePaymentMethod = 'UPI' | 'Cash' | 'Card' | 'Net Banking' | 'Wallet' | 'Other';

const EXPENSE_CATEGORIES = [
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

const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Investments',
  'Gifts',
  'Refunds',
  'Rental',
  'Other Income',
];

const PAYMENT_METHODS: readonly FinancePaymentMethod[] = [
  'UPI',
  'Cash',
  'Card',
  'Net Banking',
  'Wallet',
  'Other',
];
const QUICK_AMOUNTS = [100, 500, 1000, 2000, 5000];
const DUE_DAYS = [
  { label: 'None', days: 0 },
  { label: '7 Days', days: 7 },
  { label: '15 Days', days: 15 },
  { label: '30 Days', days: 30 },
];

interface FriendItem {
  _id?: string;
  userId?: string;
  displayName?: string;
  name?: string;
  phoneNumber?: string;
}

export function FinanceAddClient({
  initialType,
  presetPersonName,
  presetPersonPhone,
  presetPersonUserId,
}: {
  initialType?: string;
  presetPersonName?: string;
  presetPersonPhone?: string;
  presetPersonUserId?: string;
}) {
  const router = useRouter();
  const createTransaction = useCreateTransaction();
  const createLending = useCreateLending();
  const { data: friendsData } = useFriends();

  const resolvedInitialType: TransactionFormType =
    initialType === 'income' || initialType === 'lent' || initialType === 'borrowed'
      ? initialType
      : 'expense';

  const [type, setType] = useState<TransactionFormType>(resolvedInitialType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(
    resolvedInitialType === 'income' ? 'Salary' : 'Food',
  );
  const [paymentMethod, setPaymentMethod] = useState<FinancePaymentMethod>('UPI');
  const [notes, setNotes] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');

  const { data: dynamicCategories = [] } = useFinanceCategories({
    type: type === 'income' ? 'income' : 'expense',
  });
  const { data: existingTags = [] } = useFinanceTags();

  const [personName, setPersonName] = useState(presetPersonName || '');
  const [personPhone, setPersonPhone] = useState(presetPersonPhone || '');
  const [personUserId, setPersonUserId] = useState(presetPersonUserId || '');
  const [dueDays, setDueDays] = useState<number>(0);

  const friends = useMemo<FriendItem[]>(() => {
    const raw = (friendsData as { friends?: FriendItem[] } | FriendItem[] | undefined);
    if (Array.isArray(raw)) return raw;
    return raw?.friends || [];
  }, [friendsData]);

  const isLending = type === 'lent' || type === 'borrowed';
  const isSubmitting = createTransaction.isPending || createLending.isPending;
  const activeCategories = useMemo(() => {
    const base = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const merged = new Set<string>(base);
    dynamicCategories.forEach((item) => {
      const cat = String(item.category || '').trim();
      if (cat) merged.add(cat);
    });
    return Array.from(merged);
  }, [dynamicCategories, type]);

  const tagSuggestions = useMemo(
    () =>
      existingTags
        .map((t) => (typeof t === 'string' ? t : String(t.tag || '')).trim())
        .filter((t) => Boolean(t) && !selectedTags.includes(t))
        .slice(0, 10),
    [existingTags, selectedTags],
  );

  const handleAddTag = () => {
    const cleaned = tagDraft.trim().replace(/^#/, '');
    if (!cleaned) return;
    if (!selectedTags.includes(cleaned)) {
      setSelectedTags((prev) => [...prev, cleaned]);
    }
    setTagDraft('');
  };

  const handleTypeChange = (next: TransactionFormType) => {
    setType(next);
    if (next === 'income') setCategory('Salary');
    else if (next === 'expense') setCategory('Food');
    else if (next === 'lent') setCategory('Lending');
    else setCategory('Borrowing');
  };

  const handleQuickAddAmount = (delta: number) => {
    const current = Number(amount) || 0;
    setAmount(String(current + delta));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      showToast.warning('Amount Required', 'Please enter a valid amount greater than 0.');
      return;
    }

    if (isLending) {
      if (!personName.trim()) {
        showToast.warning(
          'Contact Required',
          `Please select or enter the person you ${type === 'lent' ? 'lent money to' : 'borrowed money from'}.`,
        );
        return;
      }

      let dueDateIso: string | undefined;
      if (dueDays > 0) {
        const target = new Date();
        target.setDate(target.getDate() + dueDays);
        dueDateIso = target.toISOString();
      }

      createLending.mutate(
        {
          personName: personName.trim(),
          personPhone: personPhone.trim() || undefined,
          personUserId: personUserId.trim() || undefined,
          type,
          amount: numericAmount,
          notes: notes.trim() || undefined,
          dueDate: dueDateIso,
          paymentMethod: paymentMethod as 'UPI' | 'Cash' | 'Card' | 'Net Banking' | 'Other',
        },
        {
          onSuccess: () => {
            showToast.success(
              'Recorded',
              type === 'lent' ? 'Money lent entry saved.' : 'Money borrowed entry saved.',
            );
            router.push('/finance');
          },
          onError: (err: unknown) => {
            showToast.error(
              'Save Failed',
              err instanceof Error ? err.message : 'Failed to record lending transaction.',
            );
          },
        },
      );
      return;
    }

    if (!title.trim()) {
      showToast.warning('Title Required', 'Please provide a short description for this entry.');
      return;
    }

    createTransaction.mutate(
      {
        title: title.trim(),
        amount: numericAmount,
        type,
        category,
        paymentMethod,
        tags: selectedTags.length > 0 ? selectedTags : undefined,
        notes: notes.trim() || undefined,
        date: new Date().toISOString(),
      },
      {
        onSuccess: () => {
          showToast.success('Saved', 'Transaction recorded in your ledger.');
          router.push('/finance');
        },
        onError: (err: unknown) => {
          showToast.error(
            'Save Failed',
            err instanceof Error ? err.message : 'Failed to create transaction.',
          );
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-6">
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
          {type === 'income'
            ? 'Add Income'
            : type === 'lent'
              ? 'Record Money Lent'
              : type === 'borrowed'
                ? 'Record Money Borrowed'
                : 'Add Expense'}
        </Typography>
      </div>

      <SegmentedTabs<TransactionFormType>
        tabs={[
          { key: 'expense', label: 'Expense' },
          { key: 'income', label: 'Income' },
          { key: 'lent', label: 'Lent' },
          { key: 'borrowed', label: 'Borrowed' },
        ]}
        activeKey={type}
        onChange={handleTypeChange}
      />

      <GlassCard variant="prominent" padding="lg">
        <div className="space-y-4">
          <Input
            label="Amount (INR)"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={amount}
            onChangeText={setAmount}
            className="text-2xl font-bold tabular-nums"
          />

          <div className="flex flex-wrap gap-2">
            {QUICK_AMOUNTS.map((val) => (
              <Button
                key={val}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleQuickAddAmount(val)}
              >
                +₹{val}
              </Button>
            ))}
          </div>
        </div>
      </GlassCard>

      <Card variant="outlined" padding="lg" className="space-y-4">
        {isLending ? (
          <>
            <Input
              label={type === 'lent' ? 'Lent To (Contact Name)' : 'Borrowed From (Contact Name)'}
              placeholder="e.g. Rohan Sharma"
              value={personName}
              onChangeText={(val) => {
                setPersonName(val);
                setPersonUserId('');
              }}
            />
            <Input
              label="Phone Number (Optional)"
              placeholder="+91 9876543210"
              value={personPhone}
              onChangeText={setPersonPhone}
            />

            {friends.length > 0 && (
              <div className="space-y-2">
                <Typography variant="caption" weight="semibold" color="textSecondary">
                  Quick Select Friend
                </Typography>
                <div className="flex flex-wrap gap-2">
                  {friends.map((f, idx) => {
                    const fName = f.displayName || f.name || 'Friend';
                    const fId = f.userId || f._id || String(idx);
                    const selected = personUserId === fId || personName === fName;
                    return (
                      <button
                        key={fId}
                        type="button"
                        onClick={() => {
                          setPersonName(fName);
                          setPersonPhone(f.phoneNumber || '');
                          setPersonUserId(f.userId || f._id || '');
                        }}
                        className="rounded-full border px-3 py-1 text-xs font-medium"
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
                        {fName}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Typography variant="caption" weight="semibold" color="textSecondary">
                Due Date Reminder
              </Typography>
              <div className="flex flex-wrap gap-2">
                {DUE_DAYS.map((opt) => {
                  const active = dueDays === opt.days;
                  return (
                    <Button
                      key={opt.days}
                      type="button"
                      size="sm"
                      variant={active ? 'primary' : 'outline'}
                      onClick={() => setDueDays(opt.days)}
                    >
                      {opt.label}
                    </Button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <>
            <Input
              label="Description / Title"
              placeholder="e.g. Metro pass recharge or Monthly salary"
              value={title}
              onChangeText={setTitle}
            />

            <div className="space-y-2">
              <Typography variant="caption" weight="semibold" color="textSecondary">
                Category
              </Typography>
              <div className="flex flex-wrap gap-2">
                {activeCategories.map((cat) => {
                  const selected = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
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
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-2">
              <Typography variant="caption" weight="semibold" color="textSecondary">
                Tags (Optional)
              </Typography>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex-1 min-w-44">
                  <Input
                    placeholder="Add tag (e.g. commute, coffee)"
                    value={tagDraft}
                    onChangeText={setTagDraft}
                  />
                </div>
                <Button type="button" variant="outline" size="sm" onClick={handleAddTag}>
                  Add Tag
                </Button>
              </div>
              {selectedTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        setSelectedTags((prev) => prev.filter((item) => item !== tag))
                      }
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
                  <Typography variant="caption" color="textTertiary">
                    Saved tags:
                  </Typography>
                  {tagSuggestions.map((tag) => (
                    <button
                      key={`sug-${tag}`}
                      type="button"
                      onClick={() => setSelectedTags((prev) => [...prev, tag])}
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
          </>
        )}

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

        <Input
          label="Notes (Optional)"
          placeholder="Add any extra memo..."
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
          isLoading={isSubmitting}
          leftIcon={<AppIcon name="check" size={16} />}
        >
          Save Entry
        </Button>
      </div>
    </form>
  );
}
