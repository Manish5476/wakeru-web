'use client';

import React, { type CSSProperties } from 'react';
import type {
  PatternDensity,
  PatternPlacement,
  PatternSurfaceVariant,
} from '@/components/background-patterns';
import { GlassCard, type GlassCardPadding, type GlassCardVariant } from './GlassCard';

export interface CardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style'> {
  variant?: GlassCardVariant;
  padding?: GlassCardPadding | number;
  interactive?: boolean;
  pressable?: boolean;
  onPress?: () => void;
  pattern?: PatternSurfaceVariant | boolean;
  patternDensity?: PatternDensity;
  patternPlacement?: PatternPlacement;
  style?: CSSProperties;
}

export function Card({
  variant = 'medium',
  padding = 'none',
  interactive = false,
  pressable = false,
  className = '',
  children,
  ...props
}: CardProps) {
  return (
    <GlassCard
      variant={variant}
      padding={padding}
      interactive={interactive}
      pressable={pressable}
      className={className}
      {...props}
    >
      {children}
    </GlassCard>
  );
}

export function CardHeader({
  className = '',
  children,
  style,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`border-b ${className}`}
      style={{
        padding: 'var(--token-semantic-spacing-card-padding)',
        borderColor: 'var(--token-semantic-colors-border-subtle)',
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  className = '',
  children,
  style,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={`font-semibold tracking-tight ${className}`}
      style={{
        color: 'var(--token-semantic-colors-text-primary)',
        fontSize: 'var(--token-primitive-font-size-lg)',
        lineHeight: 'var(--token-primitive-line-height-snug)',
        ...style,
      }}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardContent({
  className = '',
  children,
  style,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={className}
      style={{
        padding: 'var(--token-semantic-spacing-card-padding)',
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
