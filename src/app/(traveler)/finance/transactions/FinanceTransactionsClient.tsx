'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDebounce } from '@/hooks/useDebounce';
import { useInfiniteTransactions } from '@/hooks/useFinance';
import { formatCurrency } from '@/lib/formatters';
import { useRegionStore } from '@/stores/region.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, RetryErrorState, Skeleton } from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { TransactionTimeline } from '@/design-system/components/TransactionTimeline';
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

  const timelineItems = useMemo(
    () =>
      transactions.map((transaction, index) => {
        const isCredit =
          transaction.type === 'income' ||
          transaction.type === 'repayment' ||
          transaction.type === 'lent';
        const typeLabel = (transaction.type || 'expense')
          .replace(/_/g, ' ')
          .replace(/^\w/, (letter) => letter.toUpperCase());
        return {
          id:
            transaction._id ||
            transaction.id ||
            `${transaction.title}-${transaction.date}-${index}`,
          source: transaction,
          title:
            transaction.title ||
            transaction.personName ||
            transaction.category ||
            'Transaction',
          date: transaction.date,
          amount: transaction.myShare ?? transaction.amount ?? 0,
          currency:
            transaction.localCurrency ||
            transaction.currency ||
            regionCurrency,
          category: transaction.category || 'other',
          categoryLabel: typeLabel,
          detail: [
            transaction.personName,
            transaction.tripName,
            transaction.category,
          ]
            .filter(Boolean)
            .join(' · '),
          direction: isCredit ? ('credit' as const) : ('debit' as const),
        };
      }),
    [regionCurrency, transactions],
  );

  const hasCached = Boolean(data);

  return (
    <div className="w-full min-w-0 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

      <Card variant="outlined" padding="md" className="min-w-0 space-y-4">
        <Input
          placeholder="Search title, category, person, or trip..."
          value={search}
          onChangeText={setSearch}
        />

        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="min-w-0 space-y-2">
            <Typography variant="caption" weight="semibold" color="textSecondary">
              Type
            </Typography>
            <ScrollableTabs<TransactionType>
              tabs={TYPE_TABS as Array<{ key: TransactionType; label: string }>}
              activeKey={typeFilter}
              onChange={setTypeFilter}
              size="sm"
              compact
              ariaLabel="Filter by transaction type"
            />
          </div>

          <div className="min-w-0 space-y-2">
            <Typography variant="caption" weight="semibold" color="textSecondary">
              Period
            </Typography>
            <ScrollableTabs<DatePreset>
              tabs={DATE_TABS as Array<{ key: DatePreset; label: string }>}
              activeKey={datePreset}
              onChange={setDatePreset}
              size="sm"
              compact
              ariaLabel="Filter by transaction period"
            />

            {datePreset === 'custom' && (
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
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
          </div>
        </div>
      </Card>

      {transactions.length > 0 && (
        <Card variant="outlined" padding="md">
          <div className="grid grid-cols-1 gap-3 text-center tabular-nums sm:grid-cols-3">
            <div className="min-w-0 py-2 sm:py-0">
              <Typography variant="caption" color="textSecondary">
                INFLOW
              </Typography>
              <Typography variant="subtitle" weight="bold" color="success">
                +{formatCurrency(totals.inflow, regionCurrency)}
              </Typography>
            </div>
            <div
              className="min-w-0 border-y py-3 sm:border-x sm:border-y-0 sm:py-0"
              style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
            >
              <Typography variant="caption" color="textSecondary">
                OUTFLOW
              </Typography>
              <Typography variant="subtitle" weight="bold" color="danger">
                −{formatCurrency(totals.outflow, regionCurrency)}
              </Typography>
            </div>
            <div className="min-w-0 py-2 sm:py-0">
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
        <TransactionTimeline
          items={timelineItems}
          newestFirst
          hasNextPage={Boolean(hasNextPage)}
          isFetchingNextPage={isFetchingNextPage}
          onItemClick={(transaction) =>
            router.push(`/finance/transaction/${transaction._id || transaction.id}`)
          }
          onLoadMore={() => void fetchNextPage()}
        />
      )}
    </div>
  );
}
