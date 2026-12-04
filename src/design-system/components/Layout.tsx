'use client';

import React, { type CSSProperties } from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion';
import { Typography } from './Typography';

export interface ScreenProps {
  children: React.ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function Screen({ children, className = '', style }: ScreenProps) {
  return (
    <div
      className={`w-full min-h-full safe-pt safe-pb ${className}`}
      style={{
        paddingInline: 'var(--token-semantic-spacing-layout-page-gutter)',
        paddingBlock: 'var(--token-primitive-spacing-4)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Container({
  children,
  wide = false,
  className = '',
  style,
}: {
  children: React.ReactNode;
  wide?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`mx-auto w-full ${className}`}
      style={{
        maxWidth: wide
          ? 'var(--token-semantic-sizes-wide)'
          : 'var(--token-semantic-sizes-content)',
        paddingInline: 'var(--token-semantic-spacing-layout-page-gutter)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Section({
  children,
  title,
  subtitle,
  action,
  className = '',
  style,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <section
      className={`w-full ${className}`}
      style={{
        marginBottom: 'var(--token-primitive-spacing-8)',
        ...style,
      }}
    >
      {title || subtitle || action ? (
        <div
          className="flex items-start justify-between"
          style={{
            marginBottom: 'var(--token-primitive-spacing-3)',
            gap: 'var(--token-primitive-spacing-3)',
          }}
        >
          <div className="min-w-0 flex-1">
            {title ? (
              <Typography variant="h3" weight="bold" color="textPrimary">
                {title}
              </Typography>
            ) : null}
            {subtitle ? (
              <Typography variant="bodySm" color="textSecondary" className="mt-0.5">
                {subtitle}
              </Typography>
            ) : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  className?: string;
  style?: CSSProperties;
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onActionPress,
  className = '',
  style,
}: SectionHeaderProps) {
  return (
    <div
      className={`flex items-center justify-between ${className}`}
      style={{
        marginBottom: 'var(--token-primitive-spacing-3)',
        gap: 'var(--token-primitive-spacing-3)',
        ...style,
      }}
    >
      <div className="min-w-0 flex-1">
        <Typography variant="title" weight="bold" color="textPrimary" truncate>
          {title}
        </Typography>
        {subtitle ? (
          <Typography variant="caption" color="textSecondary" truncate>
            {subtitle}
          </Typography>
        ) : null}
      </div>
      {actionLabel && onActionPress ? (
        <button
          type="button"
          onClick={onActionPress}
          className="text-xs font-semibold shrink-0 cursor-pointer"
          style={{
            minHeight: 'var(--token-semantic-sizes-touch-target-min)',
            paddingInline: 'var(--token-primitive-spacing-2)',
            color: 'var(--token-semantic-colors-text-link)',
          }}
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export interface GridProps {
  children: React.ReactNode;
  cols?: number | { mobile: number; tablet: number; desktop: number };
  className?: string;
  style?: CSSProperties;
}

const MOBILE_COLS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
};
const TABLET_COLS: Record<number, string> = {
  1: 'sm:grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-4',
};
const DESKTOP_COLS: Record<number, string> = {
  1: 'lg:grid-cols-1',
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
};

export function Grid({ children, cols = 2, className = '', style }: GridProps) {
  const responsiveClass =
    typeof cols === 'number'
      ? cols === 1
        ? 'grid-cols-1'
        : cols === 3
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          : cols === 4
            ? 'grid-cols-2 lg:grid-cols-4'
            : 'grid-cols-1 sm:grid-cols-2'
      : `${MOBILE_COLS[cols.mobile] || 'grid-cols-1'} ${TABLET_COLS[cols.tablet] || 'sm:grid-cols-2'} ${DESKTOP_COLS[cols.desktop] || 'lg:grid-cols-3'}`;

  return (
    <div
      className={`grid ${responsiveClass} ${className}`}
      style={{
        gap: 'var(--token-semantic-spacing-list-gap)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export interface RowProps {
  children: React.ReactNode;
  wrap?: boolean;
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between' | 'around';
  mobileStack?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function Row({
  children,
  wrap = false,
  align = 'center',
  justify = 'start',
  mobileStack = false,
  className = '',
  style,
}: RowProps) {
  const alignClass =
    align === 'center'
      ? 'items-center'
      : align === 'end'
        ? 'items-end'
        : align === 'stretch'
          ? 'items-stretch'
          : 'items-start';

  const justifyClass =
    justify === 'between'
      ? 'justify-between'
      : justify === 'around'
        ? 'justify-around'
        : justify === 'center'
          ? 'justify-center'
          : justify === 'end'
            ? 'justify-end'
            : 'justify-start';

  return (
    <div
      className={`flex ${mobileStack ? 'flex-col sm:flex-row' : 'flex-row'} ${wrap ? 'flex-wrap' : 'flex-nowrap'} ${alignClass} ${justifyClass} ${className}`}
      style={{
        gap: 'var(--token-semantic-spacing-control-inline)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Divider({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return (
    <hr
      className={`border-0 border-t w-full ${className}`}
      style={{
        borderColor: 'var(--token-semantic-colors-border-subtle)',
        ...style,
      }}
    />
  );
}

export interface AnimatedPressableProps
  extends Omit<HTMLMotionProps<'button'>, 'style' | 'onClick'> {
  onPress?: () => void;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  style?: CSSProperties;
  children: React.ReactNode;
}

export function AnimatedPressable({
  onPress,
  onClick,
  disabled,
  className = '',
  style,
  children,
  type = 'button',
  ...rest
}: AnimatedPressableProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={(e) => {
        if (disabled) return;
        onClick?.(e);
        onPress?.();
      }}
      whileTap={reducedMotion || disabled ? undefined : { scale: 0.98 }}
      whileHover={reducedMotion || disabled ? undefined : { scale: 1.01 }}
      transition={{ duration: 0.14 }}
      className={`cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`}
      style={{
        outlineColor: 'var(--token-semantic-colors-focus-ring)',
        ...style,
      }}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
