'use client';

import React, { useMemo } from 'react';
import { formatCurrency, getCategoryMeta } from '@/lib/formatters';
import { useRegionStore } from '@/stores/region.store';
import type { IExpense } from '@/types/expense.types';
import type { ITripMember } from '@/types/trip.types';
import { Button } from '@/design-system/components/Button';

interface ExpenseDayGroup {
  key: string;
  label: string;
  dayNumber?: number;
  expenses: IExpense[];
}

interface TripExpenseTimelineProps {
  expenses: IExpense[];
  members: ITripMember[];
  tripStartDate: string;
  tripEndDate: string;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onExpenseClick: (expense: IExpense) => void;
  onLoadMore: () => void;
}

function getLocalDateKey(value: string, timeZone: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10) || 'undated';
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const part = (type: string) => parts.find((item) => item.type === type)?.value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function formatGroupLabel(dateKey: string, locale: string): string {
  if (dateKey === 'undated') return 'Date not set';
  const date = new Date(`${dateKey}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return dateKey;
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return dateKey;
  }
}

function formatExpenseTime(value: string, locale: string, timeZone: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'All day';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    }).format(date);
  } catch {
    return '';
  }
}

function getDayNumber(
  dateKey: string,
  startDateKey: string,
  endDateKey: string,
): number | undefined {
  if (dateKey < startDateKey || dateKey > endDateKey) return undefined;
  const date = new Date(`${dateKey}T00:00:00Z`);
  const start = new Date(`${startDateKey}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || Number.isNaN(start.getTime())) return undefined;
  return Math.floor((date.getTime() - start.getTime()) / 86_400_000) + 1;
}

function getPayerName(expense: IExpense, members: ITripMember[]): string {
  if (expense.paidByName) return expense.paidByName;
  const member = members.find(
    (item) => item.userId === expense.paidBy || item.id === expense.paidBy,
  );
  return member?.displayName || member?.name || expense.paidBy || 'Unknown';
}

function getPayerColor(name: string): string {
  let hash = 0;
  for (const character of name) {
    hash = (hash * 31 + character.charCodeAt(0)) % 360;
  }
  return `hsl(${hash} 68% 48%)`;
}

export function TripExpenseTimeline({
  expenses,
  members,
  tripStartDate,
  tripEndDate,
  hasNextPage,
  isFetchingNextPage,
  onExpenseClick,
  onLoadMore,
}: TripExpenseTimelineProps) {
  const locale = useRegionStore((state) => state.locale);
  const timeZone = useRegionStore((state) => state.timezone);

  const groups = useMemo<ExpenseDayGroup[]>(() => {
    const grouped = new Map<string, IExpense[]>();
    for (const expense of expenses) {
      const key = expense.date ? getLocalDateKey(expense.date, timeZone) : 'undated';
      const items = grouped.get(key) ?? [];
      items.push(expense);
      grouped.set(key, items);
    }

    const ordered = [...grouped.entries()]
      .sort(([a], [b]) => {
        if (a === 'undated') return 1;
        if (b === 'undated') return -1;
        return a.localeCompare(b);
      })
      .map(([key, items], index) => {
        const startDateKey = getLocalDateKey(tripStartDate, timeZone);
        const endDateKey = getLocalDateKey(tripEndDate, timeZone);
        const isBeforeTrip = key !== 'undated' && key < startDateKey;
        const isAfterTrip = key !== 'undated' && key > endDateKey;
        const dayNumber = getDayNumber(key, startDateKey, endDateKey);
        const dateLabel = formatGroupLabel(key, locale);
        return {
          key,
          label: isBeforeTrip
            ? `Before trip · ${dateLabel}`
            : isAfterTrip
              ? `After trip · ${dateLabel}`
              : dateLabel,
          dayNumber:
            dayNumber && dayNumber > 0
              ? dayNumber
              : key === 'undated' || isBeforeTrip || isAfterTrip
                ? undefined
                : index + 1,
          expenses: items.sort((a, b) => (a.date || '').localeCompare(b.date || '')),
        };
      });

    return ordered;
  }, [expenses, locale, timeZone, tripEndDate, tripStartDate]);

  return (
    <div className="w-full space-y-6">
      {groups.map((group) => (
        <section
          key={group.key}
          aria-label={`${group.dayNumber ? `Day ${group.dayNumber}, ` : ''}${group.label}`}
        >
          <h3
            className="mb-3 pl-7 font-mono text-[10px] font-semibold uppercase tracking-[0.2em]"
            style={{ color: 'var(--token-semantic-colors-interaction-primary-default)' }}
          >
            {group.dayNumber ? (
              <>
                Day {group.dayNumber} <span aria-hidden="true">·</span>{' '}
              </>
            ) : null}
            {group.label}
          </h3>

          <ol className="relative space-y-2.5 before:absolute before:bottom-3 before:left-[5px] before:top-3 before:border-l before:border-dashed before:opacity-50">
            {group.expenses.map((expense) => {
              const meta = getCategoryMeta(expense.category);
              const payerName = getPayerName(expense, members);
              const payerColor = getPayerColor(payerName);
              const title = expense.title || expense.description || 'Untitled expense';
              const categoryLabel =
                expense.category === 'other'
                  ? 'General'
                  : (expense.category || 'Other').replace(/^\w/, (letter) =>
                      letter.toUpperCase(),
                    );
              const time = expense.date
                ? formatExpenseTime(expense.date, locale, timeZone)
                : '';

              return (
                <li
                  key={expense._id || expense.id}
                  className="relative grid grid-cols-[74px_minmax(0,1fr)] items-center gap-2.5 sm:grid-cols-[94px_minmax(0,1fr)] sm:gap-3.5"
                >
                  <span
                    className="absolute left-0 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-[3px]"
                    style={{
                      borderColor: 'var(--token-semantic-colors-interaction-primary-default)',
                      backgroundColor: 'var(--token-component-colors-card-background)',
                    }}
                    aria-hidden="true"
                  />
                  <time
                    className="truncate pl-6 font-mono text-[10px] sm:text-[11px]"
                    style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
                    dateTime={expense.date}
                  >
                    {time}
                  </time>
                  <button
                    type="button"
                    onClick={() => onExpenseClick(expense)}
                    className="flex min-h-[62px] min-w-0 items-center gap-2.5 rounded-[18px] border px-3 py-2.5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 sm:gap-3"
                    style={{
                      borderColor: 'var(--token-semantic-colors-border-subtle)',
                      backgroundColor: 'var(--token-semantic-colors-surface-background)',
                      boxShadow: 'var(--token-semantic-shadows-card)',
                      outlineColor: 'var(--token-semantic-colors-focus-ring)',
                    }}
                    aria-label={`${title}, ${formatCurrency(
                      expense.amountLocal ?? expense.amount,
                      expense.localCurrency || expense.currency,
                    )}. Paid by ${payerName}.`}
                  >
                    <span
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-lg sm:h-10 sm:w-10"
                      style={{
                        backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                      }}
                      aria-hidden="true"
                    >
                      {meta.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className="block truncate text-[13px] font-bold sm:text-sm"
                        style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                      >
                        {title}
                      </span>
                      <span className="mt-0.5 flex min-w-0 items-center gap-1.5">
                        <span
                          className="grid h-4 w-4 shrink-0 place-items-center rounded-full text-[9px] font-bold text-white"
                          style={{ backgroundColor: payerColor }}
                          aria-hidden="true"
                        >
                          {payerName.charAt(0).toUpperCase() || '?'}
                        </span>
                        <span
                          className="truncate text-[10px] sm:text-[11px]"
                          style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
                        >
                          {payerName} · {categoryLabel}
                        </span>
                      </span>
                    </span>
                    <span
                      className="shrink-0 text-right text-sm font-extrabold tracking-tight sm:text-base"
                      style={{
                        color: 'var(--token-semantic-colors-text-primary)',
                        fontFamily: 'var(--token-domain-typography-currency-family)',
                        fontVariantNumeric: 'var(--token-domain-typography-currency-variant)',
                      }}
                    >
                      {formatCurrency(
                        expense.amountLocal ?? expense.amount,
                        expense.localCurrency || expense.currency,
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      {hasNextPage ? (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            size="sm"
            loading={isFetchingNextPage}
            onClick={onLoadMore}
          >
            Load more expenses
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export default TripExpenseTimeline;
