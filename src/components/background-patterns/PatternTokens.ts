import type { TokenName } from '@/design-system/tokens/generated';
import type { PatternDensity, PatternSurfaceVariant } from './PatternConfig';

export const PATTERN_DESIGN_TOKENS: {
  primary: TokenName;
  secondary: TokenName;
} = {
  primary: '--token-semantic-colors-pattern-primary',
  secondary: '--token-semantic-colors-pattern-secondary',
};

export const PATTERN_CSS_VARS = {
  primaryAccent: `var(${PATTERN_DESIGN_TOKENS.primary})`,
  secondaryAccent: `var(${PATTERN_DESIGN_TOKENS.secondary})`,
  glowPrimary: 'var(--pattern-glow-primary)',
  glowSecondary: 'var(--pattern-glow-secondary)',
  fillCore: 'var(--pattern-fill-core)',
  fillMid: 'var(--pattern-fill-mid)',
  fillOuter: 'var(--pattern-fill-outer)',
  strokeSolid: 'var(--pattern-stroke-solid)',
  strokeDashed: 'var(--pattern-stroke-dashed)',
  strokeHairline: 'var(--pattern-stroke-hairline)',
  dotPrimary: 'var(--pattern-dot-primary)',
  dotSecondary: 'var(--pattern-dot-secondary)',
  gridDot: 'var(--pattern-grid-dot)',
} as const;

export interface PatternVariantOpacityScale {
  backdrop: number;
  ringFill: number;
  stroke: number;
  dashedOrbit: number;
  nodes: number;
}

export const PATTERN_VARIANT_SCALES: Record<
  PatternSurfaceVariant,
  PatternVariantOpacityScale
> = {
  canvas: {
    backdrop: 0.9,
    ringFill: 0.72,
    stroke: 0.75,
    dashedOrbit: 0.8,
    nodes: 0.82,
  },
  hero: {
    backdrop: 1,
    ringFill: 0.95,
    stroke: 0.95,
    dashedOrbit: 1,
    nodes: 1,
  },
  card: {
    backdrop: 0.84,
    ringFill: 0.76,
    stroke: 0.82,
    dashedOrbit: 0.88,
    nodes: 0.9,
  },
  header: {
    backdrop: 0.75,
    ringFill: 0.68,
    stroke: 0.78,
    dashedOrbit: 0.82,
    nodes: 0.85,
  },
  section: {
    backdrop: 0.82,
    ringFill: 0.78,
    stroke: 0.82,
    dashedOrbit: 0.85,
    nodes: 0.85,
  },
  empty: {
    backdrop: 0.85,
    ringFill: 0.7,
    stroke: 0.82,
    dashedOrbit: 0.92,
    nodes: 0.9,
  },
};

export function getDensityMultiplier(density: PatternDensity): number {
  switch (density) {
    case 'minimal':
      return 0.42;
    case 'subtle':
      return 0.68;
    case 'balanced':
      return 1;
  }
}

export function resolvePatternOpacities(
  variant: PatternSurfaceVariant,
  density: PatternDensity,
): PatternVariantOpacityScale {
  const base = PATTERN_VARIANT_SCALES[variant];
  const mult = getDensityMultiplier(density);
  const scale = (n: number) => Number((n * mult).toFixed(3));
  return {
    backdrop: scale(base.backdrop),
    ringFill: scale(base.ringFill),
    stroke: scale(base.stroke),
    dashedOrbit: scale(base.dashedOrbit),
    nodes: scale(base.nodes),
  };
}

// import type { TokenName } from '@/design-system/tokens/generated';
// import type { PatternDensity, PatternSurfaceVariant } from './PatternConfig';

// export const PATTERN_DESIGN_TOKENS: {
//   primary: TokenName;
//   secondary: TokenName;
// } = {
//   primary: '--token-semantic-colors-pattern-primary',
//   secondary: '--token-semantic-colors-pattern-secondary',
// };

// export const PATTERN_CSS_VARS = {
//   primaryAccent: `var(${PATTERN_DESIGN_TOKENS.primary})`,
//   secondaryAccent: `var(${PATTERN_DESIGN_TOKENS.secondary})`,
//   glowPrimary: 'var(--pattern-glow-primary)',
//   glowSecondary: 'var(--pattern-glow-secondary)',
//   fillCore: 'var(--pattern-fill-core)',
//   fillMid: 'var(--pattern-fill-mid)',
//   fillOuter: 'var(--pattern-fill-outer)',
//   strokeSolid: 'var(--pattern-stroke-solid)',
//   strokeDashed: 'var(--pattern-stroke-dashed)',
//   strokeHairline: 'var(--pattern-stroke-hairline)',
//   dotPrimary: 'var(--pattern-dot-primary)',
//   dotSecondary: 'var(--pattern-dot-secondary)',
//   gridDot: 'var(--pattern-grid-dot)',
// } as const;

// export interface PatternVariantOpacityScale {
//   backdrop: number;
//   ringFill: number;
//   stroke: number;
//   dashedOrbit: number;
//   nodes: number;
// }

// export const PATTERN_VARIANT_SCALES: Record<
//   PatternSurfaceVariant,
//   PatternVariantOpacityScale
// > = {
//   canvas: {
//     backdrop: 0.9,
//     ringFill: 0.72,
//     stroke: 0.75,
//     dashedOrbit: 0.8,
//     nodes: 0.82,
//   },
//   hero: {
//     backdrop: 1,
//     ringFill: 0.95,
//     stroke: 0.95,
//     dashedOrbit: 1,
//     nodes: 1,
//   },
//   card: {
//     backdrop: 0.92,
//     ringFill: 0.9,
//     stroke: 0.85,
//     dashedOrbit: 0.95,
//     nodes: 0.95,
//   },
//   header: {
//     backdrop: 0.8,
//     ringFill: 0.78,
//     stroke: 0.82,
//     dashedOrbit: 0.85,
//     nodes: 0.88,
//   },
//   section: {
//     backdrop: 0.82,
//     ringFill: 0.78,
//     stroke: 0.82,
//     dashedOrbit: 0.85,
//     nodes: 0.85,
//   },
//   empty: {
//     backdrop: 0.85,
//     ringFill: 0.7,
//     stroke: 0.82,
//     dashedOrbit: 0.92,
//     nodes: 0.9,
//   },
// };

// export function getDensityMultiplier(density: PatternDensity): number {
//   switch (density) {
//     case 'minimal':
//       return 0.42;
//     case 'subtle':
//       return 0.68;
//     case 'balanced':
//       return 1;
//   }
// }
