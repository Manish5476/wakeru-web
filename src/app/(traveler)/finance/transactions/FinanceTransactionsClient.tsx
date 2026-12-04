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
import { Input } from '@/design-system/components/Input';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type TransactionType = 'all' | 'regular' | 'trip_expense' | 'income' | 'lent' | 'borrowed';
type DatePreset = 'all' | 'today' | 'this_week' | 'this_month' | 'this_year' | 'custom';

interface TransactionRow {
  _id: string;
  id?: string;
  title?: string;
  type: string;
  category?: string;
  amount: number;
  myShare?: number;
  currency?: string;
  localCurrency?: string;
  date: string;
  paymentMethod?: string;
  tripName?: string;
  personName?: string;
}

const TYPE_TABS = [
  { key: 'all', label: 'All' },
  { key: 'regular', label: 'Regular' },
  { key: 'trip_expense', label: 'Trips' },
  { key: 'income', label: 'Income' },
  { key: 'lent', label: 'Lent' },
  { key: 'borrowed', label: 'Borrowed' },
];

const DATE_TABS = [
  { key: 'all', label: 'All time' },
  { key: 'today', label: 'Today' },
  { key: 'this_week', label: 'This week' },
  { key: 'this_month', label: 'This month' },
  { key: 'this_year', label: 'This year' },
  { key: 'custom', label: 'Custom' },
];

function computeDateRange(
  preset: DatePreset,
  customStart: string,
  customEnd: string,
): { startDate?: string; endDate?: string } {
  const now = new Date();
  if (preset === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    return { startDate: start, endDate: now.toISOString() };
  }
  if (preset === 'this_week') {
    const day = now.getDay();
    const diff = now.getDate() - day;
    const start = new Date(now.getFullYear(), now.getMonth(), diff).toISOString();
    return { startDate: start, endDate: now.toISOString() };
  }
  if (preset === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    return { startDate: start, endDate: now.toISOString() };
  }
  if (preset === 'this_year') {
    const start = new Date(now.getFullYear(), 0, 1).toISOString();
    return { startDate: start, endDate: now.toISOString() };
  }
  if (preset === 'custom') {
    return {
      startDate: customStart ? new Date(`${customStart}T00:00:00.000Z`).toISOString() : undefined,
      endDate: customEnd ? new Date(`${customEnd}T23:59:59.999Z`).toISOString() : undefined,
    };
  }
  return {};
}

export function FinanceTransactionsClient() {
  const router = useRouter();
  const [typeFilter, setTypeFilter] = useState<TransactionType>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);

  const range = useMemo(
    () => computeDateRange(datePreset, customStart, customEnd),
    [datePreset, customStart, customEnd],
  );

  const {
    data,
    isLoading,
    isError,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteTransactions({
    type: typeFilter === 'all' ? undefined : typeFilter,
    search: debouncedSearch.trim() || undefined,
    startDate: range.startDate,
    endDate: range.endDate,
  });

  const transactions = useMemo<TransactionRow[]>(
    () =>
      (data?.pages.flatMap((page) => page?.transactions || []) ??
        []) as unknown as TransactionRow[],
    [data],
  );

  const hasCached = Boolean(data);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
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
              All Transactions
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Unified ledger spanning regular expenses, trip splits, income, and lending.
            </Typography>
          </div>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => router.push('/finance/add')}
          leftIcon={<AppIcon name="plus" size={16} />}
        >
          Add Transaction
        </Button>
      </div>

      <Card variant="outlined" padding="md" className="space-y-4">
        <Input
          placeholder="Search title, category, person, or trip..."
          value={search}
          onChangeText={setSearch}
        />

        <div className="space-y-2">
          <Typography variant="caption" weight="semibold" color="textSecondary">
            Type
          </Typography>
          <ScrollableTabs<TransactionType>
            tabs={TYPE_TABS as Array<{ key: TransactionType; label: string }>}
            activeKey={typeFilter}
            onChange={setTypeFilter}
          />
        </div>

        <div className="space-y-2">
          <Typography variant="caption" weight="semibold" color="textSecondary">
            Period
          </Typography>
          <ScrollableTabs<DatePreset>
            tabs={DATE_TABS as Array<{ key: DatePreset; label: string }>}
            activeKey={datePreset}
            onChange={setDatePreset}
          />
        </div>

        {datePreset === 'custom' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="From"
              type="date"
              value={customStart}
              onChangeText={setCustomStart}
            />
            <Input
              label="To"
              type="date"
              value={customEnd}
              onChangeText={setCustomEnd}
            />
          </div>
        )}
      </Card>

      {isLoading && !hasCached ? (
        <div className="space-y-3">
          <Skeleton height={88} />
          <Skeleton height={88} />
          <Skeleton height={88} />
        </div>
      ) : isError && !data ? (
        <RetryErrorState
          title="Unable to Load Transactions"
          message="Could not load transaction history."
          onRetry={() => void refetch()}
        />
      ) : transactions.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="layers"
            title="No Transactions Found"
            description="No entries match your active filters."
            actionLabel="Add Transaction"
            onAction={() => router.push('/finance/add')}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {transactions.map((tx) => {
            const amount = tx.myShare ?? tx.amount ?? 0;
            const currency = tx.localCurrency || tx.currency || 'INR';
            const isCredit =
              tx.type === 'income' || tx.type === 'repayment' || tx.type === 'lent';

            return (
              <Card key={tx._id || tx.id} variant="outlined" padding="md">
                <button
                  type="button"
                  onClick={() => router.push(`/finance/transaction/${tx._id || tx.id}`)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 text-left"
                >
                  <div>
                    <Typography variant="body" weight="semibold" color="textPrimary">
                      {tx.title || tx.personName || tx.category || 'Transaction'}
                    </Typography>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge variant="default" size="sm">
                        {(tx.type || 'expense').replace('_', ' ').toUpperCase()}
                      </Badge>
                      {tx.category && (
                        <Badge variant="info" size="sm">
                          {tx.category}
                        </Badge>
                      )}
                      {tx.tripName && (
                        <Typography variant="caption" color="textSecondary">
                          {tx.tripName}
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
                      color: isCredit
                        ? 'var(--token-semantic-colors-positive)'
                        : 'var(--token-semantic-colors-negative)',
                    }}
                  >
                    {isCredit ? '+' : '−'}
                    {formatCurrency(amount, currency)}
                  </p>
                </button>
              </Card>
            );
          })}

          {hasNextPage && (
            <div className="flex justify-center pt-2">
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
