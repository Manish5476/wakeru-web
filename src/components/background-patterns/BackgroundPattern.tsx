'use client';

import React, { useId, useSyncExternalStore } from 'react';
import { useThemeStore } from '@/stores/theme.store';
import {
  DEFAULT_BACKGROUND_PATTERN,
  type BackgroundPatternStyle,
  type PatternDensity,
  type PatternPlacement,
  type PatternSurfaceVariant,
} from './PatternConfig';
import {
  createPatternDefIds,
  PatternDefinitions,
} from './PatternDefinitions';
import {
  getDensityMultiplier,
  PATTERN_CSS_VARS,
  PATTERN_VARIANT_SCALES,
} from './PatternTokens';

const emptySubscribe = () => () => {};

export interface BackgroundPatternProps {
  variant?: PatternSurfaceVariant;
  placement?: PatternPlacement;
  density?: PatternDensity;
  patternStyle?: BackgroundPatternStyle;
  forceVisible?: boolean;
  className?: string;
}

function resolveDefaultPlacement(variant: PatternSurfaceVariant): PatternPlacement {
  switch (variant) {
    case 'canvas':
      return 'full';
    case 'empty':
      return 'center';
    case 'header':
    case 'section':
      return 'corner-tr';
    case 'hero':
    case 'card':
    default:
      return 'corner-br';
  }
}

function getMaskStyle(
  variant: PatternSurfaceVariant,
  placement: PatternPlacement,
): React.CSSProperties {
  if (variant === 'canvas' || variant === 'empty' || placement === 'center' || placement === 'full') {
    return {};
  }
  if (placement === 'corner-tl') {
    return {
      maskImage: 'radial-gradient(ellipse 92% 95% at 10% 15%, black 34%, transparent 96%)',
      WebkitMaskImage:
        'radial-gradient(ellipse 92% 95% at 10% 15%, black 34%, transparent 96%)',
    };
  }
  if (placement === 'corner-tr') {
    return {
      maskImage: 'radial-gradient(ellipse 88% 92% at 92% 16%, black 32%, transparent 96%)',
      WebkitMaskImage:
        'radial-gradient(ellipse 88% 92% at 92% 16%, black 32%, transparent 96%)',
    };
  }
  return {
    maskImage: 'radial-gradient(ellipse 88% 94% at 90% 88%, black 36%, transparent 96%)',
    WebkitMaskImage:
      'radial-gradient(ellipse 88% 94% at 90% 88%, black 36%, transparent 96%)',
  };
}

export function BackgroundPattern({
  variant = 'card',
  placement,
  density = 'balanced',
  patternStyle,
  forceVisible = false,
  className = '',
}: BackgroundPatternProps) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const storedPattern = useThemeStore((s) => s.backgroundPattern);
  const uid = useId();
  const ids = createPatternDefIds(uid);

  const activePattern = storedPattern ?? DEFAULT_BACKGROUND_PATTERN;
  const shouldRender = forceVisible || (isHydrated && activePattern.enabled);

  if (!shouldRender) {
    return null;
  }

  const activeStyle = patternStyle ?? activePattern.style;
  if (activeStyle !== 'geometric-orbit') {
    return null;
  }

  const resolvedPlacement = placement ?? resolveDefaultPlacement(variant);
  const baseScale = PATTERN_VARIANT_SCALES[variant];
  const mult = getDensityMultiplier(density);
  const ringOpacity = Number((baseScale.ringFill * mult).toFixed(3));
  const strokeOpacity = Number((baseScale.stroke * mult).toFixed(3));
  const dashedOpacity = Number((baseScale.dashedOrbit * mult).toFixed(3));
  const nodeOpacity = Number((baseScale.nodes * mult).toFixed(3));
  const backdropOpacity = Number((baseScale.backdrop * mult).toFixed(3));

  if (variant === 'canvas') {
    return (
      <div
        aria-hidden="true"
        data-pattern-variant="canvas"
        data-pattern-style={activeStyle}
        className={`wakeru-pattern-layer pointer-events-none select-none overflow-hidden ${className}`}
      >
        <div
          className="wakeru-pattern-grid absolute inset-0"
          style={{ opacity: backdropOpacity }}
        />
        <div
          className="absolute inset-0"
          style={{
            opacity: backdropOpacity,
            backgroundImage: [
              `radial-gradient(ellipse 56% 42% at 88% 8%, ${PATTERN_CSS_VARS.glowPrimary} 0%, transparent 70%)`,
              `radial-gradient(ellipse 52% 46% at 10% 84%, ${PATTERN_CSS_VARS.glowSecondary} 0%, transparent 72%)`,
            ].join(', '),
          }}
        />
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
        >
          <PatternDefinitions ids={ids} />

          {/* Upper-right geometric orbital constellation */}
          <g transform="translate(1245 145)">
            <circle
              r="210"
              fill={`url(#${ids.ambientGlowId})`}
              opacity={backdropOpacity}
            />
            <circle
              r="168"
              fill="none"
              stroke={`url(#${ids.orbitStrokeId})`}
              strokeWidth="1.2"
              strokeDasharray="5 8"
              opacity={dashedOpacity}
            />
            <circle
              r="118"
              fill={`url(#${ids.midRadialId})`}
              opacity={ringOpacity}
            />
            <circle
              r="70"
              fill={`url(#${ids.coreRadialId})`}
              opacity={ringOpacity}
            />
            <g className="hidden sm:inline" opacity={strokeOpacity}>
              <ellipse
                rx="196"
                ry="62"
                transform="rotate(-24)"
                fill="none"
                stroke={`url(#${ids.orbitStrokeId})`}
                strokeWidth="1.1"
              />
              <line
                x1="-210"
                y1="0"
                x2="170"
                y2="0"
                stroke={`url(#${ids.rayStrokeId})`}
                strokeWidth="1"
              />
              <line
                x1="-120"
                y1="-120"
                x2="120"
                y2="120"
                stroke={`url(#${ids.rayStrokeId})`}
                strokeWidth="1"
              />
            </g>
            <circle
              cx="-119"
              cy="118"
              r="4.2"
              fill={PATTERN_CSS_VARS.dotPrimary}
              opacity={nodeOpacity}
            />
            <circle
              cx="-166"
              cy="-24"
              r="3"
              fill={PATTERN_CSS_VARS.dotSecondary}
              opacity={nodeOpacity}
            />
            <circle
              cx="-210"
              cy="0"
              r="2.8"
              fill={PATTERN_CSS_VARS.dotPrimary}
              opacity={nodeOpacity}
            />
          </g>

          {/* Bottom-left soft concentric curves + perched orbital dots */}
          <g transform="translate(130 790)" className="hidden md:inline">
            <circle
              r="240"
              fill={`url(#${ids.midRadialId})`}
              opacity={ringOpacity * 0.72}
            />
            <circle
              r="182"
              fill="none"
              stroke={`url(#${ids.orbitStrokeId})`}
              strokeWidth="1.2"
              strokeDasharray="6 9"
              opacity={dashedOpacity}
            />
            <circle
              r="128"
              fill={`url(#${ids.coreRadialId})`}
              opacity={ringOpacity * 0.8}
            />
            <circle
              cx="148"
              cy="-106"
              r="4"
              fill={PATTERN_CSS_VARS.dotPrimary}
              opacity={nodeOpacity}
            />
            <circle
              cx="84"
              cy="-162"
              r="2.6"
              fill={PATTERN_CSS_VARS.dotSecondary}
              opacity={nodeOpacity}
            />
          </g>
        </svg>
      </div>
    );
  }

  if (variant === 'empty') {
    return (
      <div
        aria-hidden="true"
        data-pattern-variant="empty"
        data-pattern-style={activeStyle}
        className={`wakeru-pattern-layer pointer-events-none select-none overflow-hidden ${className}`}
      >
        <svg
          viewBox="0 0 360 220"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <PatternDefinitions ids={ids} />
          <g transform="translate(180 96)">
            <circle r="102" fill={`url(#${ids.ambientGlowId})`} opacity={backdropOpacity} />
            <circle
              r="78"
              fill="none"
              stroke={`url(#${ids.orbitStrokeId})`}
              strokeWidth="1.2"
              strokeDasharray="4 6"
              opacity={dashedOpacity}
            />
            <circle r="54" fill={`url(#${ids.coreRadialId})`} opacity={ringOpacity} />
            <ellipse
              rx="92"
              ry="32"
              transform="rotate(-14)"
              fill="none"
              stroke={PATTERN_CSS_VARS.strokeHairline}
              strokeWidth="1"
              opacity={strokeOpacity}
            />
            <line
              x1="-124"
              y1="0"
              x2="124"
              y2="0"
              stroke={`url(#${ids.rayStrokeId})`}
              strokeWidth="1"
              opacity={strokeOpacity * 0.7}
            />
            <circle cx="-67" cy="-40" r="3.4" fill={PATTERN_CSS_VARS.dotPrimary} opacity={nodeOpacity} />
            <circle cx="72" cy="28" r="2.8" fill={PATTERN_CSS_VARS.dotSecondary} opacity={nodeOpacity} />
            <circle cx="94" cy="-16" r="2.2" fill={PATTERN_CSS_VARS.dotPrimary} opacity={nodeOpacity} />
          </g>
        </svg>
      </div>
    );
  }

  // Corner & wide surface geometry (hero, card, header, section)
  const isTopPlacement =
    resolvedPlacement === 'corner-tr' || resolvedPlacement === 'corner-tl';
  const isLeftPlacement = resolvedPlacement === 'corner-tl';
  const cx = isLeftPlacement ? 56 : 364;
  const cy = isTopPlacement ? 28 : variant === 'hero' ? 174 : 186;
  const dirX = isLeftPlacement ? 1 : -1;
  const dirY = isTopPlacement ? 1 : -1;

  return (
    <div
      aria-hidden="true"
      data-pattern-variant={variant}
      data-pattern-placement={resolvedPlacement}
      data-pattern-style={activeStyle}
      className={`wakeru-pattern-layer pointer-events-none select-none overflow-hidden ${className}`}
      style={getMaskStyle(variant, resolvedPlacement)}
    >
      <svg
        viewBox="0 0 420 220"
        preserveAspectRatio="xMaxYMax slice"
        className="h-full w-full"
      >
        <PatternDefinitions ids={ids} />

        {/* Ambient radial mint/aqua glow */}
        <circle
          cx={cx}
          cy={cy}
          r={variant === 'hero' ? 210 : 185}
          fill={`url(#${ids.ambientGlowId})`}
          opacity={backdropOpacity}
        />

        {/* Layered concentric circular fields (Image 1 corner signature) */}
        <circle
          cx={cx}
          cy={cy}
          r={variant === 'header' || variant === 'section' ? 128 : 148}
          fill={`url(#${ids.midRadialId})`}
          opacity={ringOpacity}
        />
        <circle
          cx={cx}
          cy={cy}
          r={variant === 'header' || variant === 'section' ? 92 : 108}
          fill={`url(#${ids.coreRadialId})`}
          opacity={ringOpacity}
        />
        <circle
          cx={cx}
          cy={cy}
          r={variant === 'header' || variant === 'section' ? 56 : 68}
          fill={`url(#${ids.coreRadialId})`}
          opacity={ringOpacity}
        />

        {/* Dotted orbital path + hairline rings (Image 1 + Image 2 harmony) */}
        <circle
          cx={cx}
          cy={cy}
          r={variant === 'header' || variant === 'section' ? 112 : 132}
          fill="none"
          stroke={`url(#${ids.orbitStrokeId})`}
          strokeWidth="1.5"
          strokeDasharray="5 7"
          opacity={dashedOpacity}
        />
        <circle
          cx={cx}
          cy={cy}
          r={variant === 'header' || variant === 'section' ? 76 : 90}
          fill="none"
          stroke={PATTERN_CSS_VARS.strokeHairline}
          strokeWidth="1"
          opacity={strokeOpacity * 0.75}
        />

        {/* Angled orbital curve + radiating fine geometric axis (Hero & Section detail) */}
        {variant === 'hero' || variant === 'section' ? (
          <g className="hidden sm:inline" opacity={strokeOpacity}>
            <ellipse
              cx={cx}
              cy={cy}
              rx="172"
              ry="58"
              transform={`rotate(${isLeftPlacement ? 22 : -22} ${cx} ${cy})`}
              fill="none"
              stroke={`url(#${ids.orbitStrokeId})`}
              strokeWidth="1.1"
            />
            <line
              x1={cx}
              y1={cy}
              x2={cx + dirX * 190}
              y2={cy + dirY * 68}
              stroke={`url(#${ids.rayStrokeId})`}
              strokeWidth="1"
            />
            <line
              x1={cx}
              y1={cy}
              x2={cx + dirX * 124}
              y2={cy + dirY * 144}
              stroke={`url(#${ids.rayStrokeId})`}
              strokeWidth="1"
            />
          </g>
        ) : null}

        {/* Small geometric perched dot accents along orbital arc */}
        <circle
          cx={cx + dirX * (variant === 'header' || variant === 'section' ? 96 : 114)}
          cy={cy + dirY * (variant === 'header' || variant === 'section' ? 58 : 66)}
          r={variant === 'hero' ? 4.4 : 3.8}
          fill={PATTERN_CSS_VARS.dotPrimary}
          opacity={nodeOpacity}
        />
        <circle
          cx={cx + dirX * 48}
          cy={cy + dirY * (variant === 'header' || variant === 'section' ? 100 : 122)}
          r="2.6"
          fill={PATTERN_CSS_VARS.dotSecondary}
          opacity={nodeOpacity}
        />
        {variant === 'hero' ? (
          <circle
            cx={cx + dirX * 166}
            cy={cy + dirY * 32}
            r="3"
            fill={PATTERN_CSS_VARS.dotPrimary}
            opacity={nodeOpacity * 0.85}
          />
        ) : null}
      </svg>
    </div>
  );
}

export default BackgroundPattern;
