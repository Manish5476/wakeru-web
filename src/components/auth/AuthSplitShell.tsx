'use client';

import React from 'react';
import Link from 'next/link';
import { AppIcon, type AppIconName } from '@/design-system/components/AppIcon';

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
    desc: 'Calculate equal, percentage, shares, or itemized splits.',
  },
  {
    icon: 'circle-check',
    title: 'Instant Settle Up',
    desc: 'Track balances and simplify group repayments.',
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
  const panelForeground = 'var(--token-semantic-colors-text-primary)';

  return (
    <div
      className="min-h-dvh"
      style={{ backgroundColor: 'var(--token-semantic-colors-surface-background)' }}
    >
      <main className="flex min-h-dvh items-stretch justify-center sm:px-5 sm:py-6 lg:px-8 lg:py-10">
        <div
          className="grid w-full max-w-6xl overflow-hidden border shadow-2xl lg:min-h-[680px] lg:grid-cols-[1.04fr_.96fr] lg:rounded-[28px]"
          style={{
            borderColor: 'var(--token-semantic-colors-border-default)',
            backgroundColor: 'var(--token-semantic-colors-surface-raised)',
            boxShadow: 'var(--token-component-shadows-card)',
          }}
        >
          <section
            className="relative isolate flex min-h-[310px] flex-col overflow-hidden px-6 py-6 sm:min-h-[340px] sm:px-9 sm:py-8 lg:min-h-full lg:px-11 lg:py-10"
            style={{
              backgroundColor: 'var(--token-semantic-colors-surface-raised)',
              backgroundImage:
                'linear-gradient(145deg, color-mix(in srgb, var(--token-semantic-colors-surface-brand) 18%, var(--token-semantic-colors-surface-raised)), color-mix(in srgb, var(--token-semantic-colors-surface-brand) 9%, var(--token-semantic-colors-surface-sunken)))',
              color: panelForeground,
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
            >
              <svg
                viewBox="0 0 720 680"
                preserveAspectRatio="xMidYMax slice"
                className="absolute inset-x-0 bottom-0 h-full w-full"
                style={{ color: panelForeground }}
              >
                <circle cx="570" cy="170" r="78" fill="currentColor" opacity=".09" />
                <circle cx="570" cy="170" r="112" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".2" />
                <path d="M0 430C125 350 192 425 295 370s185-68 275-7 107 39 150 8v309H0Z" fill="currentColor" opacity=".08" />
                <path d="M0 512c105-69 204-25 304-70s177-72 263-21 101 60 153 34v225H0Z" fill="currentColor" opacity=".12" />
                <path d="M0 572c122-52 204-27 314-55s209-36 406 22v141H0Z" fill="currentColor" opacity=".1" />
                <path d="M65 403c101-97 201-115 313-88 68 17 130 13 206-24" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 12" opacity=".4" />
                <circle cx="65" cy="403" r="8" fill="currentColor" opacity=".78" />
                <circle cx="584" cy="291" r="7" fill="currentColor" opacity=".78" />
                <path d="M493 365c-21 0-38 17-38 38 0 28 38 69 38 69s38-41 38-69c0-21-17-38-38-38Z" fill="currentColor" opacity=".22" />
                <circle cx="493" cy="403" r="11" fill="currentColor" opacity=".46" />
                <path d="M136 480c20-24 47-24 67 0m-55 0v34m42-34v34m-53-1h65" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity=".48" />
              </svg>
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, transparent 35%, color-mix(in srgb, var(--token-semantic-colors-surface-raised) 35%, transparent) 100%)',
                }}
              />
            </div>

            <Link href="/" className="relative inline-flex w-fit items-center gap-2.5">
              <span
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: 'color-mix(in srgb, currentColor 14%, transparent)',
                }}
              >
                <AppIcon name="plane" size={19} />
              </span>
              <span
                className="text-lg font-extrabold tracking-tight"
                style={{ fontFamily: 'var(--token-semantic-typography-display-family)' }}
              >
                TRIPSPLIT
              </span>
              <span
                className="rounded-full border px-2 py-1 font-mono text-[9px] font-semibold tracking-widest"
                style={{
                  borderColor: 'color-mix(in srgb, currentColor 24%, transparent)',
                  backgroundColor: 'color-mix(in srgb, currentColor 10%, transparent)',
                }}
              >
                {badgeLabel}
              </span>
            </Link>

            <div className="relative mt-7 max-w-xl sm:mt-8 lg:mt-12">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] opacity-80">
                {headlineAccent}
              </p>
              <h1
                className="mt-1 text-[2rem] font-bold leading-tight tracking-tight sm:text-4xl lg:text-[2.8rem]"
                style={{ fontFamily: 'var(--token-semantic-typography-display-family)' }}
              >
                {headlineMain}
              </h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed opacity-85 sm:text-[15px]">
                {subheadline}
              </p>
            </div>

            <div className="relative mt-auto hidden space-y-2 pt-8 lg:block">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="flex items-center gap-3 rounded-xl border px-3 py-2.5"
                  style={{
                    borderColor: 'color-mix(in srgb, currentColor 20%, transparent)',
                    backgroundColor: 'color-mix(in srgb, currentColor 8%, transparent)',
                  }}
                >
                  <span
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: 'color-mix(in srgb, currentColor 12%, transparent)' }}
                  >
                    <AppIcon name={feature.icon} size={17} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold">{feature.title}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug opacity-75">
                      {feature.desc}
                    </span>
                  </span>
                </div>
              ))}
            </div>

            <div className="relative mt-auto flex items-center gap-2 pt-8 text-[11px] font-medium opacity-75 lg:hidden">
              <AppIcon name="shield-check" size={14} />
              <span>Secure account access, built for every trip.</span>
            </div>
          </section>

          <section
            aria-label="Account access"
            className="flex items-center justify-center px-5 py-8 sm:px-9 sm:py-10 lg:px-12 lg:py-12"
            style={{ backgroundColor: 'var(--token-semantic-colors-surface-raised)' }}
          >
            <div className="w-full max-w-md">{children}</div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default AuthSplitShell;
