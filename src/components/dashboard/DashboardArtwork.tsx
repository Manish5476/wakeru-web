'use client';

import React, { useId } from 'react';

/**
 * Theme-adaptive atmospheric sky, horizon, and airplane wing backdrop for the
 * dashboard greeting banner. Uses CSS design tokens exclusively so every color
 * shifts seamlessly across all 14 theme presets.
 */
export function HeroHorizonBackdrop({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const sunGlowId = `hero-sun-${uid}`;
  const skyFadeId = `hero-sky-${uid}`;
  const cloudFarId = `hero-cloud-far-${uid}`;
  const cloudNearId = `hero-cloud-near-${uid}`;
  const wingId = `hero-wing-${uid}`;
  const arcId = `hero-arc-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      {/* Atmospheric theme aura wash */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 95% at 88% 28%, color-mix(in oklab, var(--token-semantic-colors-aura-warm) 55%, transparent) 0%, transparent 65%), radial-gradient(ellipse 55% 85% at 64% 18%, color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 20%, transparent) 0%, transparent 70%)',
        }}
      />

      {/* Horizon & Airplane Wing SVG */}
      <svg
        viewBox="0 0 640 240"
        preserveAspectRatio="xMaxYMid slice"
        className="absolute inset-y-0 right-0 h-full w-full sm:w-[78%] lg:w-[68%]"
        style={{
          maskImage: 'linear-gradient(to left, black 35%, transparent 98%)',
          WebkitMaskImage: 'linear-gradient(to left, black 35%, transparent 98%)',
        }}
      >
        <defs>
          <radialGradient id={sunGlowId} cx="84%" cy="32%" r="48%">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.45"
            />
            <stop
              offset="45%"
              stopColor="var(--token-semantic-colors-aura-warm)"
              stopOpacity="0.55"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-surface-background)"
              stopOpacity="0"
            />
          </radialGradient>

          <linearGradient id={skyFadeId} x1="0" y1="0" x2="1" y2="1">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-aura-cool)"
              stopOpacity="0"
            />
            <stop
              offset="60%"
              stopColor="var(--token-semantic-colors-aura-cool)"
              stopOpacity="0.28"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-aura-warm)"
              stopOpacity="0.34"
            />
          </linearGradient>

          <linearGradient id={cloudFarId} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-surface-raised)"
              stopOpacity="0.32"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-surface-background)"
              stopOpacity="0"
            />
          </linearGradient>

          <linearGradient id={cloudNearId} x1="0" y1="0" x2="1" y2="1">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.14"
            />
            <stop
              offset="55%"
              stopColor="var(--token-semantic-colors-surface-overlay)"
              stopOpacity="0.42"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-surface-background)"
              stopOpacity="0.08"
            />
          </linearGradient>

          <linearGradient id={wingId} x1="0" y1="0" x2="1" y2="1">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-text-primary)"
              stopOpacity="0.55"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-text-secondary)"
              stopOpacity="0.25"
            />
          </linearGradient>

          <linearGradient id={arcId} x1="0" y1="0" x2="1" y2="0">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0"
            />
            <stop
              offset="60%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.6"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.1"
            />
          </linearGradient>
        </defs>

        <rect width="640" height="240" fill={`url(#${skyFadeId})`} />
        <circle cx="536" cy="76" r="145" fill={`url(#${sunGlowId})`} />
        <circle
          cx="536"
          cy="76"
          r="24"
          fill="var(--token-semantic-colors-interaction-primary-default)"
          fillOpacity="0.22"
        />

        {/* Subtle flight trail arc */}
        <path
          d="M 190 154 Q 360 56 540 78"
          fill="none"
          stroke={`url(#${arcId})`}
          strokeWidth="1.5"
          strokeDasharray="4 5"
        />

        {/* Distant cloud ridge */}
        <path
          d="M 140 190 Q 210 156 280 172 T 420 162 T 560 154 T 640 168 L 640 240 L 140 240 Z"
          fill={`url(#${cloudFarId})`}
        />

        {/* Foreground cloud bank */}
        <path
          d="M 190 210 Q 270 176 348 192 T 498 180 T 640 190 L 640 240 L 190 240 Z"
          fill={`url(#${cloudNearId})`}
        />

        {/* Stylized airplane wing silhouette */}
        <path
          d="M 386 78 L 402 74 L 424 128 L 640 172 L 640 198 L 414 140 Z"
          fill={`url(#${wingId})`}
        />
        <path
          d="M 398 76 L 424 128 L 640 172"
          fill="none"
          stroke="var(--token-semantic-colors-interaction-primary-default)"
          strokeOpacity="0.5"
          strokeWidth="1.25"
        />
      </svg>

      {/* Bottom fade into canvas */}
      <div
        className="absolute inset-x-0 bottom-0 h-10"
        style={{
          background:
            'linear-gradient(to top, var(--token-semantic-colors-surface-background) 0%, transparent 100%)',
        }}
      />
    </div>
  );
}

/**
 * Glowing wireframe globe & orbital flight paths for the Hero Net Balance Card.
 * Colored purely via semantic design tokens.
 */
export function BalanceGlobeArtwork({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const globeGlowId = `globe-glow-${uid}`;
  const globeSphereId = `globe-sphere-${uid}`;
  const orbitGradId = `globe-orbit-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute right-0 top-0 bottom-0 w-44 sm:w-56 overflow-hidden select-none ${className}`}
      style={{
        maskImage: 'linear-gradient(to left, black 42%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to left, black 42%, transparent 100%)',
      }}
    >
      <svg
        viewBox="0 0 220 200"
        className="h-full w-full"
        preserveAspectRatio="xMaxYMid slice"
      >
        <defs>
          <radialGradient id={globeGlowId} cx="72%" cy="52%" r="55%">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.34"
            />
            <stop
              offset="55%"
              stopColor="var(--token-semantic-colors-aura-cool)"
              stopOpacity="0.22"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-surface-raised)"
              stopOpacity="0"
            />
          </radialGradient>

          <radialGradient id={globeSphereId} cx="40%" cy="35%" r="65%">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.28"
            />
            <stop
              offset="70%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.08"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.02"
            />
          </radialGradient>

          <linearGradient id={orbitGradId} x1="0" y1="0" x2="1" y2="1">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0"
            />
            <stop
              offset="55%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.65"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.15"
            />
          </linearGradient>
        </defs>

        {/* Ambient glow */}
        <circle cx="158" cy="108" r="96" fill={`url(#${globeGlowId})`} />

        {/* Orbital flight trails */}
        <ellipse
          cx="154"
          cy="108"
          rx="86"
          ry="34"
          transform="rotate(-24 154 108)"
          fill="none"
          stroke={`url(#${orbitGradId})`}
          strokeWidth="1.2"
        />
        <ellipse
          cx="154"
          cy="108"
          rx="74"
          ry="28"
          transform="rotate(18 154 108)"
          fill="none"
          stroke={`url(#${orbitGradId})`}
          strokeWidth="1"
          strokeDasharray="3 4"
        />

        {/* Globe sphere */}
        <circle
          cx="158"
          cy="112"
          r="58"
          fill={`url(#${globeSphereId})`}
          stroke="var(--token-semantic-colors-interaction-primary-default)"
          strokeOpacity="0.45"
          strokeWidth="1.25"
        />

        {/* Latitude & longitude wireframe */}
        <ellipse
          cx="158"
          cy="112"
          rx="26"
          ry="58"
          fill="none"
          stroke="var(--token-semantic-colors-interaction-primary-default)"
          strokeOpacity="0.24"
          strokeWidth="1"
        />
        <ellipse
          cx="158"
          cy="112"
          rx="44"
          ry="58"
          fill="none"
          stroke="var(--token-semantic-colors-interaction-primary-default)"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
        <line
          x1="100"
          y1="112"
          x2="216"
          y2="112"
          stroke="var(--token-semantic-colors-interaction-primary-default)"
          strokeOpacity="0.24"
          strokeWidth="1"
        />
        <ellipse
          cx="158"
          cy="88"
          rx="52"
          ry="12"
          fill="none"
          stroke="var(--token-semantic-colors-interaction-primary-default)"
          strokeOpacity="0.2"
          strokeWidth="1"
        />
        <ellipse
          cx="158"
          cy="136"
          rx="52"
          ry="12"
          fill="none"
          stroke="var(--token-semantic-colors-interaction-primary-default)"
          strokeOpacity="0.2"
          strokeWidth="1"
        />

        {/* Stylized glowing continent nodes */}
        <g fill="var(--token-semantic-colors-interaction-primary-default)" fillOpacity="0.5">
          <circle cx="136" cy="96" r="2.2" />
          <circle cx="145" cy="92" r="1.8" />
          <circle cx="154" cy="99" r="2.5" />
          <circle cx="164" cy="94" r="1.8" />
          <circle cx="176" cy="102" r="2.2" />
          <circle cx="148" cy="116" r="2" />
          <circle cx="162" cy="122" r="2.4" />
          <circle cx="172" cy="118" r="1.6" />
          <circle cx="138" cy="126" r="1.7" />
        </g>

        {/* Small stylized airplane along upper orbital arc */}
        <g transform="translate(124, 34) rotate(22)">
          <path
            d="M 10 0 L 12 7 L 19 10 L 19 12 L 12 11 L 12 16 L 15 18 L 15 19.5 L 10 18 L 5 19.5 L 5 18 L 8 16 L 8 11 L 1 12 L 1 10 L 8 7 Z"
            fill="var(--token-semantic-colors-interaction-primary-default)"
            fillOpacity="0.85"
          />
        </g>
      </svg>
    </div>
  );
}

/**
 * Subtle landmark skyline silhouette for the Explore Local promo banner.
 * Uses design tokens so it blends into any theme.
 */
export function ExploreSkylineArtwork({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const skylineGradId = `skyline-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute right-0 bottom-0 top-0 w-56 sm:w-72 overflow-hidden select-none ${className}`}
      style={{
        maskImage: 'linear-gradient(to left, black 45%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to left, black 45%, transparent 100%)',
      }}
    >
      <svg
        viewBox="0 0 280 96"
        preserveAspectRatio="xMaxYMax slice"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id={skylineGradId} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.45"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.08"
            />
          </linearGradient>
        </defs>
        <path
          d="M 28 96 L 28 72 L 42 72 L 42 58 L 56 58 L 56 96 Z
             M 64 96 L 64 64 L 74 52 L 84 64 L 84 96 Z
             M 96 96 L 104 68 L 109 22 L 112 10 L 115 22 L 120 68 L 128 96 Z
             M 136 96 L 136 66 Q 150 48 164 66 L 164 96 Z
             M 172 96 L 172 52 L 188 52 L 188 96 Z
             M 196 96 L 196 42 L 208 32 L 220 42 L 220 96 Z
             M 228 96 L 228 60 L 252 60 L 252 96 Z"
          fill={`url(#${skylineGradId})`}
        />
      </svg>
    </div>
  );
}
