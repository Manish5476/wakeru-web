'use client';

import React from 'react';
import Link from 'next/link';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import {
  RetryErrorState,
  Skeleton,
} from '@/design-system/components/Feedback';
import { GlobalBackground } from '@/design-system/components/GlobalBackground';
import { Typography } from '@/design-system/components/Typography';

export function RouteLoadingView({
  label = 'Loading view...',
}: {
  label?: string;
}) {
  return (
    <GlobalBackground>
      <div
        role="status"
        aria-label={label}
        className="w-full max-w-5xl mx-auto p-4 sm:p-6 space-y-5"
      >
        <div className="space-y-2">
          <Skeleton width="35%" height={28} />
          <Skeleton width="55%" height={16} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton height={132} />
          <Skeleton height={132} />
          <Skeleton height={132} />
        </div>
        <Skeleton height={220} />
      </div>
    </GlobalBackground>
  );
}

export function RouteErrorView({
  error,
  reset,
  title = 'Something went wrong',
}: {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
}) {
  return (
    <GlobalBackground>
      <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg">
          <RetryErrorState
            title={title}
            message={
              error?.message ||
              'An unexpected error occurred while rendering this page.'
            }
            onRetry={reset}
          />
        </div>
      </div>
    </GlobalBackground>
  );
}

export function RouteNotFoundView({
  title = 'Page not found',
  description = 'The page or resource you requested does not exist or may have moved.',
  homeHref = '/dashboard',
  homeLabel = 'Back to Dashboard',
}: {
  title?: string;
  description?: string;
  homeHref?: string;
  homeLabel?: string;
}) {
  return (
    <GlobalBackground>
      <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md">
          <Card variant="outlined" padding="xl" className="text-center space-y-5">
            <div
              className="mx-auto inline-flex items-center justify-center rounded-full border"
              style={{
                width: 'var(--token-semantic-sizes-avatar-xl)',
                height: 'var(--token-semantic-sizes-avatar-xl)',
                backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                borderColor: 'var(--token-semantic-colors-border-subtle)',
                color: 'var(--token-semantic-colors-interaction-primary-default)',
              }}
            >
              <AppIcon name="compass" size={28} />
            </div>

            <div className="space-y-2">
              <Typography variant="h2" weight="bold" color="textPrimary" align="center">
                {title}
              </Typography>
              <Typography variant="bodySm" color="textSecondary" align="center">
                {description}
              </Typography>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link href={homeHref}>
                <Button variant="primary" size="md">
                  {homeLabel}
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="md">
                  Sign In
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </GlobalBackground>
  );
}
