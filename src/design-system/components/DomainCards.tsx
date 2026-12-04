'use client';

import React from 'react';
import { getCategoryMeta, formatDateShort } from '@/lib/formatters';
import { Card } from './Card';
import { Badge, type BadgeVariant } from './Badge';
import { AppIcon } from './AppIcon';
import { Avatar } from './Primitives';
import { AmountDisplay, Typography } from './Typography';

export type MetricVariant = 'default' | 'success' | 'warning' | 'danger';

export interface MetricTileProps {
  title: string;
  value: number | string;
  suffix?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  variant?: MetricVariant;
  onPress?: () => void;
  className?: string;
}

export function MetricTile({
  title,
  value,
  suffix,
  subtitle,
  icon,
  variant = 'default',
  onPress,
  className = '',
}: MetricTileProps) {
  const borderColor =
    variant === 'success'
      ? 'var(--token-semantic-colors-feedback-success-border)'
      : variant === 'warning'
        ? 'var(--token-semantic-colors-feedback-warning-border)'
        : variant === 'danger'
          ? 'var(--token-semantic-colors-feedback-danger-border)'
          : 'var(--token-semantic-colors-border-default)';

  const valueColor =
    variant === 'success'
      ? 'var(--token-semantic-colors-feedback-success-text)'
      : variant === 'warning'
        ? 'var(--token-semantic-colors-feedback-warning-text)'
        : variant === 'danger'
          ? 'var(--token-semantic-colors-feedback-error-text)'
          : 'var(--token-semantic-colors-text-primary)';

  return (
    <Card
      variant="outlined"
      padding="md"
      interactive={Boolean(onPress)}
      onPress={onPress}
      className={className}
      style={{ borderColor }}
    >
      <div className="flex items-center gap-2 mb-2">
        {icon ? (
          <span
            className="inline-flex items-center justify-center rounded-lg border"
            style={{
              width: 'var(--token-semantic-sizes-control-xs)',
              height: 'var(--token-semantic-sizes-control-xs)',
              backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
              borderColor: 'var(--token-semantic-colors-border-subtle)',
            }}
          >
            {icon}
          </span>
        ) : null}
        <Typography variant="overline" color="textSecondary" truncate>
          {title}
        </Typography>
      </div>

      <div className="flex items-baseline gap-1.5">
        <span
          className="text-2xl font-extrabold"
          style={{
            color: valueColor,
            fontFamily: 'var(--token-domain-typography-currency-family)',
            fontVariantNumeric: 'var(--token-domain-typography-currency-variant)',
          }}
        >
          {value}
        </span>
        {suffix ? (
          <Typography variant="caption" color="textSecondary">
            {suffix}
          </Typography>
        ) : null}
      </div>

      {subtitle ? (
        <Typography variant="caption" color="textTertiary" className="mt-1" truncate>
          {subtitle}
        </Typography>
      ) : null}
    </Card>
  );
}

export interface TransactionCardProps {
  transaction: {
    _id: string;
    type: string;
    amount: number;
    currency: string;
    title: string;
    category: string;
    date: string;
    paymentMethod?: string;
    tripName?: string;
    personName?: string;
  };
  onPress?: () => void;
  className?: string;
}

export function TransactionCard({
  transaction,
  onPress,
  className = '',
}: TransactionCardProps) {
  const isIncome =
    transaction.type === 'income' ||
    transaction.type === 'settlement_received' ||
    transaction.type === 'repayment';
  const catMeta = getCategoryMeta(transaction.category);

  return (
    <Card
      variant="outlined"
      padding="md"
      interactive={Boolean(onPress)}
      onPress={onPress}
      className={className}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="inline-flex items-center justify-center rounded-xl shrink-0 border text-base"
            style={{
              width: 'var(--token-semantic-sizes-avatar-md)',
              height: 'var(--token-semantic-sizes-avatar-md)',
              backgroundColor: catMeta.bg,
              color: catMeta.color,
              borderColor: 'var(--token-semantic-colors-border-subtle)',
            }}
          >
            {catMeta.emoji}
          </div>
          <div className="min-w-0">
            <Typography variant="bodySm" weight="semibold" color="textPrimary" truncate>
              {transaction.title}
            </Typography>
            <Typography variant="caption" color="textSecondary" truncate>
              {catMeta.label}
              {transaction.personName ? ` • ${transaction.personName}` : ''}
              {transaction.tripName ? ` • ${transaction.tripName}` : ''}
              {transaction.date ? ` • ${formatDateShort(transaction.date)}` : ''}
            </Typography>
          </div>
        </div>

        <div className="text-right shrink-0">
          <AmountDisplay
            amount={transaction.amount}
            currency={transaction.currency || 'INR'}
            size="sm"
            showSign
            variant={isIncome ? 'positive' : 'negative'}
          />
          {transaction.paymentMethod ? (
            <Typography variant="overline" color="textTertiary" className="block mt-0.5">
              {transaction.paymentMethod}
            </Typography>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

type SettlementStatus = 'pending' | 'initiated' | 'confirmed' | 'disputed';

const SETTLEMENT_STATUS_MAP: Record<
  SettlementStatus,
  { label: string; variant: BadgeVariant }
> = {
  pending: { label: 'Pending', variant: 'warning' },
  initiated: { label: 'Initiated', variant: 'info' },
  confirmed: { label: 'Confirmed', variant: 'success' },
  disputed: { label: 'Disputed', variant: 'danger' },
};

export interface SettlementCardProps {
  transaction: {
    from: string;
    fromName: string;
    to: string;
    toName: string;
    amountBase: number;
    baseCurrency: string;
    status: SettlementStatus;
    upiDeepLink?: string;
  };
  onPress?: () => void;
  className?: string;
}

export function SettlementCard({
  transaction,
  onPress,
  className = '',
}: SettlementCardProps) {
  const statusInfo = SETTLEMENT_STATUS_MAP[transaction.status] || {
    label: transaction.status,
    variant: 'neutral' as BadgeVariant,
  };

  return (
    <Card
      variant="outlined"
      padding="md"
      interactive={Boolean(onPress)}
      onPress={onPress}
      className={className}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Avatar fallback={transaction.fromName} size="sm" />
          <div className="min-w-0">
            <Typography variant="bodySm" weight="semibold" color="textPrimary" truncate>
              {transaction.fromName}
            </Typography>
            <Typography variant="caption" color="textTertiary">
              owes
            </Typography>
          </div>
        </div>

        <div className="flex flex-col items-center shrink-0 px-2">
          <div className="flex items-center gap-1">
            <AppIcon name="arrow-right" size={14} color="var(--token-semantic-colors-text-tertiary)" />
            <AmountDisplay
              amount={transaction.amountBase}
              currency={transaction.baseCurrency}
              size="sm"
            />
          </div>
          <Badge variant={statusInfo.variant} size="sm" className="mt-1">
            {statusInfo.label}
          </Badge>
        </div>

        <div className="flex items-center justify-end gap-2 min-w-0 flex-1">
          <div className="min-w-0 text-right">
            <Typography variant="bodySm" weight="semibold" color="textPrimary" truncate>
              {transaction.toName}
            </Typography>
            {transaction.upiDeepLink ? (
              <Typography variant="overline" color="accent">
                UPI Ready
              </Typography>
            ) : null}
          </div>
          <Avatar fallback={transaction.toName} size="sm" />
        </div>
      </div>
    </Card>
  );
}
