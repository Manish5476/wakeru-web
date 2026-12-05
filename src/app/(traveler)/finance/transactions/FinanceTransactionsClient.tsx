'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDebounce } from '@/hooks/useDebounce';
import { useInfiniteTransactions } from '@/hooks/useFinance';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { useRegionStore } from '@/stores/region.store';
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
    const diffToMonday = day === 0 ? 6 : day - 1;
    const start = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - diffToMonday,
    ).toISOString();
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
  const regionCurrency = useRegionStore((s) => s.currency) || 'INR';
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

  const totals = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    transactions.forEach((tx) => {
      const amt = tx.myShare ?? tx.amount ?? 0;
      const isCredit =
        tx.type === 'income' || tx.type === 'repayment' || tx.type === 'lent';
      if (isCredit) inflow += amt;
      else outflow += amt;
    });
    return { inflow, outflow, net: inflow - outflow };
  }, [transactions]);

  const groupedTransactions = useMemo(() => {
    const groups: Array<{ dateLabel: string; items: TransactionRow[] }> = [];
    const map = new Map<string, TransactionRow[]>();
    const today = new Date();
    const todayIso = today.toISOString().split('T')[0];
    const yesterdayIso = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - 1,
    )
      .toISOString()
      .split('T')[0];

    transactions.forEach((tx) => {
      const iso = String(tx.date || '').split('T')[0] || 'Unknown';
      const label =
        iso === todayIso
          ? 'Today'
          : iso === yesterdayIso
            ? 'Yesterday'
            : tx.date
              ? formatDate(tx.date)
              : 'Undated';
      const existing = map.get(label);
      if (existing) existing.push(tx);
      else map.set(label, [tx]);
    });

    map.forEach((items, dateLabel) => groups.push({ dateLabel, items }));
    return groups;
  }, [transactions]);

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

      {transactions.length > 0 && (
        <Card variant="outlined" padding="md">
          <div className="grid grid-cols-3 gap-3 text-center tabular-nums">
            <div>
              <Typography variant="caption" color="textSecondary">
                INFLOW
              </Typography>
              <Typography variant="subtitle" weight="bold" color="success">
                +{formatCurrency(totals.inflow, regionCurrency)}
              </Typography>
            </div>
            <div className="border-x" style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}>
              <Typography variant="caption" color="textSecondary">
                OUTFLOW
              </Typography>
              <Typography variant="subtitle" weight="bold" color="danger">
                −{formatCurrency(totals.outflow, regionCurrency)}
              </Typography>
            </div>
            <div>
              <Typography variant="caption" color="textSecondary">
                NET CASHFLOW
              </Typography>
              <Typography
                variant="subtitle"
                weight="bold"
                color={totals.net >= 0 ? 'success' : 'danger'}
              >
                {totals.net >= 0 ? '+' : '−'}
                {formatCurrency(Math.abs(totals.net), regionCurrency)}
              </Typography>
            </div>
          </div>
        </Card>
      )}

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
        <div className="space-y-5">
          {groupedTransactions.map((group) => (
            <div key={group.dateLabel} className="space-y-2.5">
              <Typography variant="caption" weight="bold" color="textSecondary">
                {group.dateLabel.toUpperCase()} ({group.items.length})
              </Typography>
              <div className="space-y-2.5">
                {group.items.map((tx) => {
                  const amount = tx.myShare ?? tx.amount ?? 0;
                  const currency = tx.localCurrency || tx.currency || regionCurrency;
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
              </div>
            </div>
          ))}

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
