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
  compact?: boolean;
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
  compact = false,
  onClick,
  className = '',
}: StatCardProps) {
  const meta = VARIANT_CONFIG[variant] || VARIANT_CONFIG.default;

  const iconWrapStyle: CSSProperties = {
    width: compact ? 'var(--token-semantic-sizes-avatar-sm)' : 'var(--token-semantic-sizes-avatar-md)',
    height: compact ? 'var(--token-semantic-sizes-avatar-sm)' : 'var(--token-semantic-sizes-avatar-md)',
    borderRadius: 'var(--token-semantic-radii-control)',
    backgroundColor: meta.iconBg,
    color: meta.iconColor,
    borderWidth: 'var(--token-semantic-borders-default)',
    borderStyle: 'solid',
    borderColor: meta.iconBorder,
  };

  return (
    <GlassCard
      variant="prominent"
      padding={compact ? 'sm' : 'lg'}
      interactive={Boolean(onClick)}
      onClick={onClick}
      pattern="card"
      patternDensity="subtle"
      className={`relative group ${className}`}
    >
      <div
        className="flex items-center justify-between"
        style={{
          gap: 'var(--token-primitive-spacing-2)',
          marginBottom: compact ? 'var(--token-primitive-spacing-1-5)' : 'var(--token-primitive-spacing-3)',
        }}
      >
        <Typography variant="overline" color="textSecondary" truncate>
          {title}
        </Typography>
        {icon ? (
          <div className="flex items-center justify-center shrink-0" style={iconWrapStyle}>
            {icon}
          </div>
        ) : null}
      </div>

      <div className="flex items-baseline" style={{ gap: 'var(--token-primitive-spacing-2)' }}>
        {typeof amount === 'number' ? (
          <AmountDisplay
            amount={amount}
            currency={currency}
            size={compact ? 'md' : 'xl'}
            color={meta.textColor}
          />
        ) : (
          <span
            className="font-bold truncate"
            style={{
              color: meta.textColor,
              fontSize: compact
                ? 'var(--token-semantic-typography-currency-size)'
                : 'var(--token-semantic-typography-heading-sm-size)',
              lineHeight: 'var(--token-primitive-line-height-tight)',
              fontVariantNumeric: 'var(--token-semantic-typography-currency-variant)',
            }}
          >
            {amount}
          </span>
        )}
      </div>

      {subtitle || trend ? (
        <div
          className="flex items-center justify-between text-xs border-t"
          style={{
            borderColor: 'var(--token-semantic-colors-border-subtle)',
            marginTop: compact ? 'var(--token-primitive-spacing-1-5)' : 'var(--token-primitive-spacing-2)',
            paddingTop: compact ? 'var(--token-primitive-spacing-1-5)' : 'var(--token-primitive-spacing-2)',
          }}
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
              className="rounded-full font-semibold shrink-0"
              style={{
                backgroundColor: meta.badgeBg,
                color: meta.badgeColor,
                fontSize: 'var(--token-semantic-typography-2xs-size)',
                paddingInline: 'var(--token-primitive-spacing-2)',
                paddingBlock: 'var(--token-primitive-spacing-0-5)',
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

export type KpiTone = StatCardVariant | 'neutral' | 'accent';

export interface KpiStripItem {
  key?: string;
  label: string;
  value: string | number;
  detail?: string;
  hint?: string;
  statusLabel?: string;
  statusTone?: 'success' | 'warning' | 'neutral';
  icon?: React.ReactNode;
  variant?: StatCardVariant;
  tone?: KpiTone;
  onClick?: () => void;
}

const KPI_TONE_COLOR: Record<KpiTone, string> = {
  default: 'var(--token-semantic-colors-text-primary)',
  neutral: 'var(--token-semantic-colors-text-primary)',
  accent: 'var(--token-semantic-colors-accent)',
  success: 'var(--token-semantic-colors-feedback-success-text)',
  warning: 'var(--token-semantic-colors-feedback-warning-text)',
  danger: 'var(--token-semantic-colors-feedback-danger-text)',
};

export function KpiStrip({
  items,
  columnsClass = 'grid-cols-2 lg:grid-cols-4',
  ariaLabel = 'Summary metrics',
  className = '',
}: {
  items: KpiStripItem[];
  columnsClass?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <section
      aria-label={ariaLabel}
      className={`grid ${columnsClass} ${className}`}
      style={{ gap: 'var(--token-semantic-spacing-list-gap)' }}
    >
      {items.map((item) => {
        const tone = item.tone ?? item.variant ?? 'default';
        const subtext = item.detail ?? item.hint;
        return (
          <div
            key={item.key || item.label}
            className="min-w-0 border transition-colors"
            style={{
              borderRadius: 'var(--token-semantic-radii-card)',
              backgroundColor: 'var(--token-semantic-colors-surface-raised)',
              borderColor: 'var(--token-semantic-colors-border-subtle)',
              padding: 'var(--token-semantic-spacing-card-padding)',
            }}
            onClick={item.onClick}
            role={item.onClick ? 'button' : undefined}
            tabIndex={item.onClick ? 0 : undefined}
            onKeyDown={
              item.onClick
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      item.onClick?.();
                    }
                  }
                : undefined
            }
          >
            <div className="flex items-center justify-between" style={{ gap: 'var(--token-primitive-spacing-2)' }}>
              <span
                className="truncate font-semibold uppercase"
                style={{
                  fontSize: 'var(--token-semantic-typography-overline-size)',
                  letterSpacing: 'var(--token-primitive-letter-spacing-label)',
                  color: 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                {item.label}
              </span>
              {item.icon ? (
                <span className="shrink-0" style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}>
                  {item.icon}
                </span>
              ) : null}
            </div>
            <p
              className="truncate font-bold"
              style={{
                marginTop: 'var(--token-primitive-spacing-1)',
                color: KPI_TONE_COLOR[tone],
                fontSize: 'var(--token-semantic-typography-currency-size)',
                lineHeight: 'var(--token-primitive-line-height-tight)',
                fontVariantNumeric: 'var(--token-semantic-typography-currency-variant)',
              }}
            >
              {item.value}
            </p>
            {item.statusLabel ? (
              <div
                className="mt-2 flex items-center justify-between border-t"
                style={{
                  gap: 'var(--token-primitive-spacing-2)',
                  borderColor: 'var(--token-semantic-colors-border-subtle)',
                  paddingTop: 'var(--token-primitive-spacing-2)',
                }}
              >
                {subtext ? (
                  <p
                    className="min-w-0 truncate"
                    style={{
                      color: 'var(--token-semantic-colors-text-secondary)',
                      fontSize: 'var(--token-semantic-typography-caption-size)',
                    }}
                  >
                    {subtext}
                  </p>
                ) : <span />}
                {item.statusLabel ? (
                  <span
                    className={`vendor-kpi-status vendor-kpi-status-${item.statusTone ?? 'neutral'}`}
                  >
                    {item.statusLabel}
                  </span>
                ) : null}
              </div>
            ) : subtext ? (
              <p
                className="truncate"
                style={{
                  marginTop: 'var(--token-primitive-spacing-0-5)',
                  color: 'var(--token-semantic-colors-text-tertiary)',
                  fontSize: 'var(--token-semantic-typography-caption-size)',
                }}
              >
                {subtext}
              </p>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}

export default StatCard;
