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

function getPreserveAspectRatio(placement: PatternPlacement): string {
  switch (placement) {
    case 'corner-tr':
      return 'xMaxYMin slice';
    case 'corner-tl':
      return 'xMinYMin slice';
    case 'corner-br':
      return 'xMaxYMax slice';
    case 'center':
    case 'full':
    default:
      return 'xMidYMid slice';
  }
}

function getPatternAnchor(
  variant: PatternSurfaceVariant,
  placement: PatternPlacement,
) {
  if (variant === 'canvas') {
    return { cx: 1245, cy: 145, dirX: -1, dirY: 1, centered: false };
  }
  if (variant === 'empty' || placement === 'center') {
    return { cx: 180, cy: 110, dirX: 1, dirY: 1, centered: true };
  }

  const isTopPlacement =
    placement === 'corner-tr' || placement === 'corner-tl';
  const isLeftPlacement = placement === 'corner-tl';
  return {
    cx: isLeftPlacement ? 56 : 364,
    cy: isTopPlacement ? 28 : variant === 'hero' ? 174 : 186,
    dirX: isLeftPlacement ? 1 : -1,
    dirY: isTopPlacement ? 1 : -1,
    centered: false,
  };
}

function getPatternViewBox(variant: PatternSurfaceVariant): string {
  if (variant === 'canvas') return '0 0 1440 900';
  if (variant === 'empty') return '0 0 360 220';
  return '0 0 420 220';
}

export const BackgroundPattern = React.memo(function BackgroundPattern({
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
  const resolvedPlacement = placement ?? resolveDefaultPlacement(variant);
  const baseScale = PATTERN_VARIANT_SCALES[variant];
  const mult = getDensityMultiplier(density);
  const ringOpacity = Number((baseScale.ringFill * mult).toFixed(3));
  const strokeOpacity = Number((baseScale.stroke * mult).toFixed(3));
  const dashedOpacity = Number((baseScale.dashedOrbit * mult).toFixed(3));
  const nodeOpacity = Number((baseScale.nodes * mult).toFixed(3));
  const backdropOpacity = Number((baseScale.backdrop * mult).toFixed(3));
  const anchor = getPatternAnchor(variant, resolvedPlacement);

  if (activeStyle === 'architectural-grid') {
    const gridOffsets = Array.from({ length: 7 }, (_, index) => index * 24);
    const lineOpacity = Number((strokeOpacity * 0.42).toFixed(3));
    const viewBox = getPatternViewBox(variant);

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
          viewBox={viewBox}
          preserveAspectRatio={getPreserveAspectRatio(resolvedPlacement)}
          className="h-full w-full"
        >
          <g
            stroke={PATTERN_CSS_VARS.strokeHairline}
            strokeWidth="1"
            opacity={lineOpacity}
          >
            {gridOffsets.map((offset) => (
              <React.Fragment key={offset}>
                <line
                  x1={anchor.cx + anchor.dirX * offset}
                  y1={anchor.cy}
                  x2={anchor.cx + anchor.dirX * offset}
                  y2={anchor.cy + anchor.dirY * 144}
                />
                <line
                  x1={anchor.cx}
                  y1={anchor.cy + anchor.dirY * offset}
                  x2={anchor.cx + anchor.dirX * 144}
                  y2={anchor.cy + anchor.dirY * offset}
                />
              </React.Fragment>
            ))}
          </g>
          <path
            d={`M ${anchor.cx} ${anchor.cy + anchor.dirY * 170} C ${anchor.cx + anchor.dirX * 54} ${anchor.cy + anchor.dirY * 106}, ${anchor.cx + anchor.dirX * 106} ${anchor.cy + anchor.dirY * 54}, ${anchor.cx + anchor.dirX * 170} ${anchor.cy}`}
            fill="none"
            stroke={PATTERN_CSS_VARS.strokeSolid}
            strokeWidth="1"
            opacity={strokeOpacity}
          />
          {[48, 96].map((offset) => (
            <path
              key={offset}
              d={`M ${anchor.cx + anchor.dirX * offset} ${anchor.cy + anchor.dirY * 6} h ${anchor.dirX * 8} m ${anchor.dirX * -8} 0 v ${anchor.dirY * 8}`}
              fill="none"
              stroke={PATTERN_CSS_VARS.strokeDashed}
              strokeWidth="1"
              opacity={lineOpacity}
            />
          ))}
          <circle
            cx={anchor.cx + anchor.dirX * 144}
            cy={anchor.cy + anchor.dirY * 144}
            r="2"
            fill={PATTERN_CSS_VARS.dotPrimary}
            opacity={nodeOpacity}
          />
        </svg>
      </div>
    );
  }

  if (activeStyle === 'route-arcs') {
    const viewBox = getPatternViewBox(variant);
    const routeA = anchor.centered
      ? `M ${anchor.cx - 144} ${anchor.cy + 46} C ${anchor.cx - 70} ${anchor.cy - 74}, ${anchor.cx + 28} ${anchor.cy + 82}, ${anchor.cx + 146} ${anchor.cy - 52}`
      : `M ${anchor.cx} ${anchor.cy + anchor.dirY * 160} C ${anchor.cx + anchor.dirX * 70} ${anchor.cy + anchor.dirY * 70}, ${anchor.cx + anchor.dirX * 116} ${anchor.cy + anchor.dirY * 118}, ${anchor.cx + anchor.dirX * 196} ${anchor.cy + anchor.dirY * 24}`;
    const routeB = anchor.centered
      ? `M ${anchor.cx - 148} ${anchor.cy - 38} C ${anchor.cx - 34} ${anchor.cy + 72}, ${anchor.cx + 46} ${anchor.cy - 88}, ${anchor.cx + 146} ${anchor.cy + 40}`
      : `M ${anchor.cx + anchor.dirX * 18} ${anchor.cy + anchor.dirY * 184} C ${anchor.cx + anchor.dirX * 96} ${anchor.cy + anchor.dirY * 108}, ${anchor.cx + anchor.dirX * 126} ${anchor.cy + anchor.dirY * 60}, ${anchor.cx + anchor.dirX * 184} ${anchor.cy + anchor.dirY * 6}`;
    const waypointPoints = anchor.centered
      ? [
          [anchor.cx - 144, anchor.cy + 46],
          [anchor.cx + 28, anchor.cy + 82],
          [anchor.cx + 146, anchor.cy - 52],
          [anchor.cx - 34, anchor.cy + 72],
          [anchor.cx + 146, anchor.cy + 40],
        ]
      : [
          [anchor.cx, anchor.cy + anchor.dirY * 160],
          [anchor.cx + anchor.dirX * 116, anchor.cy + anchor.dirY * 118],
          [anchor.cx + anchor.dirX * 196, anchor.cy + anchor.dirY * 24],
          [anchor.cx + anchor.dirX * 126, anchor.cy + anchor.dirY * 60],
        ];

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
          viewBox={viewBox}
          preserveAspectRatio={getPreserveAspectRatio(resolvedPlacement)}
          className="h-full w-full"
        >
          <path
            d={routeA}
            fill="none"
            stroke={PATTERN_CSS_VARS.strokeSolid}
            strokeWidth="1.2"
            opacity={strokeOpacity}
          />
          <path
            d={routeB}
            fill="none"
            stroke={PATTERN_CSS_VARS.strokeDashed}
            strokeWidth="1"
            strokeDasharray="5 7"
            opacity={dashedOpacity}
          />
          {waypointPoints.map(([cx, cy], index) => (
            <g key={`${cx}-${cy}-${index}`} opacity={nodeOpacity}>
              <circle
                cx={cx}
                cy={cy}
                r={index === 1 ? 5 : 4}
                fill="none"
                stroke={PATTERN_CSS_VARS.strokeHairline}
                strokeWidth="1"
              />
              {index === 1 ? (
                <circle
                  cx={cx}
                  cy={cy}
                  r="1.4"
                  fill={PATTERN_CSS_VARS.dotPrimary}
                />
              ) : null}
            </g>
          ))}
        </svg>
      </div>
    );
  }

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
          preserveAspectRatio={getPreserveAspectRatio(resolvedPlacement)}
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
              cx="12"
              cy="-8"
              r="168"
              fill="none"
              stroke={`url(#${ids.orbitStrokeId})`}
              strokeWidth="1.2"
              strokeDasharray="5 8"
              opacity={dashedOpacity}
            />
            <circle
              cx="-5"
              cy="6"
              r="118"
              fill={`url(#${ids.midRadialId})`}
              opacity={ringOpacity}
            />
            <circle
              cx="4"
              cy="2"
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
              r="4"
              fill="none"
              stroke={PATTERN_CSS_VARS.strokeHairline}
              strokeWidth="1"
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
              cx="7"
              cy="-5"
              r="240"
              fill={`url(#${ids.midRadialId})`}
              opacity={ringOpacity * 0.72}
            />
            <circle
              cx="-10"
              cy="6"
              r="182"
              fill="none"
              stroke={`url(#${ids.orbitStrokeId})`}
              strokeWidth="1.2"
              strokeDasharray="6 9"
              opacity={dashedOpacity}
            />
            <circle
              cx="3"
              cy="-8"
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
              r="4"
              fill="none"
              stroke={PATTERN_CSS_VARS.strokeHairline}
              strokeWidth="1"
              opacity={nodeOpacity}
            />
            <path
              d="M 28 -168 h 8 m -4 -4 v 8"
              fill="none"
              stroke={PATTERN_CSS_VARS.strokeSolid}
              strokeWidth="1"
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
          preserveAspectRatio={getPreserveAspectRatio(resolvedPlacement)}
          className="h-full w-full"
        >
          <PatternDefinitions ids={ids} />
          <g transform="translate(180 96)">
            <circle r="102" fill={`url(#${ids.ambientGlowId})`} opacity={backdropOpacity} />
            <circle
              cx="6"
              cy="-4"
              r="78"
              fill="none"
              stroke={`url(#${ids.orbitStrokeId})`}
              strokeWidth="1.2"
              strokeDasharray="4 6"
              opacity={dashedOpacity}
            />
            <circle
              cx="-4"
              cy="5"
              r="54"
              fill={`url(#${ids.coreRadialId})`}
              opacity={ringOpacity}
            />
            <ellipse
              cx="4"
              cy="-6"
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
            <circle
              cx="72"
              cy="28"
              r="4"
              fill="none"
              stroke={PATTERN_CSS_VARS.strokeHairline}
              strokeWidth="1"
              opacity={nodeOpacity}
            />
            <circle cx="94" cy="-16" r="2.2" fill={PATTERN_CSS_VARS.dotPrimary} opacity={nodeOpacity} />
            <path
              d="M -104 46 h 8 m -4 -4 v 8"
              fill="none"
              stroke={PATTERN_CSS_VARS.strokeSolid}
              strokeWidth="1"
              opacity={nodeOpacity}
            />
          </g>
        </svg>
      </div>
    );
  }

  const { cx, cy, dirX, dirY } = anchor;
  const isLeftPlacement = resolvedPlacement === 'corner-tl';
  const isMinimalSurface = variant === 'header' || variant === 'card';
  const isCompactSurface = variant === 'header' || variant === 'section';
  const orbitCx = cx + dirX * 12;
  const orbitCy = cy + dirY * 8;
  const hairlineCx = cx - dirX * 9;
  const hairlineCy = cy + dirY * 11;
  const orbitRadius = isCompactSurface ? 112 : 132;
  const hairlineRadius = isCompactSurface ? 76 : 90;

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
        preserveAspectRatio={getPreserveAspectRatio(resolvedPlacement)}
        className="h-full w-full"
      >
        <PatternDefinitions ids={ids} />

        <circle
          cx={cx}
          cy={cy}
          r={variant === 'hero' ? 210 : 185}
          fill={`url(#${ids.ambientGlowId})`}
          opacity={isMinimalSurface ? backdropOpacity * 0.42 : backdropOpacity}
        />

        {isMinimalSurface ? (
          <circle
            cx={cx + dirX * 4}
            cy={cy + dirY * 5}
            r="46"
            fill={`url(#${ids.midRadialId})`}
            opacity={ringOpacity * 0.36}
          />
        ) : (
          <>
            <circle
              cx={cx + dirX * 4}
              cy={cy + dirY * 5}
              r={isCompactSurface ? 128 : 148}
              fill={`url(#${ids.midRadialId})`}
              opacity={ringOpacity}
            />
            <circle
              cx={cx - dirX * 3}
              cy={cy + dirY * 4}
              r={isCompactSurface ? 92 : 108}
              fill={`url(#${ids.coreRadialId})`}
              opacity={ringOpacity}
            />
            <circle
              cx={cx}
              cy={cy}
              r={isCompactSurface ? 56 : 68}
              fill={`url(#${ids.coreRadialId})`}
              opacity={ringOpacity}
            />
          </>
        )}

        <circle
          cx={orbitCx}
          cy={orbitCy}
          r={orbitRadius}
          fill="none"
          stroke={`url(#${ids.orbitStrokeId})`}
          strokeWidth="1"
          strokeDasharray={isMinimalSurface ? '3 7' : '5 7'}
          opacity={dashedOpacity}
        />
        <circle
          cx={hairlineCx}
          cy={hairlineCy}
          r={hairlineRadius}
          fill="none"
          stroke={PATTERN_CSS_VARS.strokeHairline}
          strokeWidth="1"
          opacity={strokeOpacity * 0.75}
        />
        {isMinimalSurface ? (
          <>
            <path
              d={`M ${cx + dirX * 34} ${cy + dirY * 104} C ${cx + dirX * 66} ${cy + dirY * 78}, ${cx + dirX * 82} ${cy + dirY * 62}, ${cx + dirX * 108} ${cy + dirY * 34}`}
              fill="none"
              stroke={PATTERN_CSS_VARS.strokeDashed}
              strokeWidth="1"
              strokeDasharray="3 5"
              opacity={dashedOpacity}
            />
            <circle
              cx={cx + dirX * 96}
              cy={cy + dirY * 58}
              r="4.5"
              fill="none"
              stroke={PATTERN_CSS_VARS.strokeHairline}
              strokeWidth="1"
              opacity={nodeOpacity}
            />
            <path
              d={`M ${cx + dirX * 144} ${cy + dirY * 96} h ${dirX * 8} m ${dirX * -4} ${dirY * -4} v ${dirY * 8}`}
              fill="none"
              stroke={PATTERN_CSS_VARS.strokeSolid}
              strokeWidth="1"
              opacity={nodeOpacity}
            />
          </>
        ) : null}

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

        <circle
          cx={cx + dirX * (isCompactSurface ? 96 : 114)}
          cy={cy + dirY * (isCompactSurface ? 58 : 66)}
          r={variant === 'hero' ? 4.4 : 3.8}
          fill={PATTERN_CSS_VARS.dotPrimary}
          opacity={nodeOpacity}
        />
        {isMinimalSurface ? (
          <circle
            cx={cx + dirX * 48}
            cy={cy + dirY * 100}
            r="3.2"
            fill="none"
            stroke={PATTERN_CSS_VARS.strokeHairline}
            strokeWidth="1"
            opacity={nodeOpacity}
          />
        ) : (
          <circle
            cx={cx + dirX * 48}
            cy={cy + dirY * (isCompactSurface ? 100 : 122)}
            r="2.6"
            fill={PATTERN_CSS_VARS.dotSecondary}
            opacity={nodeOpacity}
          />
        )}
        {isMinimalSurface ? (
          <path
            d={`M ${cx + dirX * 126} ${cy + dirY * 142} h ${dirX * 8} m ${dirX * -4} ${dirY * -4} v ${dirY * 8}`}
            fill="none"
            stroke={PATTERN_CSS_VARS.strokeHairline}
            strokeWidth="1"
            opacity={nodeOpacity * 0.82}
          />
        ) : null}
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
});

BackgroundPattern.displayName = 'BackgroundPattern';

export default BackgroundPattern;
