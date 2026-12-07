'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDebounce } from '@/hooks/useDebounce';
import { useInfiniteTransactions } from '@/hooks/useFinance';
import { formatCurrency } from '@/lib/formatters';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { TransactionTimeline } from '@/design-system/components/TransactionTimeline';
import { Typography } from '@/design-system/components/Typography';

type TimelineFilter = 'all' | 'expense' | 'income';

interface TimelineTransaction {
  _id: string;
  title?: string;
  type?: string;
  category?: string;
  amount: number;
  date: string;
  paymentMethod?: string;
}

export function FinanceTimelineClient() {
  const router = useRouter();
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 400);

  const {
    data,
    isLoading,
    isError,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteTransactions({
    type: filter === 'all' ? undefined : filter,
    search: debouncedQuery.trim() || undefined,
  });

  const transactions = useMemo<TimelineTransaction[]>(
    () =>
      (data?.pages.flatMap((page) => page?.transactions || []) ??
        []) as unknown as TimelineTransaction[],
    [data],
  );

  const timelineItems = useMemo(
    () =>
      transactions.map((transaction, index) => {
        const isCredit =
          transaction.type === 'income' || transaction.type === 'repayment';
        return {
          id:
            transaction._id ||
            `${transaction.title || transaction.category || 'transaction'}-${transaction.date}-${index}`,
          source: transaction,
          title: transaction.title || transaction.category || 'Transaction',
          date: transaction.date,
          amount: transaction.amount || 0,
          currency: 'INR',
          category: transaction.category || 'other',
          categoryLabel: isCredit ? 'Income' : 'Expense',
          detail: transaction.paymentMethod,
          direction: isCredit ? ('credit' as const) : ('debit' as const),
        };
      }),
    [transactions],
  );

  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + (t.amount || 0), 0);
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const hasCached = Boolean(data);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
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
          <div>
            <Typography variant="h1" weight="bold" color="textPrimary">
              Cashflow Timeline
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Chronological daily record of income and expenses.
            </Typography>
          </div>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => router.push('/finance/add')}
          leftIcon={<AppIcon name="plus" size={16} />}
        >
          Add Entry
        </Button>
      </div>

      {/* Totals Strip */}
      <GlassCard variant="prominent" padding="md">
        <div className="grid grid-cols-2 gap-4 tabular-nums">
          <div>
            <Typography variant="caption" color="textSecondary">
              TOTAL INCOME
            </Typography>
            <p
              className="mt-1 text-xl font-bold"
              style={{ color: 'var(--token-semantic-colors-positive)' }}
            >
              +{formatCurrency(totalIncome, 'INR')}
            </p>
          </div>
          <div>
            <Typography variant="caption" color="textSecondary">
              TOTAL EXPENSES
            </Typography>
            <p
              className="mt-1 text-xl font-bold"
              style={{ color: 'var(--token-semantic-colors-negative)' }}
            >
              −{formatCurrency(totalExpense, 'INR')}
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Filters */}
      <div className="space-y-3">
        <SegmentedTabs<TimelineFilter>
          tabs={[
            { key: 'all', label: 'All' },
            { key: 'expense', label: 'Expenses' },
            { key: 'income', label: 'Income' },
          ]}
          activeKey={filter}
          onChange={setFilter}
        />
        <Input
          placeholder="Search timeline entries..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </div>

      {isLoading && !hasCached ? (
        <div className="space-y-3">
          <Skeleton height={96} />
          <Skeleton height={96} />
        </div>
      ) : isError && !data ? (
        <RetryErrorState
          title="Unable to Load Timeline"
          message="Could not fetch chronological finance transactions."
          onRetry={() => void refetch()}
        />
      ) : timelineItems.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="calendar"
            title="No Timeline Entries"
            description="Transactions matching your selected filter will appear grouped by day."
            actionLabel="Add Entry"
            onAction={() => router.push('/finance/add')}
          />
        </Card>
      ) : (
        <TransactionTimeline
          items={timelineItems}
          newestFirst
          hasNextPage={Boolean(hasNextPage)}
          isFetchingNextPage={isFetchingNextPage}
          onItemClick={(transaction) =>
            router.push(`/finance/transaction/${transaction._id}`)
          }
          onLoadMore={() => void fetchNextPage()}
        />
      )}
    </div>
  );
}
