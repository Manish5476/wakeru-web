'use client';

import React, { useState } from 'react';
import { formatCurrency } from '@/lib/formatters';
import { GlassCard } from './GlassCard';
import { AppIcon } from './AppIcon';
import { Badge } from './Badge';
import { Modal } from './Modal';
import { Button } from './Button';
import { AmountDisplay, Typography } from './Typography';

interface ExecutiveBalanceCardProps {
  netBalance: number;
  totalOwed: number;
  totalLent: number;
  currency?: string;
  onPressExplain?: () => void;
  className?: string;
}

export function ExecutiveBalanceCard({
  netBalance,
  totalOwed,
  totalLent,
  currency = 'INR',
  onPressExplain,
  className = '',
}: ExecutiveBalanceCardProps) {
  const [showCalculationModal, setShowCalculationModal] = useState(false);
  const isPositive = netBalance > 0.01;
  const isNegative = netBalance < -0.01;
  const isZero = !isPositive && !isNegative;

  const netColor = isZero
    ? 'var(--token-semantic-colors-text-primary)'
    : isPositive
      ? 'var(--token-semantic-colors-balance-owed-to-me-text)'
      : 'var(--token-semantic-colors-balance-i-owe-text)';

  return (
    <>
      <GlassCard variant="prominent" padding="lg" className={`relative overflow-hidden ${className}`}>
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b"
          style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
        >
          <div>
            <Typography variant="overline" color="textSecondary" className="mb-1">
              OVERALL NET BALANCE
            </Typography>
            <AmountDisplay
              amount={netBalance}
              currency={currency}
              size="display"
              showSign={!isZero}
              color={netColor}
            />
            <Typography variant="caption" color="textSecondary" className="mt-1 font-medium">
              {isZero
                ? 'All group balances settled up'
                : isPositive
                  ? 'You are owed in total across all trips'
                  : 'You owe in total across all trips'}
            </Typography>
          </div>

          <Badge
            variant={isZero ? 'neutral' : isPositive ? 'success' : 'danger'}
            size="md"
            className="self-start sm:self-center"
          >
            <AppIcon
              name={isZero ? 'check-circle' : isPositive ? 'arrow-up-right' : 'arrow-down-left'}
              size={14}
            />
            <span>{isZero ? 'Settled Up' : isPositive ? 'In Credit' : 'In Debt'}</span>
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-5">
          <div
            className="p-3.5 border flex items-center gap-3"
            style={{
              borderRadius: 'var(--token-semantic-radii-card)',
              backgroundColor: 'var(--token-semantic-colors-balance-i-owe-background)',
              borderColor: 'var(--token-semantic-colors-balance-i-owe-border)',
            }}
          >
            <span
              className="rounded-full shrink-0"
              style={{
                width: 'var(--token-primitive-spacing-2-5)',
                height: 'var(--token-primitive-spacing-2-5)',
                backgroundColor: 'var(--token-semantic-colors-balance-i-owe)',
              }}
            />
            <div className="min-w-0">
              <Typography variant="overline" color="textSecondary" truncate>
                YOU OWE
              </Typography>
              <AmountDisplay
                amount={totalOwed}
                currency={currency}
                size="md"
                variant="negative"
                className="block truncate"
              />
            </div>
          </div>

          <div
            className="p-3.5 border flex items-center gap-3"
            style={{
              borderRadius: 'var(--token-semantic-radii-card)',
              backgroundColor: 'var(--token-semantic-colors-balance-owed-to-me-background)',
              borderColor: 'var(--token-semantic-colors-balance-owed-to-me-border)',
            }}
          >
            <span
              className="rounded-full shrink-0"
              style={{
                width: 'var(--token-primitive-spacing-2-5)',
                height: 'var(--token-primitive-spacing-2-5)',
                backgroundColor: 'var(--token-semantic-colors-balance-owed-to-me)',
              }}
            />
            <div className="min-w-0">
              <Typography variant="overline" color="textSecondary" truncate>
                OWED TO YOU
              </Typography>
              <AmountDisplay
                amount={totalLent}
                currency={currency}
                size="md"
                variant="positive"
                className="block truncate"
              />
            </div>
          </div>
        </div>

        <div
          className="mt-4 pt-3 border-t flex items-center justify-between text-xs"
          style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
        >
          <button
            type="button"
            onClick={onPressExplain || (() => setShowCalculationModal(true))}
            className="inline-flex items-center gap-1.5 font-semibold cursor-pointer"
            style={{ color: 'var(--token-semantic-colors-text-link)' }}
          >
            <AppIcon name="help-circle" size={14} />
            <span>How was this calculated?</span>
          </button>
          <span
            className="text-xs font-mono"
            style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
          >
            Min-Cash-Flow Alg
          </span>
        </div>
      </GlassCard>

      <Modal
        isOpen={showCalculationModal}
        onClose={() => setShowCalculationModal(false)}
        title="Balance Calculation Engine"
        maxWidth="lg"
        footer={
          <Button variant="primary" size="sm" onClick={() => setShowCalculationModal(false)}>
            Got It
          </Button>
        }
      >
        <div className="space-y-3 text-xs leading-relaxed" style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
          <p>
            TripSplit calculates your financial status using an authoritative double-entry balance ledger combined with a greedy min-cash-flow optimization engine:
          </p>
          <div
            className="p-3 rounded-xl border font-mono text-xs space-y-1"
            style={{
              backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
              borderColor: 'var(--token-semantic-colors-border-default)',
            }}
          >
            <div>Net Balance = Total Lent − Total Owed</div>
            <div style={{ color: 'var(--token-semantic-colors-balance-owed-to-me-text)' }}>
              Total Lent: {formatCurrency(totalLent, currency)}
            </div>
            <div style={{ color: 'var(--token-semantic-colors-balance-i-owe-text)' }}>
              Total Owed: {formatCurrency(totalOwed, currency)}
            </div>
            <div
              className="font-bold border-t pt-1"
              style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
            >
              Result: {netBalance >= 0 ? '+' : '−'}
              {formatCurrency(Math.abs(netBalance), currency)}
            </div>
          </div>
          <p>
            When multiple members incur overlapping debts, circular dependencies are simplified into the minimum number of direct peer transfers.
          </p>
        </div>
      </Modal>
    </>
  );
}

export default ExecutiveBalanceCard;
