'use client';

import React, { type CSSProperties } from 'react';
import { GlassCard } from './GlassCard';
import { AmountDisplay, Typography } from './Typography';

export type StatCardVariant = 'default' | 'success' | 'warning' | 'danger';

export interface StatCardProps {
  title: string;
  amount: number | string;
  currency?: string;
  subtitle?: string;
  trend?: { value: number; isPositive: boolean };
  icon?: React.ReactNode;
  variant?: StatCardVariant;
  onClick?: () => void;
  className?: string;
}

const VARIANT_CONFIG: Record<
  StatCardVariant,
  { iconBg: string; iconColor: string; iconBorder: string; textColor: string; badgeBg: string; badgeColor: string }
> = {
  default: {
    iconBg: 'var(--token-semantic-colors-feedback-info-background)',
    iconColor: 'var(--token-semantic-colors-feedback-info-text)',
    iconBorder: 'var(--token-semantic-colors-feedback-info-border)',
    textColor: 'var(--token-semantic-colors-text-primary)',
    badgeBg: 'var(--token-semantic-colors-feedback-info-background)',
    badgeColor: 'var(--token-semantic-colors-feedback-info-text)',
  },
  success: {
    iconBg: 'var(--token-semantic-colors-feedback-success-background)',
    iconColor: 'var(--token-semantic-colors-feedback-success-text)',
    iconBorder: 'var(--token-semantic-colors-feedback-success-border)',
    textColor: 'var(--token-semantic-colors-balance-owed-to-me-text)',
    badgeBg: 'var(--token-semantic-colors-feedback-success-background)',
    badgeColor: 'var(--token-semantic-colors-feedback-success-text)',
  },
  warning: {
    iconBg: 'var(--token-semantic-colors-feedback-warning-background)',
    iconColor: 'var(--token-semantic-colors-feedback-warning-text)',
    iconBorder: 'var(--token-semantic-colors-feedback-warning-border)',
    textColor: 'var(--token-semantic-colors-balance-pending-text)',
    badgeBg: 'var(--token-semantic-colors-feedback-warning-background)',
    badgeColor: 'var(--token-semantic-colors-feedback-warning-text)',
  },
  danger: {
    iconBg: 'var(--token-semantic-colors-feedback-error-background)',
    iconColor: 'var(--token-semantic-colors-feedback-error-text)',
    iconBorder: 'var(--token-semantic-colors-feedback-error-border)',
    textColor: 'var(--token-semantic-colors-balance-i-owe-text)',
    badgeBg: 'var(--token-semantic-colors-feedback-error-background)',
    badgeColor: 'var(--token-semantic-colors-feedback-error-text)',
  },
};

export function StatCard({
  title,
  amount,
  currency = 'INR',
  subtitle,
  trend,
  icon,
  variant = 'default',
  onClick,
  className = '',
}: StatCardProps) {
  const meta = VARIANT_CONFIG[variant] || VARIANT_CONFIG.default;

  const iconWrapStyle: CSSProperties = {
    width: 'var(--token-semantic-sizes-avatar-md)',
    height: 'var(--token-semantic-sizes-avatar-md)',
    borderRadius: 'var(--token-semantic-radii-card)',
    backgroundColor: meta.iconBg,
    color: meta.iconColor,
    borderWidth: 'var(--token-semantic-borders-default)',
    borderStyle: 'solid',
    borderColor: meta.iconBorder,
  };

  return (
    <GlassCard
      variant="prominent"
      padding="lg"
      interactive={Boolean(onClick)}
      onClick={onClick}
      className={`relative group ${className}`}
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <Typography variant="overline" color="textSecondary" truncate>
          {title}
        </Typography>
        {icon ? (
          <div className="flex items-center justify-center shrink-0" style={iconWrapStyle}>
            {icon}
          </div>
        ) : null}
      </div>

      <div className="flex items-baseline gap-2 mb-1">
        {typeof amount === 'number' ? (
          <AmountDisplay
            amount={amount}
            currency={currency}
            size="xl"
            color={meta.textColor}
          />
        ) : (
          <Typography variant="h1" weight="extrabold" style={{ color: meta.textColor }}>
            {amount}
          </Typography>
        )}
      </div>

      {subtitle || trend ? (
        <div
          className="flex items-center justify-between text-xs mt-2 pt-2 border-t"
          style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
        >
          {subtitle ? (
            <Typography variant="caption" color="textSecondary" truncate>
              {subtitle}
            </Typography>
          ) : (
            <span />
          )}
          {trend ? (
            <span
              className="rounded-full px-2 py-0.5 font-semibold"
              style={{
                backgroundColor: meta.badgeBg,
                color: meta.badgeColor,
                fontSize: 'var(--token-semantic-typography-2xs-size)',
              }}
            >
              {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
            </span>
          ) : null}
        </div>
      ) : null}
    </GlassCard>
  );
}

export default StatCard;
