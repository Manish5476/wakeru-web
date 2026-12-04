'use client';

import React from 'react';
import { getCategoryMeta, formatCurrency } from '@/lib/formatters';
import { GlassCard } from './GlassCard';
import { Badge } from './Badge';
import { Typography } from './Typography';

export interface ExpenseCardData {
  id?: string;
  _id?: string;
  title?: string;
  description?: string;
  amount?: number;
  amountLocal?: number;
  currency?: string;
  localCurrency?: string;
  category?: string;
  date?: string;
  paidByName?: string;
  paidBy?: string;
  isSettled?: boolean;
  tripName?: string;
  tripId?: string | { _id: string; title: string };
  splits?: unknown[];
}

export interface ExpenseCardProps {
  expense: ExpenseCardData;
  onClick?: () => void;
  className?: string;
}

export function ExpenseCard({ expense, onClick, className = '' }: ExpenseCardProps) {
  const title = expense.title || expense.description || 'Untitled Expense';
  const amount = expense.amountLocal ?? expense.amount ?? 0;
  const currency = expense.localCurrency || expense.currency || 'INR';
  const meta = getCategoryMeta(expense.category);

  const payerName =
    expense.paidByName ||
    (typeof expense.paidBy === 'string' ? expense.paidBy : 'Unknown');
  const dateFormatted = expense.date
    ? new Date(expense.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : '';

  const tripLabel =
    typeof expense.tripId === 'object' && expense.tripId?.title
      ? expense.tripId.title
      : expense.tripName;

  return (
    <GlassCard
      variant="medium"
      padding="md"
      interactive={Boolean(onClick)}
      onClick={onClick}
      className={`flex items-center justify-between gap-4 group ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="flex items-center justify-center text-lg shrink-0 border"
          style={{
            width: 'var(--token-semantic-sizes-avatar-md)',
            height: 'var(--token-semantic-sizes-avatar-md)',
            borderRadius: 'var(--token-semantic-radii-card)',
            backgroundColor: meta.bg,
            color: meta.color,
            borderColor: 'var(--token-semantic-colors-border-subtle)',
          }}
        >
          {meta.emoji}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h4
              className="text-sm sm:text-base font-semibold truncate"
              style={{ color: 'var(--token-semantic-colors-text-primary)' }}
            >
              {title}
            </h4>
            {expense.isSettled ? (
              <Badge variant="success" size="sm">
                Settled
              </Badge>
            ) : null}
          </div>
          <p
            className="text-xs mt-0.5 truncate"
            style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
          >
            <span>
              Paid by <strong>{payerName}</strong>
            </span>
            {tripLabel ? <span> • {tripLabel}</span> : null}
            {dateFormatted ? <span> • {dateFormatted}</span> : null}
          </p>
        </div>
      </div>

      <div className="text-right shrink-0">
        <span
          className="text-base sm:text-lg font-bold tracking-tight block"
          style={{
            color: 'var(--token-semantic-colors-text-primary)',
            fontFamily: 'var(--token-domain-typography-currency-family)',
            fontVariantNumeric: 'var(--token-domain-typography-currency-variant)',
          }}
        >
          {formatCurrency(amount, currency)}
        </span>
        <Typography variant="overline" color="textTertiary">
          {meta.label}
        </Typography>
      </div>
    </GlassCard>
  );
}

export default ExpenseCard;
