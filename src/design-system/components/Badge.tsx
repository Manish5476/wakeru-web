'use client';

import React, { type CSSProperties } from 'react';
import { AppIcon } from './AppIcon';

export type BadgeVariant =
  | 'default'
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'sponsored'
  | 'outline'
  | 'verified'
  | 'secondary'
  | 'destructive'
  | 'gold';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

const BADGE_VARIANT_STYLES: Record<BadgeVariant, CSSProperties> = {
  default: {
    backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
    color: 'var(--token-semantic-colors-text-secondary)',
    border: 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-border-default)',
  },
  neutral: {
    backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
    color: 'var(--token-semantic-colors-text-secondary)',
    border: 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-border-default)',
  },
  secondary: {
    backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
    color: 'var(--token-semantic-colors-interaction-primary-default)',
    border: 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-border-subtle)',
  },
  success: {
    backgroundColor: 'var(--token-component-colors-badge-success-background)',
    color: 'var(--token-component-colors-badge-success-text)',
    border: 'var(--token-semantic-borders-default) solid var(--token-component-colors-badge-success-border)',
  },
  warning: {
    backgroundColor: 'var(--token-component-colors-badge-warning-background)',
    color: 'var(--token-component-colors-badge-warning-text)',
    border: 'var(--token-semantic-borders-default) solid var(--token-component-colors-badge-warning-border)',
  },
  danger: {
    backgroundColor: 'var(--token-component-colors-badge-danger-background)',
    color: 'var(--token-component-colors-badge-danger-text)',
    border: 'var(--token-semantic-borders-default) solid var(--token-component-colors-badge-danger-border)',
  },
  destructive: {
    backgroundColor: 'var(--token-component-colors-badge-danger-background)',
    color: 'var(--token-component-colors-badge-danger-text)',
    border: 'var(--token-semantic-borders-default) solid var(--token-component-colors-badge-danger-border)',
  },
  info: {
    backgroundColor: 'var(--token-component-colors-badge-info-background)',
    color: 'var(--token-component-colors-badge-info-text)',
    border: 'var(--token-semantic-borders-default) solid var(--token-component-colors-badge-info-border)',
  },
  sponsored: {
    backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
    color: 'var(--token-domain-colors-expense-category-food)',
    border: 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-border-strong)',
  },
  verified: {
    backgroundColor: 'var(--token-component-colors-badge-success-background)',
    color: 'var(--token-component-colors-badge-success-text)',
    border: 'var(--token-semantic-borders-default) solid var(--token-component-colors-badge-success-border)',
  },
  gold: {
    backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
    color: 'var(--token-semantic-colors-interaction-primary-default)',
    border: 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-border-focus)',
  },
  outline: {
    backgroundColor: 'transparent',
    color: 'var(--token-semantic-colors-text-secondary)',
    border: 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-border-strong)',
  },
};

const SIZE_STYLES: Record<NonNullable<BadgeProps['size']>, CSSProperties> = {
  sm: {
    paddingInline: 'var(--token-primitive-spacing-2)',
    paddingBlock: 'var(--token-primitive-spacing-0-5)',
    fontSize: 'var(--token-semantic-typography-2xs-size)',
  },
  md: {
    paddingInline: 'var(--token-primitive-spacing-2-5)',
    paddingBlock: 'var(--token-primitive-spacing-0-5)',
    fontSize: 'var(--token-primitive-font-size-xs)',
  },
  lg: {
    paddingInline: 'var(--token-primitive-spacing-3)',
    paddingBlock: 'var(--token-primitive-spacing-1)',
    fontSize: 'var(--token-primitive-font-size-sm)',
  },
};

export function Badge({
  children,
  label,
  variant = 'default',
  size = 'md',
  className = '',
  style,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold transition-colors ${className}`}
      style={{
        ...SIZE_STYLES[size],
        ...BADGE_VARIANT_STYLES[variant],
        ...style,
      }}
      {...props}
    >
      {label ?? children}
    </span>
  );
}

export type StatusChipVariant =
  | 'verified'
  | 'under_review'
  | 'needs_updates'
  | 'suspended'
  | 'open'
  | 'closed'
  | 'published'
  | 'draft'
  | 'paused'
  | 'neutral';

export function StatusChip({
  label,
  variant = 'neutral',
  icon,
  size = 'sm',
  className = '',
}: {
  label: string;
  variant?: StatusChipVariant;
  icon?: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const badgeVariant: BadgeVariant =
    variant === 'verified' || variant === 'published' || variant === 'open'
      ? 'success'
      : variant === 'under_review' || variant === 'paused'
        ? 'warning'
        : variant === 'needs_updates' || variant === 'suspended'
          ? 'danger'
          : 'neutral';

  return (
    <Badge variant={badgeVariant} size={size} className={className}>
      {icon ? <AppIcon name={icon} size={12} /> : null}
      <span>{label}</span>
    </Badge>
  );
}

export default Badge;
