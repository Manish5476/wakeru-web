'use client';

import React, { memo, useId } from 'react';

export interface HeroHorizonBackdropProps {
  className?: string;
  /** Matches the container surface so the bottom seam dissolves cleanly. */
  fadeTo?: 'background' | 'raised' | 'none';
  /** Enables subtle GPU-friendly motion (automatically disabled under prefers-reduced-motion). */
  animated?: boolean;
}

/**
 * Theme-adaptive atmospheric sky, horizon, and swept-wing backdrop for the
 * dashboard greeting banner. Colored exclusively with semantic CSS design tokens
 * so every gradient shifts cleanly across all 14 theme presets.
 */
export const HeroHorizonBackdrop = memo(function HeroHorizonBackdrop({
  className = '',
  fadeTo = 'background',
  animated = true,
}: HeroHorizonBackdropProps) {
  const uid = useId().replace(/:/g, '');
  const sunGlowId = `hero-sun-${uid}`;
  const sunCoreId = `hero-sun-core-${uid}`;
  const skyFadeId = `hero-sky-${uid}`;
  const cloudFarId = `hero-cloud-far-${uid}`;
  const cloudMidId = `hero-cloud-mid-${uid}`;
  const cloudNearId = `hero-cloud-near-${uid}`;
  const wingBodyId = `hero-wing-${uid}`;
  const wingSheenId = `hero-wing-sheen-${uid}`;
  const arcId = `hero-arc-${uid}`;

  const fadeToken =
    fadeTo === 'raised'
      ? 'var(--token-semantic-colors-surface-raised)'
      : 'var(--token-semantic-colors-surface-background)';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      {/* Layered atmospheric aura wash */}
      <div
        className="absolute inset-0"
        style={{
          background: [
            'radial-gradient(ellipse 68% 95% at 88% 26%, color-mix(in oklab, var(--token-semantic-colors-aura-warm) 56%, transparent) 0%, transparent 66%)',
            'radial-gradient(ellipse 56% 85% at 62% 16%, color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 22%, transparent) 0%, transparent 72%)',
            'radial-gradient(ellipse 48% 72% at 96% 88%, color-mix(in oklab, var(--token-semantic-colors-aura-cool) 34%, transparent) 0%, transparent 70%)',
          ].join(', '),
        }}
      />

      {/* Horizon, Flight Arc & Sculpted Swept Wing SVG */}
      <svg
        focusable="false"
        viewBox="0 0 640 240"
        preserveAspectRatio="xMaxYMid slice"
        className="absolute inset-y-0 right-0 h-full w-full sm:w-[80%] lg:w-[70%]"
        style={{
          maskImage: 'linear-gradient(to left, black 38%, transparent 98%)',
          WebkitMaskImage: 'linear-gradient(to left, black 38%, transparent 98%)',
        }}
      >
        <defs>
          <radialGradient id={sunGlowId} cx="83%" cy="31%" r="48%">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.44"
            />
            <stop
              offset="44%"
              stopColor="var(--token-semantic-colors-aura-warm)"
              stopOpacity="0.54"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-surface-background)"
              stopOpacity="0"
            />
          </radialGradient>

          <radialGradient id={sunCoreId} cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-surface-raised)"
              stopOpacity="0.72"
            />
            <stop
              offset="55%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.32"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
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
              offset="58%"
              stopColor="var(--token-semantic-colors-aura-cool)"
              stopOpacity="0.26"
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
              stopOpacity="0.28"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-surface-background)"
              stopOpacity="0"
            />
          </linearGradient>

          <linearGradient id={cloudMidId} x1="0" y1="0" x2="1" y2="1">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-surface-overlay)"
              stopOpacity="0.34"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-aura-cool)"
              stopOpacity="0.14"
            />
          </linearGradient>

          <linearGradient id={cloudNearId} x1="0" y1="0" x2="1" y2="1">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.14"
            />
            <stop
              offset="52%"
              stopColor="var(--token-semantic-colors-surface-overlay)"
              stopOpacity="0.46"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-surface-background)"
              stopOpacity="0.06"
            />
          </linearGradient>

          <linearGradient id={wingBodyId} x1="0" y1="0" x2="1" y2="1">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-text-primary)"
              stopOpacity="0.58"
            />
            <stop
              offset="55%"
              stopColor="var(--token-semantic-colors-text-secondary)"
              stopOpacity="0.38"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-text-secondary)"
              stopOpacity="0.2"
            />
          </linearGradient>

          <linearGradient id={wingSheenId} x1="0" y1="0" x2="1" y2="0.4">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-surface-raised)"
              stopOpacity="0.44"
            />
            <stop
              offset="55%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.22"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-surface-raised)"
              stopOpacity="0"
            />
          </linearGradient>

          <linearGradient id={arcId} x1="0" y1="0" x2="1" y2="0">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0"
            />
            <stop
              offset="55%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.68"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.18"
            />
          </linearGradient>
        </defs>

        {/* Sky ambient wash */}
        <rect width="640" height="240" fill={`url(#${skyFadeId})`} />

        {/* Subtle editorial compass & meridian rings around the sun */}
        <g
          fill="none"
          stroke="var(--token-semantic-colors-interaction-primary-default)"
        >
          <circle cx="532" cy="74" r="108" strokeOpacity="0.12" strokeWidth="1" />
          <circle
            cx="532"
            cy="74"
            r="72"
            strokeOpacity="0.18"
            strokeWidth="1"
            strokeDasharray="3 6"
          />
          <circle cx="532" cy="74" r="40" strokeOpacity="0.16" strokeWidth="1" />
        </g>

        {/* Sun glow & solar disc */}
        <circle cx="532" cy="74" r="150" fill={`url(#${sunGlowId})`} />
        <circle cx="532" cy="74" r="34" fill={`url(#${sunCoreId})`} />
        <circle
          cx="532"
          cy="74"
          r="15"
          fill="var(--token-semantic-colors-interaction-primary-default)"
          fillOpacity="0.22"
        />

        {/* Delicate navigation crosshair markers */}
        <g
          stroke="var(--token-semantic-colors-interaction-primary-default)"
          strokeOpacity="0.34"
          strokeWidth="1"
          strokeLinecap="round"
        >
          <path d="M 442 36 h 6 M 445 33 v 6" />
          <path d="M 278 62 h 5 M 280.5 59.5 v 5" />
          <path d="M 594 34 h 5 M 596.5 31.5 v 5" />
        </g>

        {/* Sweeping flight trajectory arc + waypoint rings + aircraft */}
        <path
          d="M 152 162 Q 340 42 532 74"
          fill="none"
          stroke={`url(#${arcId})`}
          strokeWidth="1.5"
          strokeDasharray="4 6"
          className={animated ? 'anim-dash' : undefined}
        />
        <circle
          cx="532"
          cy="74"
          r="4.5"
          fill="var(--token-semantic-colors-surface-raised)"
          fillOpacity="0.7"
          stroke="var(--token-semantic-colors-interaction-primary-default)"
          strokeOpacity="0.65"
          strokeWidth="1.4"
        />
        <g transform="translate(334, 88) rotate(-14) scale(0.75)">
          <path
            d="M 14 0 L 5 -2.2 L -1 -7.5 L -3.5 -7.5 L -0.5 -1.8 L -7 -1.5 L -10 -4.2 L -11.5 -4.2 L -9.5 0 L -11.5 4.2 L -10 4.2 L -7 1.5 L -0.5 1.8 L -3.5 7.5 L -1 7.5 L 5 2.2 Z"
            fill="var(--token-semantic-colors-interaction-primary-default)"
            fillOpacity="0.78"
          />
        </g>

        {/* 3-Layer Atmospheric Cloud Deck */}
        <path
          d="M 120 186 Q 192 150 264 166 T 404 156 T 548 148 T 640 162 L 640 240 L 120 240 Z"
          fill={`url(#${cloudFarId})`}
        />
        <path
          d="M 164 198 Q 238 164 316 180 T 468 168 T 640 178 L 640 240 L 164 240 Z"
          fill={`url(#${cloudMidId})`}
        />
        <path
          d="M 196 212 Q 278 176 356 192 T 508 180 T 640 192 L 640 240 L 196 240 Z"
          fill={`url(#${cloudNearId})`}
        />
        {/* Sunlit upper cloud rim highlight */}
        <path
          d="M 196 212 Q 278 176 356 192 T 508 180 T 640 192"
          fill="none"
          stroke="var(--token-semantic-colors-surface-raised)"
          strokeOpacity="0.45"
          strokeWidth="1"
        />

        {/* Sculpted Swept Airplane Wing & Upturned Sharklet */}
        <g>
          {/* Wing body */}
          <path
            d="M 374 72 C 376 68 384 68 388 74 L 408 118 L 640 164 L 640 202 L 402 136 C 394 133 390 128 388 120 Z"
            fill={`url(#${wingBodyId})`}
          />
          {/* Upper surface specular sheen */}
          <path
            d="M 380 71 L 408 118 L 640 164 L 640 179 L 414 128 L 385 75 Z"
            fill={`url(#${wingSheenId})`}
          />
          {/* Subtle flap / panel seam line */}
          <path
            d="M 424 131 L 640 183"
            fill="none"
            stroke="var(--token-semantic-colors-surface-raised)"
            strokeOpacity="0.28"
            strokeWidth="0.9"
          />
          {/* Leading-edge accent highlight */}
          <path
            d="M 380 71 L 408 118 L 640 164"
            fill="none"
            stroke="var(--token-semantic-colors-interaction-primary-default)"
            strokeOpacity="0.58"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Wingtip navigation strobe dot */}
          <circle
            cx="381"
            cy="72"
            r="2.4"
            fill="var(--token-semantic-colors-interaction-primary-default)"
            fillOpacity="0.88"
          />
        </g>
      </svg>

      {/* Optional seamless bottom dissolve */}
      {fadeTo !== 'none' ? (
        <div
          className="absolute inset-x-0 bottom-0 h-10"
          style={{
            background: `linear-gradient(to top, ${fadeToken} 0%, transparent 100%)`,
          }}
        />
      ) : null}
    </div>
  );
});

export interface BalanceGlobeArtworkProps {
  className?: string;
  animated?: boolean;
}

/**
 * Clipped 3D wireframe globe, interconnected travel route nodes, and dual
 * orbital flight paths for the Hero Net Balance Card. Colored purely via
 * semantic design tokens.
 */
export const BalanceGlobeArtwork = memo(function BalanceGlobeArtwork({
  className = '',
  animated = true,
}: BalanceGlobeArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const globeGlowId = `globe-glow-${uid}`;
  const globeSphereId = `globe-sphere-${uid}`;
  const globeRimId = `globe-rim-${uid}`;
  const orbitGradId = `globe-orbit-${uid}`;
  const globeClipId = `globe-clip-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 right-0 bottom-0 w-48 overflow-hidden select-none sm:w-60 ${className}`}
      style={{
        maskImage: 'linear-gradient(to left, black 44%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to left, black 44%, transparent 100%)',
      }}
    >
      <svg
        focusable="false"
        viewBox="0 0 240 200"
        className="h-full w-full"
        preserveAspectRatio="xMaxYMid slice"
      >
        <defs>
          <radialGradient id={globeGlowId} cx="68%" cy="54%" r="54%">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.34"
            />
            <stop
              offset="54%"
              stopColor="var(--token-semantic-colors-aura-cool)"
              stopOpacity="0.22"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-surface-raised)"
              stopOpacity="0"
            />
          </radialGradient>

          <radialGradient id={globeSphereId} cx="36%" cy="32%" r="68%">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-surface-raised)"
              stopOpacity="0.45"
            />
            <stop
              offset="35%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.24"
            />
            <stop
              offset="82%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.06"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.16"
            />
          </radialGradient>

          <linearGradient id={globeRimId} x1="0" y1="0" x2="1" y2="1">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.62"
            />
            <stop
              offset="55%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.28"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-aura-cool)"
              stopOpacity="0.45"
            />
          </linearGradient>

          <linearGradient id={orbitGradId} x1="0" y1="0" x2="1" y2="1">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.05"
            />
            <stop
              offset="50%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.68"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.15"
            />
          </linearGradient>

          <clipPath id={globeClipId}>
            <circle cx="162" cy="108" r="58" />
          </clipPath>
        </defs>

        {/* Ambient glow */}
        <circle cx="162" cy="108" r="98" fill={`url(#${globeGlowId})`} />

        {/* Subtle outer compass ring */}
        <circle
          cx="162"
          cy="108"
          r="72"
          fill="none"
          stroke="var(--token-semantic-colors-interaction-primary-default)"
          strokeOpacity="0.14"
          strokeWidth="1"
          strokeDasharray="2 6"
        />

        {/* Dual orbital flight trails */}
        <ellipse
          cx="162"
          cy="108"
          rx="90"
          ry="34"
          transform="rotate(-24 162 108)"
          fill="none"
          stroke={`url(#${orbitGradId})`}
          strokeWidth="1.25"
        />
        <ellipse
          cx="162"
          cy="108"
          rx="76"
          ry="28"
          transform="rotate(18 162 108)"
          fill="none"
          stroke={`url(#${orbitGradId})`}
          strokeWidth="1"
          strokeDasharray="3 5"
          className={animated ? 'anim-dash' : undefined}
        />

        {/* Globe sphere base */}
        <circle
          cx="162"
          cy="108"
          r="58"
          fill={`url(#${globeSphereId})`}
          stroke={`url(#${globeRimId})`}
          strokeWidth="1.35"
        />

        {/* Clipped tilted 3D wireframe & interconnected route arcs */}
        <g clipPath={`url(#${globeClipId})`}>
          <g
            transform="rotate(-12 162 108)"
            fill="none"
            stroke="var(--token-semantic-colors-interaction-primary-default)"
          >
            {/* Meridians */}
            <ellipse cx="162" cy="108" rx="18" ry="58" strokeOpacity="0.22" strokeWidth="0.95" />
            <ellipse cx="162" cy="108" rx="40" ry="58" strokeOpacity="0.18" strokeWidth="0.95" />
            <line x1="162" y1="50" x2="162" y2="166" strokeOpacity="0.16" strokeWidth="0.9" />

            {/* Curved 3D parallels */}
            <path d="M 102 84 Q 162 98 222 84" strokeOpacity="0.2" strokeWidth="0.95" />
            <path d="M 100 108 Q 162 124 224 108" strokeOpacity="0.26" strokeWidth="1" />
            <path d="M 104 132 Q 162 146 220 132" strokeOpacity="0.2" strokeWidth="0.95" />
          </g>

          {/* Great-circle destination connection arcs */}
          <g
            fill="none"
            stroke="var(--token-semantic-colors-interaction-primary-default)"
            strokeOpacity="0.48"
            strokeWidth="1.15"
            strokeDasharray="2.5 3"
          >
            <path d="M 136 96 Q 148 80 164 86" />
            <path d="M 164 86 Q 178 88 188 104" />
            <path d="M 136 96 Q 138 114 152 124" />
            <path d="M 152 124 Q 166 132 180 120" />
          </g>

          {/* Waypoint rings & secondary continent nodes */}
          <g>
            {[
              { x: 136, y: 96, major: true },
              { x: 164, y: 86, major: true },
              { x: 188, y: 104, major: true },
              { x: 152, y: 124, major: true },
              { x: 180, y: 120, major: false },
              { x: 146, y: 82, major: false },
              { x: 174, y: 98, major: false },
              { x: 138, y: 124, major: false },
            ].map((node, idx) => (
              <g key={idx}>
                {node.major ? (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r="4.2"
                    fill="var(--token-semantic-colors-interaction-primary-default)"
                    fillOpacity="0.18"
                  />
                ) : null}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.major ? 2.2 : 1.5}
                  fill="var(--token-semantic-colors-interaction-primary-default)"
                  fillOpacity={node.major ? 0.82 : 0.45}
                />
              </g>
            ))}
          </g>
        </g>

        {/* Sleek airplane cruising along the upper-left orbital arc */}
        <g transform="translate(106, 62) rotate(-36) scale(0.82)">
          <path
            d="M 14 0 L 5 -2.2 L -1 -7.5 L -3.5 -7.5 L -0.5 -1.8 L -7 -1.5 L -10 -4.2 L -11.5 -4.2 L -9.5 0 L -11.5 4.2 L -10 4.2 L -7 1.5 L -0.5 1.8 L -3.5 7.5 L -1 7.5 L 5 2.2 Z"
            fill="var(--token-semantic-colors-interaction-primary-default)"
            fillOpacity="0.88"
          />
        </g>
      </svg>
    </div>
  );
});

export interface ExploreSkylineArtworkProps {
  className?: string;
  animated?: boolean;
}

/**
 * Two-layer landmark skyline silhouette with lit micro-windows and a discovery
 * route pin for the Explore Local promo banner. Purely token-driven.
 */
export const ExploreSkylineArtwork = memo(function ExploreSkylineArtwork({
  className = '',
  animated = true,
}: ExploreSkylineArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const backSkylineId = `skyline-back-${uid}`;
  const frontSkylineId = `skyline-front-${uid}`;
  const horizonGlowId = `skyline-glow-${uid}`;
  const routeArcId = `skyline-arc-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 right-0 bottom-0 w-60 overflow-hidden select-none sm:w-80 ${className}`}
      style={{
        maskImage: 'linear-gradient(to left, black 48%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to left, black 48%, transparent 100%)',
      }}
    >
      <svg
        focusable="false"
        viewBox="0 0 320 110"
        preserveAspectRatio="xMaxYMax slice"
        className="h-full w-full"
      >
        <defs>
          <radialGradient id={horizonGlowId} cx="74%" cy="82%" r="55%">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-aura-warm)"
              stopOpacity="0.45"
            />
            <stop
              offset="60%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.16"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-surface-raised)"
              stopOpacity="0"
            />
          </radialGradient>

          <linearGradient id={backSkylineId} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.22"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.03"
            />
          </linearGradient>

          <linearGradient id={frontSkylineId} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.48"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.1"
            />
          </linearGradient>

          <linearGradient id={routeArcId} x1="0" y1="0" x2="1" y2="0">
            <stop
              offset="0%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0"
            />
            <stop
              offset="65%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.58"
            />
            <stop
              offset="100%"
              stopColor="var(--token-semantic-colors-interaction-primary-default)"
              stopOpacity="0.82"
            />
          </linearGradient>
        </defs>

        {/* Warm horizon aura */}
        <rect width="320" height="110" fill={`url(#${horizonGlowId})`} />

        {/* Discovery arc + destination beacon */}
        <path
          d="M 48 66 Q 148 12 248 40"
          fill="none"
          stroke={`url(#${routeArcId})`}
          strokeWidth="1.25"
          strokeDasharray="3.5 4.5"
          className={animated ? 'anim-dash' : undefined}
        />
        <g transform="translate(248, 40)">
          <circle
            r="7"
            fill="var(--token-semantic-colors-interaction-primary-default)"
            fillOpacity="0.18"
          />
          <circle
            r="3"
            fill="var(--token-semantic-colors-interaction-primary-default)"
            fillOpacity="0.88"
          />
        </g>

        {/* Distant parallax skyline layer (bridge + misty towers) */}
        <path
          d="M 16 110 L 16 90 Q 48 66 80 90 L 80 110 Z
             M 84 110 L 84 74 L 106 74 L 106 110 Z
             M 146 110 L 146 62 L 166 62 L 166 110 Z
             M 218 110 L 218 54 L 238 54 L 238 110 Z
             M 276 110 L 276 68 L 306 68 L 306 110 Z"
          fill={`url(#${backSkylineId})`}
        />

        {/* Foreground iconic landmark silhouette */}
        <path
          d="M 38 110 L 38 82 L 54 82 L 54 68 L 70 68 L 70 110 Z
             M 78 110 L 78 76 L 88 64 L 98 76 L 98 110 Z
             M 110 110 L 118 80 L 124 30 L 127 16 L 130 30 L 136 80 L 144 110 Z
             M 152 110 L 152 78 Q 168 56 184 78 L 184 110 Z
             M 192 110 L 192 58 L 210 50 L 210 110 Z
             M 218 110 L 218 54 L 232 42 L 246 54 L 246 110 Z
             M 254 110 L 254 68 L 260 62 L 278 62 L 284 68 L 284 110 Z
             M 290 110 L 290 74 L 312 74 L 312 110 Z"
          fill={`url(#${frontSkylineId})`}
        />

        {/* Subtle illuminated window accents */}
        <g fill="var(--token-semantic-colors-surface-raised)" fillOpacity="0.46">
          <rect x="59" y="74" width="2.5" height="3" rx="0.5" />
          <rect x="64" y="74" width="2.5" height="3" rx="0.5" />
          <rect x="59" y="81" width="2.5" height="3" rx="0.5" />
          <rect x="197" y="62" width="2.5" height="3" rx="0.5" />
          <rect x="203" y="62" width="2.5" height="3" rx="0.5" />
          <rect x="197" y="70" width="2.5" height="3" rx="0.5" />
          <rect x="203" y="70" width="2.5" height="3" rx="0.5" />
          <rect x="226" y="58" width="2.5" height="3" rx="0.5" />
          <rect x="234" y="58" width="2.5" height="3" rx="0.5" />
          <rect x="226" y="66" width="2.5" height="3" rx="0.5" />
          <rect x="263" y="70" width="3" height="2.5" rx="0.5" />
          <rect x="270" y="70" width="3" height="2.5" rx="0.5" />
        </g>

        {/* Subtle horizon ground line */}
        <line
          x1="12"
          y1="109.5"
          x2="316"
          y2="109.5"
          stroke="var(--token-semantic-colors-interaction-primary-default)"
          strokeOpacity="0.22"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
});


// 'use client';

// import React, { useId } from 'react';

// /**
//  * Theme-adaptive atmospheric sky, horizon, and airplane wing backdrop for the
//  * dashboard greeting banner. Uses CSS design tokens exclusively so every color
//  * shifts seamlessly across all 14 theme presets.
//  */
// export function HeroHorizonBackdrop({ className = '' }: { className?: string }) {
//   const uid = useId().replace(/:/g, '');
//   const sunGlowId = `hero-sun-${uid}`;
//   const skyFadeId = `hero-sky-${uid}`;
//   const cloudFarId = `hero-cloud-far-${uid}`;
//   const cloudNearId = `hero-cloud-near-${uid}`;
//   const wingId = `hero-wing-${uid}`;
//   const arcId = `hero-arc-${uid}`;

//   return (
//     <div
//       aria-hidden="true"
//       className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
//     >
//       {/* Atmospheric theme aura wash */}
//       <div
//         className="absolute inset-0"
//         style={{
//           background:
//             'radial-gradient(ellipse 68% 95% at 88% 28%, color-mix(in oklab, var(--token-semantic-colors-aura-warm) 55%, transparent) 0%, transparent 65%), radial-gradient(ellipse 55% 85% at 64% 18%, color-mix(in oklab, var(--token-semantic-colors-interaction-primary-default) 20%, transparent) 0%, transparent 70%)',
//         }}
//       />

//       {/* Horizon & Airplane Wing SVG */}
//       <svg
//         viewBox="0 0 640 240"
//         preserveAspectRatio="xMaxYMid slice"
//         className="absolute inset-y-0 right-0 h-full w-full sm:w-[78%] lg:w-[68%]"
//         style={{
//           maskImage: 'linear-gradient(to left, black 35%, transparent 98%)',
//           WebkitMaskImage: 'linear-gradient(to left, black 35%, transparent 98%)',
//         }}
//       >
//         <defs>
//           <radialGradient id={sunGlowId} cx="84%" cy="32%" r="48%">
//             <stop
//               offset="0%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0.45"
//             />
//             <stop
//               offset="45%"
//               stopColor="var(--token-semantic-colors-aura-warm)"
//               stopOpacity="0.55"
//             />
//             <stop
//               offset="100%"
//               stopColor="var(--token-semantic-colors-surface-background)"
//               stopOpacity="0"
//             />
//           </radialGradient>

//           <linearGradient id={skyFadeId} x1="0" y1="0" x2="1" y2="1">
//             <stop
//               offset="0%"
//               stopColor="var(--token-semantic-colors-aura-cool)"
//               stopOpacity="0"
//             />
//             <stop
//               offset="60%"
//               stopColor="var(--token-semantic-colors-aura-cool)"
//               stopOpacity="0.28"
//             />
//             <stop
//               offset="100%"
//               stopColor="var(--token-semantic-colors-aura-warm)"
//               stopOpacity="0.34"
//             />
//           </linearGradient>

//           <linearGradient id={cloudFarId} x1="0" y1="0" x2="0" y2="1">
//             <stop
//               offset="0%"
//               stopColor="var(--token-semantic-colors-surface-raised)"
//               stopOpacity="0.32"
//             />
//             <stop
//               offset="100%"
//               stopColor="var(--token-semantic-colors-surface-background)"
//               stopOpacity="0"
//             />
//           </linearGradient>

//           <linearGradient id={cloudNearId} x1="0" y1="0" x2="1" y2="1">
//             <stop
//               offset="0%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0.14"
//             />
//             <stop
//               offset="55%"
//               stopColor="var(--token-semantic-colors-surface-overlay)"
//               stopOpacity="0.42"
//             />
//             <stop
//               offset="100%"
//               stopColor="var(--token-semantic-colors-surface-background)"
//               stopOpacity="0.08"
//             />
//           </linearGradient>

//           <linearGradient id={wingId} x1="0" y1="0" x2="1" y2="1">
//             <stop
//               offset="0%"
//               stopColor="var(--token-semantic-colors-text-primary)"
//               stopOpacity="0.55"
//             />
//             <stop
//               offset="100%"
//               stopColor="var(--token-semantic-colors-text-secondary)"
//               stopOpacity="0.25"
//             />
//           </linearGradient>

//           <linearGradient id={arcId} x1="0" y1="0" x2="1" y2="0">
//             <stop
//               offset="0%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0"
//             />
//             <stop
//               offset="60%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0.6"
//             />
//             <stop
//               offset="100%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0.1"
//             />
//           </linearGradient>
//         </defs>

//         <rect width="640" height="240" fill={`url(#${skyFadeId})`} />
//         <circle cx="536" cy="76" r="145" fill={`url(#${sunGlowId})`} />
//         <circle
//           cx="536"
//           cy="76"
//           r="24"
//           fill="var(--token-semantic-colors-interaction-primary-default)"
//           fillOpacity="0.22"
//         />

//         {/* Subtle flight trail arc */}
//         <path
//           d="M 190 154 Q 360 56 540 78"
//           fill="none"
//           stroke={`url(#${arcId})`}
//           strokeWidth="1.5"
//           strokeDasharray="4 5"
//         />

//         {/* Distant cloud ridge */}
//         <path
//           d="M 140 190 Q 210 156 280 172 T 420 162 T 560 154 T 640 168 L 640 240 L 140 240 Z"
//           fill={`url(#${cloudFarId})`}
//         />

//         {/* Foreground cloud bank */}
//         <path
//           d="M 190 210 Q 270 176 348 192 T 498 180 T 640 190 L 640 240 L 190 240 Z"
//           fill={`url(#${cloudNearId})`}
//         />

//         {/* Stylized airplane wing silhouette */}
//         <path
//           d="M 386 78 L 402 74 L 424 128 L 640 172 L 640 198 L 414 140 Z"
//           fill={`url(#${wingId})`}
//         />
//         <path
//           d="M 398 76 L 424 128 L 640 172"
//           fill="none"
//           stroke="var(--token-semantic-colors-interaction-primary-default)"
//           strokeOpacity="0.5"
//           strokeWidth="1.25"
//         />
//       </svg>

//       {/* Bottom fade into canvas */}
//       <div
//         className="absolute inset-x-0 bottom-0 h-10"
//         style={{
//           background:
//             'linear-gradient(to top, var(--token-semantic-colors-surface-background) 0%, transparent 100%)',
//         }}
//       />
//     </div>
//   );
// }

// /**
//  * Glowing wireframe globe & orbital flight paths for the Hero Net Balance Card.
//  * Colored purely via semantic design tokens.
//  */
// export function BalanceGlobeArtwork({ className = '' }: { className?: string }) {
//   const uid = useId().replace(/:/g, '');
//   const globeGlowId = `globe-glow-${uid}`;
//   const globeSphereId = `globe-sphere-${uid}`;
//   const orbitGradId = `globe-orbit-${uid}`;

//   return (
//     <div
//       aria-hidden="true"
//       className={`pointer-events-none absolute right-0 top-0 bottom-0 w-44 sm:w-56 overflow-hidden select-none ${className}`}
//       style={{
//         maskImage: 'linear-gradient(to left, black 42%, transparent 100%)',
//         WebkitMaskImage: 'linear-gradient(to left, black 42%, transparent 100%)',
//       }}
//     >
//       <svg
//         viewBox="0 0 220 200"
//         className="h-full w-full"
//         preserveAspectRatio="xMaxYMid slice"
//       >
//         <defs>
//           <radialGradient id={globeGlowId} cx="72%" cy="52%" r="55%">
//             <stop
//               offset="0%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0.34"
//             />
//             <stop
//               offset="55%"
//               stopColor="var(--token-semantic-colors-aura-cool)"
//               stopOpacity="0.22"
//             />
//             <stop
//               offset="100%"
//               stopColor="var(--token-semantic-colors-surface-raised)"
//               stopOpacity="0"
//             />
//           </radialGradient>

//           <radialGradient id={globeSphereId} cx="40%" cy="35%" r="65%">
//             <stop
//               offset="0%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0.28"
//             />
//             <stop
//               offset="70%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0.08"
//             />
//             <stop
//               offset="100%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0.02"
//             />
//           </radialGradient>

//           <linearGradient id={orbitGradId} x1="0" y1="0" x2="1" y2="1">
//             <stop
//               offset="0%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0"
//             />
//             <stop
//               offset="55%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0.65"
//             />
//             <stop
//               offset="100%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0.15"
//             />
//           </linearGradient>
//         </defs>

//         {/* Ambient glow */}
//         <circle cx="158" cy="108" r="96" fill={`url(#${globeGlowId})`} />

//         {/* Orbital flight trails */}
//         <ellipse
//           cx="154"
//           cy="108"
//           rx="86"
//           ry="34"
//           transform="rotate(-24 154 108)"
//           fill="none"
//           stroke={`url(#${orbitGradId})`}
//           strokeWidth="1.2"
//         />
//         <ellipse
//           cx="154"
//           cy="108"
//           rx="74"
//           ry="28"
//           transform="rotate(18 154 108)"
//           fill="none"
//           stroke={`url(#${orbitGradId})`}
//           strokeWidth="1"
//           strokeDasharray="3 4"
//         />

//         {/* Globe sphere */}
//         <circle
//           cx="158"
//           cy="112"
//           r="58"
//           fill={`url(#${globeSphereId})`}
//           stroke="var(--token-semantic-colors-interaction-primary-default)"
//           strokeOpacity="0.45"
//           strokeWidth="1.25"
//         />

//         {/* Latitude & longitude wireframe */}
//         <ellipse
//           cx="158"
//           cy="112"
//           rx="26"
//           ry="58"
//           fill="none"
//           stroke="var(--token-semantic-colors-interaction-primary-default)"
//           strokeOpacity="0.24"
//           strokeWidth="1"
//         />
//         <ellipse
//           cx="158"
//           cy="112"
//           rx="44"
//           ry="58"
//           fill="none"
//           stroke="var(--token-semantic-colors-interaction-primary-default)"
//           strokeOpacity="0.18"
//           strokeWidth="1"
//         />
//         <line
//           x1="100"
//           y1="112"
//           x2="216"
//           y2="112"
//           stroke="var(--token-semantic-colors-interaction-primary-default)"
//           strokeOpacity="0.24"
//           strokeWidth="1"
//         />
//         <ellipse
//           cx="158"
//           cy="88"
//           rx="52"
//           ry="12"
//           fill="none"
//           stroke="var(--token-semantic-colors-interaction-primary-default)"
//           strokeOpacity="0.2"
//           strokeWidth="1"
//         />
//         <ellipse
//           cx="158"
//           cy="136"
//           rx="52"
//           ry="12"
//           fill="none"
//           stroke="var(--token-semantic-colors-interaction-primary-default)"
//           strokeOpacity="0.2"
//           strokeWidth="1"
//         />

//         {/* Stylized glowing continent nodes */}
//         <g fill="var(--token-semantic-colors-interaction-primary-default)" fillOpacity="0.5">
//           <circle cx="136" cy="96" r="2.2" />
//           <circle cx="145" cy="92" r="1.8" />
//           <circle cx="154" cy="99" r="2.5" />
//           <circle cx="164" cy="94" r="1.8" />
//           <circle cx="176" cy="102" r="2.2" />
//           <circle cx="148" cy="116" r="2" />
//           <circle cx="162" cy="122" r="2.4" />
//           <circle cx="172" cy="118" r="1.6" />
//           <circle cx="138" cy="126" r="1.7" />
//         </g>

//         {/* Small stylized airplane along upper orbital arc */}
//         <g transform="translate(102, 52) rotate(22)">
//           <path
//             d="M 10 0 L 12 7 L 19 10 L 19 12 L 12 11 L 12 16 L 15 18 L 15 19.5 L 10 18 L 5 19.5 L 5 18 L 8 16 L 8 11 L 1 12 L 1 10 L 8 7 Z"
//             fill="var(--token-semantic-colors-interaction-primary-default)"
//             fillOpacity="0.85"
//           />
//         </g>
//       </svg>
//     </div>
//   );
// }

// /**
//  * Subtle landmark skyline silhouette for the Explore Local promo banner.
//  * Uses design tokens so it blends into any theme.
//  */
// export function ExploreSkylineArtwork({ className = '' }: { className?: string }) {
//   const uid = useId().replace(/:/g, '');
//   const skylineGradId = `skyline-${uid}`;

//   return (
//     <div
//       aria-hidden="true"
//       className={`pointer-events-none absolute right-0 bottom-0 top-0 w-56 sm:w-72 overflow-hidden select-none ${className}`}
//       style={{
//         maskImage: 'linear-gradient(to left, black 45%, transparent 100%)',
//         WebkitMaskImage: 'linear-gradient(to left, black 45%, transparent 100%)',
//       }}
//     >
//       <svg
//         viewBox="0 0 280 96"
//         preserveAspectRatio="xMaxYMax slice"
//         className="h-full w-full"
//       >
//         <defs>
//           <linearGradient id={skylineGradId} x1="0" y1="0" x2="0" y2="1">
//             <stop
//               offset="0%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0.45"
//             />
//             <stop
//               offset="100%"
//               stopColor="var(--token-semantic-colors-interaction-primary-default)"
//               stopOpacity="0.08"
//             />
//           </linearGradient>
//         </defs>
//         <path
//           d="M 28 96 L 28 72 L 42 72 L 42 58 L 56 58 L 56 96 Z
//              M 64 96 L 64 64 L 74 52 L 84 64 L 84 96 Z
//              M 96 96 L 104 68 L 109 22 L 112 10 L 115 22 L 120 68 L 128 96 Z
//              M 136 96 L 136 66 Q 150 48 164 66 L 164 96 Z
//              M 172 96 L 172 52 L 188 52 L 188 96 Z
//              M 196 96 L 196 42 L 208 32 L 220 42 L 220 96 Z
//              M 228 96 L 228 60 L 252 60 L 252 96 Z"
//           fill={`url(#${skylineGradId})`}
//         />
//       </svg>
//     </div>
//   );
// }
