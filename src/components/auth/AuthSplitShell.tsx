'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppIcon, type AppIconName } from '@/design-system/components/AppIcon';
import styles from './AuthSplitShell.module.scss';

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

const MOODS = [
  {
    name: 'Emerald Coast',
    className: 'moodEmerald',
    primary: '#10B981',
  },
  {
    name: 'Coral Sunset',
    className: 'moodCoral',
    primary: '#FF5A36',
  },
  {
    name: 'Tokyo Neon',
    className: 'moodTokyo',
    primary: '#60A5FA',
  },
] as const;

const MOOD_INTERVAL_MS = 8000;
const FEATURE_INTERVAL_MS = 6000;

function usePrefersReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);

    updatePreference();
    mediaQuery.addEventListener('change', updatePreference);
    return () => mediaQuery.removeEventListener('change', updatePreference);
  }, []);

  return prefersReducedMotion;
}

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
  const prefersReducedMotion = usePrefersReducedMotion();
  const [moodIndex, setMoodIndex] = useState(0);
  const [hasManualMood, setHasManualMood] = useState(false);
  const [featureIndex, setFeatureIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<'next' | 'prev'>('next');
  const [isFeaturePaused, setIsFeaturePaused] = useState(false);

  const mood = MOODS[moodIndex] ?? MOODS[0];
  const activeFeatureIndex = features.length ? featureIndex % features.length : 0;
  const activeFeature = features[activeFeatureIndex];
  const isCarouselAutoPlaying =
    features.length > 1 && !isFeaturePaused && !prefersReducedMotion;

  useEffect(() => {
    if (hasManualMood || prefersReducedMotion) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setMoodIndex((current) => (current + 1) % MOODS.length);
    }, MOOD_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [hasManualMood, prefersReducedMotion]);

  useEffect(() => {
    if (!isCarouselAutoPlaying) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setSlideDirection('next');
      setFeatureIndex((current) => (current + 1) % features.length);
    }, FEATURE_INTERVAL_MS);

    return () => window.clearTimeout(timeoutId);
  }, [activeFeatureIndex, features.length, isCarouselAutoPlaying]);

  const selectMood = (index: number) => {
    setMoodIndex(index);
    setHasManualMood(true);
  };

  const goToFeature = (nextIndex: number, direction: 'next' | 'prev') => {
    if (!features.length) return;
    setSlideDirection(direction);
    setFeatureIndex((nextIndex + features.length) % features.length);
  };

  const handleCarouselKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (features.length < 2) return;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goToFeature(activeFeatureIndex + 1, 'next');
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goToFeature(activeFeatureIndex - 1, 'prev');
    }
  };

  return (
    <div
      className="min-h-dvh lg:h-dvh lg:overflow-hidden"
      style={{ backgroundColor: 'var(--token-semantic-colors-surface-background)' }}
    >
      <main className="flex min-h-dvh items-stretch justify-center sm:px-5 sm:py-6 lg:h-full lg:items-center lg:overflow-hidden lg:px-8 lg:py-5">
        <div
          className="grid w-full max-w-6xl overflow-hidden border-0 sm:rounded-[24px] sm:border lg:h-full lg:max-h-[min(760px,calc(100dvh-2.5rem))] lg:min-h-[600px] lg:grid-cols-[1.04fr_.96fr] lg:rounded-[28px]"
          style={{
            borderColor: 'var(--token-semantic-colors-border-default)',
            backgroundColor: 'var(--token-semantic-colors-surface-raised)',
            boxShadow: 'var(--token-component-shadows-card)',
          }}
        >
          <section
            className={`relative isolate flex flex-col overflow-hidden px-5 py-6 sm:px-8 sm:py-7 lg:min-h-0 lg:px-9 lg:py-8 ${styles.leftPanel} ${styles[mood.className]}`}
            style={{ color: 'var(--token-semantic-colors-text-primary)' }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
            >
              <div className={styles.ambientOrb} />
              <div className={styles.artworkGrid} />
              <svg
                viewBox="0 0 720 680"
                preserveAspectRatio="xMidYMax slice"
                className={`absolute inset-x-0 bottom-0 h-full w-full ${styles.artwork}`}
              >
                <circle
                  className={styles.sunCore}
                  cx="570"
                  cy="168"
                  r="78"
                  fill="var(--mood-secondary)"
                />
                <circle
                  className={styles.outerRing}
                  cx="570"
                  cy="168"
                  r="112"
                  fill="none"
                  stroke="var(--mood-primary)"
                  strokeWidth="1.5"
                />
                <path
                  className={styles.farHill}
                  d="M0 430C125 350 192 425 295 370s185-68 275-7 107 39 150 8v309H0Z"
                />
                <path
                  className={styles.middleHill}
                  d="M0 512c105-69 204-25 304-70s177-72 263-21 101 60 153 34v225H0Z"
                />
                <path
                  className={styles.nearHill}
                  d="M0 572c122-52 204-27 314-55s209-36 406 22v141H0Z"
                />
                <path
                  className={styles.travelRoute}
                  d="M65 403c101-97 201-115 313-88 68 17 130 13 206-24"
                  fill="none"
                  stroke="var(--mood-secondary)"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeDasharray="5 12"
                />
                <circle
                  className={styles.routeDot}
                  cx="65"
                  cy="403"
                  r="7"
                  fill="var(--mood-primary)"
                />
                <circle
                  className={styles.destinationHalo}
                  cx="584"
                  cy="291"
                  r="16"
                  fill="var(--mood-secondary)"
                />
                <circle
                  className={styles.destinationDot}
                  cx="584"
                  cy="291"
                  r="6.5"
                  fill="var(--mood-secondary)"
                />
                <g className={styles.mapPin}>
                  <path
                    d="M493 365c-21 0-38 17-38 38 0 28 38 69 38 69s38-41 38-69c0-21-17-38-38-38Z"
                    fill="var(--mood-primary)"
                  />
                  <circle cx="493" cy="403" r="11" fill="var(--mood-secondary)" />
                </g>
                <path
                  className={styles.landmark}
                  d="M136 480c20-24 47-24 67 0m-55 0v34m42-34v34m-53-1h65"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
              <div className={styles.artworkFade} />
            </div>

            <header className="relative z-10 flex items-center justify-between gap-3">
              <Link href="/" className="inline-flex w-fit items-center gap-2.5">
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${styles.brandIcon}`}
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
                  className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-widest ${styles.brandBadge}`}
                >
                  {badgeLabel}
                </span>
              </Link>

              <div className={styles.moodControls} role="group" aria-label="Artwork color mood">
                {MOODS.map((option, index) => (
                  <button
                    key={option.name}
                    type="button"
                    className={`${styles.moodDot} ${moodIndex === index ? styles.moodDotActive : ''}`}
                    aria-label={`Use ${option.name} colors`}
                    aria-pressed={moodIndex === index}
                    title={option.name}
                    onClick={() => selectMood(index)}
                  >
                    <span
                      className={styles.moodDotSwatch}
                      style={{ backgroundColor: option.primary }}
                    />
                  </button>
                ))}
              </div>
            </header>

            <div className="relative z-10 mt-6 max-w-xl sm:mt-7 lg:mt-10">
              <p
                className={`font-mono text-xs font-semibold uppercase tracking-[0.16em] ${styles.accentHeadline}`}
              >
                {headlineAccent}
              </p>
              <h1
                className="mt-1.5 text-[1.75rem] font-bold leading-[1.12] tracking-tight sm:text-3xl lg:text-[2.65rem]"
                style={{ fontFamily: 'var(--token-semantic-typography-display-family)' }}
              >
                {headlineMain}
              </h1>
              <p className="mt-2.5 max-w-md text-sm leading-relaxed opacity-85 sm:text-[15px]">
                {subheadline}
              </p>
            </div>

            {activeFeature ? (
              <div
                className={`relative z-10 mt-auto hidden pt-8 lg:grid ${styles.featureCarousel}`}
                style={
                  {
                    '--feature-duration': `${FEATURE_INTERVAL_MS}ms`,
                  } as React.CSSProperties
                }
                role="region"
                aria-label="TripSplit features"
                aria-roledescription="carousel"
                onKeyDown={handleCarouselKeyDown}
                onMouseEnter={() => setIsFeaturePaused(true)}
                onMouseLeave={() => setIsFeaturePaused(false)}
                onFocusCapture={() => setIsFeaturePaused(true)}
                onBlurCapture={(event) => {
                  if (
                    !(event.relatedTarget instanceof Node) ||
                    !event.currentTarget.contains(event.relatedTarget)
                  ) {
                    setIsFeaturePaused(false);
                  }
                }}
              >
                <div
                  key={`${activeFeature.title}-${activeFeatureIndex}`}
                  className={`flex items-center gap-3.5 rounded-2xl border px-3.5 py-3 ${styles.featureCard} ${
                    slideDirection === 'prev' ? styles.featureSlidePrev : styles.featureSlide
                  }`}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${activeFeatureIndex + 1} of ${features.length}`}
                >
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${styles.featureIcon}`}
                  >
                    <AppIcon name={activeFeature.icon} size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold tracking-tight">
                      {activeFeature.title}
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug opacity-80">
                      {activeFeature.desc}
                    </span>
                  </span>
                </div>

                {features.length > 1 ? (
                  <div className={styles.featureControls}>
                    <div className={styles.featurePagination} aria-label="Choose a feature">
                      {features.map((feature, index) => {
                        const isActive = activeFeatureIndex === index;
                        return (
                          <button
                            key={feature.title}
                            type="button"
                            className={`${styles.featureDot} ${isActive ? styles.featureDotActive : ''}`}
                            aria-label={`Show ${feature.title}`}
                            aria-current={isActive ? 'true' : undefined}
                            onClick={() =>
                              goToFeature(index, index < activeFeatureIndex ? 'prev' : 'next')
                            }
                          >
                            <span className={styles.featureDotTrack}>
                              {isActive ? (
                                <span
                                  key={`${activeFeatureIndex}-${String(isCarouselAutoPlaying)}`}
                                  className={styles.featureDotFill}
                                  data-autoplay={isCarouselAutoPlaying}
                                />
                              ) : null}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className={styles.featureArrows}>
                      <button
                        type="button"
                        className={styles.featureArrow}
                        aria-label="Previous feature"
                        onClick={() => goToFeature(activeFeatureIndex - 1, 'prev')}
                      >
                        <AppIcon name="chevron-left" size={16} />
                      </button>
                      <button
                        type="button"
                        className={styles.featureArrow}
                        aria-label="Next feature"
                        onClick={() => goToFeature(activeFeatureIndex + 1, 'next')}
                      >
                        <AppIcon name="chevron-right" size={16} />
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="relative z-10 mt-5 flex items-center gap-2 text-[11px] font-medium opacity-75 lg:hidden">
              <AppIcon name="shield-check" size={14} />
              <span>Secure account access, built for every trip.</span>
            </div>
          </section>

          <section
            aria-label="Account access"
            className={`flex min-h-0 flex-col items-center justify-start px-5 py-7 sm:px-9 sm:py-9 lg:overflow-y-auto lg:px-10 lg:py-8 ${styles.rightPanel}`}
          >
            <div className="my-auto w-full max-w-md">{children}</div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default AuthSplitShell;
