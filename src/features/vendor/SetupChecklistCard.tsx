'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import type { VendorSetupChecklistSummary } from '@/types/local.types';
import { lifecycleToneToBadgeVariant } from './statusModel';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Typography } from '@/design-system/components/Typography';

interface SetupChecklistCardProps {
  checklist: VendorSetupChecklistSummary;
  compact?: boolean;
}

export function SetupChecklistCard({ checklist, compact = false }: SetupChecklistCardProps) {
  const router = useRouter();
  const {
    completedCount,
    totalCount,
    progressPercent,
    lifecycle,
    nextStep,
    steps,
  } = checklist;

  return (
    <Card variant="outlined" padding="md" pattern="section" patternDensity="subtle">
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Typography variant="h3" weight="bold" color="textPrimary">
                Guided Launch Checklist
              </Typography>
              <Badge variant={lifecycleToneToBadgeVariant(lifecycle.tone)} size="sm">
                {lifecycle.label}
              </Badge>
              <Badge variant="neutral" size="sm">
                {completedCount} of {totalCount} done
              </Badge>
            </div>
            <Typography variant="caption" color="textSecondary">
              {checklist.businessName} · {lifecycle.description}
            </Typography>
          </div>

          {nextStep ? (
            <Button
              size="sm"
              variant="primary"
              onClick={() => router.push(nextStep.href)}
            >
              {nextStep.ctaLabel}
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => router.push(`/vendor/businesses/${checklist.businessId}/preview`)}
            >
              Preview Listing
            </Button>
          )}
        </div>

        <div className="w-full h-2 rounded-full overflow-hidden bg-surface-muted">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${progressPercent}%`,
              backgroundColor: 'var(--token-semantic-colors-interaction-primary-default)',
            }}
          />
        </div>

        <div className={compact ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5' : 'grid grid-cols-1 md:grid-cols-2 gap-3'}>
          {steps.map((step, index) => {
            const isNext = nextStep?.key === step.key;
            return (
              <button
                key={step.key}
                type="button"
                onClick={() => router.push(step.href)}
                className="text-left rounded-xl border p-3 transition-colors hover:bg-surface-muted flex items-start justify-between gap-2.5"
                style={{
                  borderColor: isNext
                    ? 'var(--token-semantic-colors-interaction-primary-default)'
                    : 'var(--token-semantic-colors-border-light)',
                  backgroundColor: isNext
                    ? 'var(--token-semantic-colors-interaction-primary-soft)'
                    : undefined,
                }}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    style={{
                      backgroundColor: step.completed
                        ? 'var(--token-semantic-colors-status-success-bg)'
                        : step.status === 'in_review'
                          ? 'var(--token-semantic-colors-status-warning-bg)'
                          : 'var(--token-semantic-colors-surface-sunken)',
                      color: step.completed
                        ? 'var(--token-semantic-colors-status-success-text)'
                        : 'var(--token-semantic-colors-text-primary)',
                    }}
                  >
                    {step.completed ? (
                      <AppIcon name="check" size={14} />
                    ) : (
                      <span>{index + 1}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-primary truncate">{step.title}</p>
                    <p className="mt-0.5 text-[11px] text-secondary line-clamp-2">
                      {step.missingItems.length > 0
                        ? `Missing: ${step.missingItems.join(', ')}`
                        : step.description}
                    </p>
                  </div>
                </div>
                <AppIcon name="chevron-right" size={14} color="var(--token-semantic-colors-text-tertiary)" />
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
