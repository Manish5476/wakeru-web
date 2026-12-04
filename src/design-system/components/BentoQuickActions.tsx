'use client';

import React from 'react';
import Link from 'next/link';
import { AppIcon, type AppIconName } from './AppIcon';
import { GlassCard } from './GlassCard';
import { Typography } from './Typography';

interface ActionItem {
  id: string;
  icon: AppIconName;
  label: string;
  sub: string;
  route: string;
  bgToken: string;
  fgToken: string;
}

const ACTIONS: ActionItem[] = [
  {
    id: 'expense',
    icon: 'plus-circle',
    label: 'Add Expense',
    sub: 'Log cost & split',
    route: '/expenses/create',
    bgToken: 'var(--token-semantic-colors-feedback-error-background)',
    fgToken: 'var(--token-semantic-colors-feedback-error-text)',
  },
  {
    id: 'trip',
    icon: 'map',
    label: 'New Trip',
    sub: 'Plan adventure',
    route: '/trips/create',
    bgToken: 'var(--token-semantic-colors-feedback-info-background)',
    fgToken: 'var(--token-semantic-colors-feedback-info-text)',
  },
  {
    id: 'settle',
    icon: 'check-circle',
    label: 'Settle Up',
    sub: 'Clear balances',
    route: '/settlements',
    bgToken: 'var(--token-semantic-colors-feedback-success-background)',
    fgToken: 'var(--token-semantic-colors-feedback-success-text)',
  },
  {
    id: 'analytics',
    icon: 'bar-chart-2',
    label: 'Analytics',
    sub: 'Spending reports',
    route: '/analytics',
    bgToken: 'var(--token-semantic-colors-interaction-primary-soft)',
    fgToken: 'var(--token-semantic-colors-interaction-primary-default)',
  },
];

export function BentoQuickActions({ className = '' }: { className?: string }) {
  return (
    <div
      className={`grid grid-cols-2 lg:grid-cols-4 ${className}`}
      style={{ gap: 'var(--token-semantic-spacing-list-gap)' }}
    >
      {ACTIONS.map((action) => (
        <Link key={action.id} href={action.route} className="block group">
          <GlassCard variant="medium" padding="md" interactive className="h-full">
            <div
              className="flex items-center justify-center mb-3"
              style={{
                width: 'var(--token-semantic-sizes-avatar-md)',
                height: 'var(--token-semantic-sizes-avatar-md)',
                borderRadius: 'var(--token-semantic-radii-control)',
                backgroundColor: action.bgToken,
                color: action.fgToken,
              }}
            >
              <AppIcon name={action.icon} size={20} />
            </div>
            <Typography variant="bodySm" weight="bold" color="textPrimary">
              {action.label}
            </Typography>
            <Typography variant="caption" color="textSecondary" className="mt-0.5">
              {action.sub}
            </Typography>
          </GlassCard>
        </Link>
      ))}
    </div>
  );
}

export default BentoQuickActions;
