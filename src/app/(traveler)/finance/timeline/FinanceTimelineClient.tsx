'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDebounce } from '@/hooks/useDebounce';
import { useInfiniteTransactions } from '@/hooks/useFinance';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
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

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, { label: string; ts: number; items: TimelineTransaction[] }>();
    transactions.forEach((tx) => {
      const date = new Date(tx.date);
      const dayKey = date.toISOString().slice(0, 10);
      const label = date.toLocaleDateString('en-IN', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      const existing = groups.get(dayKey);
      if (existing) {
        existing.items.push(tx);
      } else {
        groups.set(dayKey, { label, ts: date.getTime(), items: [tx] });
      }
    });
    return Array.from(groups.values()).sort((a, b) => b.ts - a.ts);
  }, [transactions]);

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
      ) : groupedByDate.length === 0 ? (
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
        <div className="space-y-6">
          {groupedByDate.map((group) => (
            <section key={group.label} className="space-y-2.5">
              <Typography variant="caption" weight="bold" color="textSecondary">
                {group.label.toUpperCase()}
              </Typography>
              <div className="space-y-2">
                {group.items.map((tx) => {
                  const isIncome = tx.type === 'income' || tx.type === 'repayment';
                  return (
                    <Card key={tx._id} variant="outlined" padding="md">
                      <button
                        type="button"
                        onClick={() => router.push(`/finance/transaction/${tx._id}`)}
                        className="flex w-full items-center justify-between gap-3 text-left"
                      >
                        <div>
                          <Typography variant="body" weight="semibold" color="textPrimary">
                            {tx.title || tx.category || 'Transaction'}
                          </Typography>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            {tx.category && (
                              <Badge variant="default" size="sm">
                                {tx.category}
                              </Badge>
                            )}
                            {tx.paymentMethod && (
                              <Typography variant="caption" color="textSecondary">
                                {tx.paymentMethod}
                              </Typography>
                            )}
                            <Typography variant="caption" color="textSecondary">
                              {formatDate(tx.date)}
                            </Typography>
                          </div>
                        </div>

                        <p
                          className="text-base font-bold tabular-nums"
                          style={{
                            color: isIncome
                              ? 'var(--token-semantic-colors-positive)'
                              : 'var(--token-semantic-colors-negative)',
                          }}
                        >
                          {isIncome ? '+' : '−'}
                          {formatCurrency(tx.amount || 0, 'INR')}
                        </p>
                      </button>
                    </Card>
                  );
                })}
              </div>
            </section>
          ))}

          {hasNextPage && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                isLoading={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
              >
                Load More
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
