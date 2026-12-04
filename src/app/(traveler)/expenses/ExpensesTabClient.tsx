'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { useDashboard } from '@/hooks/useDashboard';
import { useInfiniteMyExpenses } from '@/hooks/useExpenses';
import { formatCurrency } from '@/lib/formatters';
import type { IExpense } from '@/types/expense.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { ExpenseCard } from '@/design-system/components/ExpenseCard';
import {
  EmptyState,
  RetryErrorState,
  Skeleton,
} from '@/design-system/components/Feedback';
import { Input } from '@/design-system/components/Input';
import { ScrollableTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type ExpenseFilterType = 'all' | 'you_owe' | 'you_paid' | 'unsettled' | 'settled';
type DatePreset =
  | 'all'
  | 'today'
  | 'this_week'
  | 'this_month'
  | 'last_month'
  | 'this_year';

const FILTER_TABS: Array<{ key: ExpenseFilterType; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'you_owe', label: 'You Owe' },
  { key: 'you_paid', label: 'You Paid' },
  { key: 'unsettled', label: 'Unsettled' },
  { key: 'settled', label: 'Settled' },
];

const DATE_PRESETS: Array<{ key: DatePreset; label: string }> = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: 'this_week', label: 'This Week' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'this_year', label: 'This Year' },
];

function toIsoDate(d: Date): string {
  return d.toISOString().split('T')[0];
}

function getDateRange(preset: DatePreset): { startDate?: string; endDate?: string } {
  const now = new Date();
  switch (preset) {
    case 'today':
      return { startDate: toIsoDate(now), endDate: toIsoDate(now) };
    case 'this_week': {
      const start = new Date(now);
      const day = start.getDay();
      start.setDate(start.getDate() - (day === 0 ? 6 : day - 1));
      return { startDate: toIsoDate(start), endDate: toIsoDate(now) };
    }
    case 'this_month':
      return {
        startDate: toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1)),
        endDate: toIsoDate(now),
      };
    case 'last_month':
      return {
        startDate: toIsoDate(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
        endDate: toIsoDate(new Date(now.getFullYear(), now.getMonth(), 0)),
      };
    case 'this_year':
      return {
        startDate: toIsoDate(new Date(now.getFullYear(), 0, 1)),
        endDate: toIsoDate(now),
      };
    default:
      return {};
  }
}

type PopulatedRef = {
  _id?: string;
  id?: string;
  displayName?: string;
  name?: string;
  title?: string;
};

function getPayerId(expense: IExpense): string {
  const raw: unknown = expense.paidBy;
  if (!raw) return '';
  if (typeof raw === 'string') return raw;
  if (typeof raw === 'object') {
    const obj = raw as PopulatedRef;
    return obj._id || obj.id || '';
  }
  return '';
}

function getPayerName(expense: IExpense): string | undefined {
  if (expense.paidByName) return expense.paidByName;
  const raw: unknown = expense.paidBy;
  if (typeof raw === 'object' && raw !== null) {
    const obj = raw as PopulatedRef;
    return obj.displayName || obj.name;
  }
  if (typeof raw === 'string') return raw;
  return undefined;
}

function getTripRef(expense: IExpense): { _id: string; title: string } | undefined {
  const raw: unknown = expense.tripId;
  if (typeof raw === 'object' && raw !== null) {
    const obj = raw as PopulatedRef;
    const id = obj._id || obj.id || '';
    if (id) {
      return { _id: id, title: obj.title || obj.name || 'Trip' };
    }
  }
  return undefined;
}

export function ExpensesTabClient() {
  const router = useRouter();
  const { user } = useAuth();
  const currentUserId = user?._id || user?.id || '';

  const [filterType, setFilterType] = useState<ExpenseFilterType>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: dashData } = useDashboard();
  const dateRange = useMemo(() => getDateRange(datePreset), [datePreset]);

  const {
    data,
    isLoading,
    isError,
    error,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteMyExpenses({
    search: searchQuery.trim() || undefined,
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });

  const allExpenses = useMemo(() => {
    const pages = data?.pages ?? [];
    return pages.flatMap((page) => {
      if (Array.isArray(page?.expenses)) return page.expenses;
      if (Array.isArray(page?.items)) return page.items;
      return [];
    });
  }, [data]);

  const filteredExpenses = useMemo(() => {
    return allExpenses.filter((exp) => {
      const payerId = getPayerId(exp);
      const isYouPaid = Boolean(currentUserId && payerId === currentUserId);
      const isSettled = Boolean(exp.isSettled);

      if (filterType === 'you_paid') return isYouPaid;
      if (filterType === 'you_owe') return !isYouPaid && !isSettled;
      if (filterType === 'settled') return isSettled;
      if (filterType === 'unsettled') return !isSettled;
      return true;
    });
  }, [allExpenses, currentUserId, filterType]);

  const balances = dashData?.balances;
  const totalSpent = allExpenses.reduce(
    (sum, item) => sum + (item.amountBase ?? item.amountLocal ?? item.amount ?? 0),
    0,
  );
  const unsettledCount = allExpenses.filter((e) => !e.isSettled).length;
  const baseCurrency = balances?.baseCurrency || 'INR';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Typography variant="h1" weight="bold" color="textPrimary">
            Splits
          </Typography>
          <Typography variant="bodySm" color="textSecondary">
            {unsettledCount > 0
              ? `${unsettledCount} unsettled expense${unsettledCount === 1 ? '' : 's'}`
              : 'All trip expenses settled'}
          </Typography>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/receipts/upload')}
            leftIcon={<AppIcon name="camera" size={16} />}
          >
            Scan Receipt
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/balances')}
            leftIcon={<AppIcon name="pie-chart" size={16} />}
          >
            Balances
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => router.push('/expenses/create')}
            leftIcon={<AppIcon name="plus" size={16} />}
          >
            Add Expense
          </Button>
        </div>
      </div>

      {/* Bento Summary Strip */}
      <Card variant="outlined" padding="md">
        <div className="grid grid-cols-3 gap-3 text-center">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className="cursor-pointer space-y-0.5"
          >
            <Typography variant="caption" color="textTertiary">
              TOTAL SPENT
            </Typography>
            <Typography variant="subtitle" weight="bold" color="textPrimary">
              {formatCurrency(totalSpent, baseCurrency)}
            </Typography>
          </button>

          <button
            type="button"
            onClick={() => setFilterType('you_paid')}
            className="border-x px-2 cursor-pointer space-y-0.5"
            style={{ borderColor: 'var(--token-semantic-colors-border-default)' }}
          >
            <Typography variant="caption" color="textTertiary">
              YOU LENT
            </Typography>
            <Typography variant="subtitle" weight="bold" color="success">
              {formatCurrency(balances?.totalLent ?? 0, baseCurrency)}
            </Typography>
          </button>

          <button
            type="button"
            onClick={() => setFilterType('you_owe')}
            className="cursor-pointer space-y-0.5"
          >
            <Typography variant="caption" color="textTertiary">
              YOU OWE
            </Typography>
            <Typography variant="subtitle" weight="bold" color="danger">
              {formatCurrency(balances?.totalOwed ?? 0, baseCurrency)}
            </Typography>
          </button>
        </div>
      </Card>

      {/* Search + Date & Status Filters */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5">
            <Input
              placeholder="Search expenses by description, trip, or category..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              leftIcon={<AppIcon name="search" size={16} />}
            />
          </div>
          <div className="md:col-span-7">
            <ScrollableTabs
              tabs={FILTER_TABS}
              activeKey={filterType}
              onChange={setFilterType}
              variant="pill"
              size="sm"
              ariaLabel="Filter expenses"
            />
          </div>
        </div>

        <ScrollableTabs
          tabs={DATE_PRESETS}
          activeKey={datePreset}
          onChange={setDatePreset}
          variant="underline"
          size="sm"
          ariaLabel="Filter by date preset"
        />
      </div>

      {/* Expense List */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton height={86} />
          <Skeleton height={86} />
          <Skeleton height={86} />
        </div>
      ) : isError ? (
        <RetryErrorState
          title="Unable to load expenses"
          message={
            error instanceof Error
              ? error.message
              : 'Check your connection and try again.'
          }
          onRetry={() => void refetch()}
        />
      ) : filteredExpenses.length === 0 ? (
        <EmptyState
          icon="receipt"
          title="No expenses match these filters"
          description="Try clearing a filter or create a new shared trip expense."
          actionLabel="Add Expense"
          onAction={() => router.push('/expenses/create')}
          secondaryActionLabel={filterType !== 'all' ? 'Reset Filters' : undefined}
          onSecondaryAction={
            filterType !== 'all'
              ? () => {
                  setFilterType('all');
                  setDatePreset('all');
                  setSearchQuery('');
                }
              : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredExpenses.map((exp) => {
            const id = exp._id || exp.id || '';
            const tripRef = getTripRef(exp);
            const payerName = getPayerName(exp);

            return (
              <ExpenseCard
                key={id || `${exp.title}-${exp.date}`}
                expense={{
                  id,
                  _id: id,
                  title: exp.title,
                  description: exp.description,
                  amount: exp.amount,
                  amountLocal: exp.amountLocal,
                  currency: exp.currency,
                  localCurrency: exp.localCurrency,
                  category: exp.category,
                  date: exp.date,
                  paidByName: payerName,
                  isSettled: exp.isSettled,
                  tripId: tripRef,
                  splits: exp.splits,
                }}
                onClick={() => id && router.push(`/expenses/${id}`)}
              />
            );
          })}

          {hasNextPage ? (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="md"
                loading={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
              >
                Load More Expenses
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
