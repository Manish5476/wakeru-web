'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import type { ChecklistItem } from '@/hooks/useUserJourneyState';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { ProgressBar } from '@/design-system/components/Feedback';
import { Typography } from '@/design-system/components/Typography';

interface NewUserDashboardProps {
  firstName: string;
  checklist: ChecklistItem[];
  completedCount: number;
  totalChecklistCount: number;
  progressPercent: number;
  hasTrips?: boolean;
  onDismiss?: () => void;
}

export function NewUserDashboard({
  firstName,
  checklist,
  completedCount,
  totalChecklistCount,
  progressPercent,
  hasTrips = false,
  onDismiss,
}: NewUserDashboardProps) {
  const router = useRouter();

  const resolveRoute = (route?: string): string => {
    if (!route) return '/trips/create';
    if (route.includes('create-trip')) return '/trips/create';
    if (route.includes('join')) return '/trips/join';
    if (route.includes('expenses/create')) return '/expenses';
    if (route.includes('finance')) return '/finance';
    return route.replace('/(app)', '').replace('/(tabs)', '') || '/dashboard';
  };

  return (
    <div className="space-y-6">
      <Card variant="outlined" padding="xl" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge variant="secondary" label="WELCOME TO TRIPSPLIT" />
          {hasTrips && onDismiss ? (
            <Button variant="ghost" size="sm" onClick={onDismiss}>
              Switch to Full Dashboard
            </Button>
          ) : null}
        </div>

        <Typography variant="h1" weight="bold" color="textPrimary">
          Welcome, {firstName}
        </Typography>

        <Typography variant="bodySm" color="textSecondary">
          Split expenses. Manage your money. Travel without the confusion. Everything you spend with friends stays organized in one place.
        </Typography>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <Button
            variant="primary"
            size="lg"
            onClick={() => router.push('/trips/create')}
            leftIcon={<AppIcon name="map" size={18} />}
          >
            Create a Trip
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => router.push('/trips/join')}
            leftIcon={<AppIcon name="user-plus" size={18} />}
          >
            Join with Code
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => router.push('/finance')}
            leftIcon={<AppIcon name="wallet" size={18} />}
          >
            Track Personal Budget
          </Button>
        </div>
      </Card>

      <Card variant="outlined" padding="lg" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <Typography variant="subtitle" weight="bold" color="textPrimary">
              Getting Started Checklist
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {completedCount} of {totalChecklistCount} steps completed
            </Typography>
          </div>
          <Badge variant="neutral" label={`${Math.round(progressPercent)}%`} />
        </div>

        <ProgressBar progress={progressPercent / 100} variant="accent" />

        <div className="space-y-2.5">
          {checklist.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => router.push(resolveRoute(item.route))}
              className="w-full flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--token-semantic-colors-surface-elevated)',
                borderColor: item.completed
                  ? 'var(--token-semantic-colors-feedback-success-border)'
                  : 'var(--token-semantic-colors-border-default)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="inline-flex items-center justify-center rounded-full shrink-0"
                  style={{
                    width: 'var(--token-semantic-sizes-avatar-md)',
                    height: 'var(--token-semantic-sizes-avatar-md)',
                    backgroundColor: item.completed
                      ? 'var(--token-semantic-colors-feedback-success-background)'
                      : 'var(--token-semantic-colors-interaction-primary-soft)',
                    color: item.completed
                      ? 'var(--token-semantic-colors-feedback-success)'
                      : 'var(--token-semantic-colors-interaction-primary-default)',
                  }}
                >
                  <AppIcon
                    name={item.completed ? 'check' : item.icon}
                    size={16}
                  />
                </div>
                <div className="min-w-0">
                  <Typography variant="bodySm" weight="semibold" color="textPrimary">
                    {item.title}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {item.subtitle}
                  </Typography>
                </div>
              </div>
              <AppIcon
                name="chevron-right"
                size={16}
                color="var(--token-semantic-colors-text-tertiary)"
              />
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
