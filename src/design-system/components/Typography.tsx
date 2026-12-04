'use client';

import React, { type CSSProperties } from 'react';
import { formatCurrency } from '@/lib/formatters';

export type TypographyVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'title'
  | 'subtitle'
  | 'body'
  | 'bodySm'
  | 'caption'
  | 'overline';

export type TypographyColor =
  | 'primary'
  | 'accent'
  | 'accentOn'
  | 'textPrimary'
  | 'textSecondary'
  | 'textTertiary'
  | 'textInverse'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export interface TypographyProps extends React.HTMLAttributes<HTMLElement> {
  variant?: TypographyVariant;
  weight?: 'normal' | 'medium' | 'semibold' | 'bold' | 'extrabold' | 'black';
  color?: TypographyColor;
  align?: 'left' | 'right' | 'center' | 'justify';
  truncate?: boolean;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
  children: React.ReactNode;
}

const VARIANT_STYLES: Record<TypographyVariant, CSSProperties> = {
  display: {
    fontFamily: 'var(--token-semantic-typography-display-family)',
    fontSize: 'var(--token-primitive-font-size-4xl)',
    lineHeight: 'var(--token-primitive-line-height-tight)',
    fontWeight: 'var(--token-primitive-font-weight-extrabold)',
    letterSpacing: 'var(--token-primitive-letter-spacing-display)',
  },
  h1: {
    fontFamily: 'var(--token-semantic-typography-display-family)',
    fontSize: 'var(--token-primitive-font-size-3xl)',
    lineHeight: 'var(--token-primitive-line-height-tight)',
    fontWeight: 'var(--token-primitive-font-weight-extrabold)',
    letterSpacing: 'var(--token-primitive-letter-spacing-tight)',
  },
  h2: {
    fontFamily: 'var(--token-semantic-typography-display-family)',
    fontSize: 'var(--token-primitive-font-size-2xl)',
    lineHeight: 'var(--token-primitive-line-height-snug)',
    fontWeight: 'var(--token-primitive-font-weight-bold)',
    letterSpacing: 'var(--token-primitive-letter-spacing-tight)',
  },
  h3: {
    fontFamily: 'var(--token-semantic-typography-display-family)',
    fontSize: 'var(--token-primitive-font-size-xl)',
    lineHeight: 'var(--token-primitive-line-height-snug)',
    fontWeight: 'var(--token-primitive-font-weight-bold)',
  },
  title: {
    fontFamily: 'var(--token-semantic-typography-display-family)',
    fontSize: 'var(--token-primitive-font-size-lg)',
    lineHeight: 'var(--token-primitive-line-height-snug)',
    fontWeight: 'var(--token-primitive-font-weight-semibold)',
  },
  subtitle: {
    fontSize: 'var(--token-primitive-font-size-base)',
    lineHeight: 'var(--token-primitive-line-height-normal)',
    fontWeight: 'var(--token-primitive-font-weight-medium)',
  },
  body: {
    fontSize: 'var(--token-primitive-font-size-base)',
    lineHeight: 'var(--token-primitive-line-height-normal)',
    fontWeight: 'var(--token-primitive-font-weight-regular)',
  },
  bodySm: {
    fontSize: 'var(--token-primitive-font-size-sm)',
    lineHeight: 'var(--token-primitive-line-height-normal)',
    fontWeight: 'var(--token-primitive-font-weight-regular)',
  },
  caption: {
    fontSize: 'var(--token-primitive-font-size-xs)',
    lineHeight: 'var(--token-primitive-line-height-caption)',
    fontWeight: 'var(--token-primitive-font-weight-regular)',
  },
  overline: {
    fontSize: 'var(--token-semantic-typography-overline-size)',
    lineHeight: 'var(--token-primitive-line-height-caption)',
    fontWeight: 'var(--token-primitive-font-weight-bold)',
    letterSpacing: 'var(--token-primitive-letter-spacing-wide)',
    textTransform: 'uppercase',
  },
};

const COLOR_MAP: Record<TypographyColor, string> = {
  primary: 'var(--token-semantic-colors-interaction-primary-default)',
  accent: 'var(--token-semantic-colors-interaction-primary-default)',
  accentOn: 'var(--token-semantic-colors-interaction-on-primary)',
  textPrimary: 'var(--token-semantic-colors-text-primary)',
  textSecondary: 'var(--token-semantic-colors-text-secondary)',
  textTertiary: 'var(--token-semantic-colors-text-tertiary)',
  textInverse: 'var(--token-semantic-colors-text-inverse)',
  success: 'var(--token-semantic-colors-feedback-success-text)',
  warning: 'var(--token-semantic-colors-feedback-warning-text)',
  danger: 'var(--token-semantic-colors-feedback-error-text)',
  info: 'var(--token-semantic-colors-feedback-info-text)',
};

const WEIGHT_MAP: Record<NonNullable<TypographyProps['weight']>, string> = {
  normal: 'var(--token-primitive-font-weight-regular)',
  medium: 'var(--token-primitive-font-weight-medium)',
  semibold: 'var(--token-primitive-font-weight-semibold)',
  bold: 'var(--token-primitive-font-weight-bold)',
  extrabold: 'var(--token-primitive-font-weight-extrabold)',
  black: 'var(--token-primitive-font-weight-extrabold)',
};

export function Typography({
  variant = 'body',
  weight,
  color = 'textPrimary',
  align,
  truncate = false,
  as,
  className = '',
  style,
  children,
  ...rest
}: TypographyProps) {
  const Tag =
    as ||
    (variant === 'display' || variant === 'h1'
      ? 'h1'
      : variant === 'h2'
        ? 'h2'
        : variant === 'h3' || variant === 'title'
          ? 'h3'
          : 'p');

  return (
    <Tag
      className={`${truncate ? 'truncate' : ''} ${className}`}
      style={{
        ...VARIANT_STYLES[variant],
        color: COLOR_MAP[color],
        ...(weight ? { fontWeight: WEIGHT_MAP[weight] } : {}),
        ...(align ? { textAlign: align } : {}),
        ...style,
      }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export interface AmountDisplayProps {
  amount: number;
  currency?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'display';
  variant?: 'default' | 'positive' | 'negative' | 'neutral';
  showSign?: boolean;
  compact?: boolean;
  color?: string;
  className?: string;
  style?: CSSProperties;
}

const AMOUNT_FONT_SIZE: Record<NonNullable<AmountDisplayProps['size']>, string> = {
  sm: 'var(--token-primitive-font-size-sm)',
  md: 'var(--token-primitive-font-size-lg)',
  lg: 'var(--token-primitive-font-size-2xl)',
  xl: 'var(--token-primitive-font-size-3xl)',
  display: 'var(--token-primitive-font-size-4xl)',
};

export function AmountDisplay({
  amount,
  currency = 'INR',
  size = 'md',
  variant = 'default',
  showSign = false,
  color,
  className = '',
  style,
}: AmountDisplayProps) {
  const resolvedColor =
    color ||
    (variant === 'positive'
      ? 'var(--token-semantic-colors-balance-owed-to-me-text)'
      : variant === 'negative'
        ? 'var(--token-semantic-colors-balance-i-owe-text)'
        : variant === 'neutral'
          ? 'var(--token-semantic-colors-text-secondary)'
          : 'var(--token-semantic-colors-text-primary)');

  const sign = showSign && amount > 0 ? '+' : amount < 0 ? '−' : '';
  const formatted = formatCurrency(Math.abs(amount), currency);

  return (
    <span
      className={`font-bold ${className}`}
      style={{
        fontFamily: 'var(--token-domain-typography-currency-family)',
        fontVariantNumeric: 'var(--token-domain-typography-currency-variant)',
        letterSpacing: 'var(--token-domain-typography-currency-letter-spacing)',
        fontSize: AMOUNT_FONT_SIZE[size],
        color: resolvedColor,
        ...style,
      }}
    >
      {sign}
      {formatted}
    </span>
  );
}

export const AmountText = AmountDisplay;
export default Typography;
