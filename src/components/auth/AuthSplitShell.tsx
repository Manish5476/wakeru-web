'use client';

import React from 'react';
import Link from 'next/link';
import { AppIcon, type AppIconName } from '@/design-system/components/AppIcon';
import { GlobalBackground } from '@/design-system/components/GlobalBackground';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Typography } from '@/design-system/components/Typography';

interface FeatureItem {
  icon: AppIconName;
  title: string;
  desc: string;
}

const DEFAULT_FEATURES: FeatureItem[] = [
  {
    icon: 'plane',
    title: 'Group Trip Hub',
    desc: 'Real-time collaborative expense log for every destination.',
  },
  {
    icon: 'banknote',
    title: 'Smart Auto-Splits',
    desc: 'Calculate equal, percentage, shares, or itemized splits in seconds.',
  },
  {
    icon: 'circle-check',
    title: 'Instant Settle Up',
    desc: 'Track net balances and minimize group repayments transparently.',
  },
];

export function AuthSplitShell({
  headlineAccent,
  headlineMain,
  subheadline,
  badgeLabel = 'PRO',
  features = DEFAULT_FEATURES,
  children,
}: {
  headlineAccent: string;
  headlineMain: string;
  subheadline: string;
  badgeLabel?: string;
  features?: FeatureItem[];
  children: React.ReactNode;
}) {
  return (
    <GlobalBackground>
      <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-10">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Desktop Feature Showcase */}
          <div className="hidden lg:flex lg:col-span-6 flex-col space-y-6 pr-4">
            <Link href="/" className="inline-flex items-center gap-3 self-start">
              <div
                className="flex items-center justify-center rounded-xl"
                style={{
                  width: 'var(--token-semantic-sizes-avatar-md)',
                  height: 'var(--token-semantic-sizes-avatar-md)',
                  backgroundColor: 'var(--token-semantic-colors-interaction-primary-default)',
                  color: 'var(--token-semantic-colors-interaction-on-primary)',
                }}
              >
                <AppIcon name="plane" size={20} />
              </div>
              <span
                className="text-xl font-extrabold tracking-tight"
                style={{
                  fontFamily: 'var(--token-semantic-typography-display-family)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                TRIPSPLIT
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-bold uppercase"
                style={{
                  backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                  color: 'var(--token-semantic-colors-interaction-primary-default)',
                }}
              >
                {badgeLabel}
              </span>
            </Link>

            <div className="space-y-3">
              <Typography variant="display" color="accent">
                {headlineAccent}
              </Typography>
              <Typography variant="display" color="textPrimary">
                {headlineMain}
              </Typography>
              <Typography variant="body" color="textSecondary" className="max-w-lg">
                {subheadline}
              </Typography>
            </div>

            <div className="space-y-3">
              {features.map((feat) => (
                <GlassCard key={feat.title} variant="subtle" padding="md">
                  <div className="flex items-start gap-3">
                    <div
                      className="flex items-center justify-center rounded-xl shrink-0"
                      style={{
                        width: 'var(--token-semantic-sizes-avatar-sm)',
                        height: 'var(--token-semantic-sizes-avatar-sm)',
                        backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                        color: 'var(--token-semantic-colors-interaction-primary-default)',
                      }}
                    >
                      <AppIcon name={feat.icon} size={18} />
                    </div>
                    <div>
                      <Typography variant="bodySm" weight="bold">
                        {feat.title}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {feat.desc}
                      </Typography>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>

          {/* Auth Card Column */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto">
            <div className="lg:hidden text-center mb-6">
              <Link href="/" className="inline-flex items-center gap-2">
                <div
                  className="flex items-center justify-center rounded-xl"
                  style={{
                    width: 'var(--token-semantic-sizes-avatar-sm)',
                    height: 'var(--token-semantic-sizes-avatar-sm)',
                    backgroundColor: 'var(--token-semantic-colors-interaction-primary-default)',
                    color: 'var(--token-semantic-colors-interaction-on-primary)',
                  }}
                >
                  <AppIcon name="plane" size={16} />
                </div>
                <span
                  className="text-xl font-extrabold"
                  style={{
                    fontFamily: 'var(--token-semantic-typography-display-family)',
                    color: 'var(--token-semantic-colors-text-primary)',
                  }}
                >
                  TripSplit
                </span>
              </Link>
            </div>
            {children}
          </div>
        </div>
      </div>
    </GlobalBackground>
  );
}

export default AuthSplitShell;
