export type BackgroundPatternStyle = 'geometric-orbit';

export type PatternSurfaceVariant =
  | 'canvas'
  | 'hero'
  | 'card'
  | 'empty'
  | 'header'
  | 'section';

export type PatternPlacement =
  | 'corner-br'
  | 'corner-tr'
  | 'corner-tl'
  | 'center'
  | 'full';

export type PatternDensity = 'subtle' | 'balanced';

export interface BackgroundPatternPreferences {
  enabled: boolean;
  style: BackgroundPatternStyle;
}

export interface PatternStyleDefinition {
  id: BackgroundPatternStyle;
  name: string;
  description: string;
  accentSummary: string;
}

export const DEFAULT_BACKGROUND_PATTERN: BackgroundPatternPreferences = {
  enabled: false,
  style: 'geometric-orbit',
};

export const BACKGROUND_PATTERN_STYLES: Record<
  BackgroundPatternStyle,
  PatternStyleDefinition
> = {
  'geometric-orbit': {
    id: 'geometric-orbit',
    name: 'Geometric Orbit',
    description:
      'Translucent concentric circles, dotted orbital arcs, subtle curved lines, and soft mint-aqua highlights.',
    accentSummary: 'Concentric rings · Dotted orbits · Geometric nodes',
  },
};

export function isValidPatternStyle(
  value: unknown,
): value is BackgroundPatternStyle {
  return value === 'geometric-orbit';
}

export function normalizeBackgroundPattern(
  raw?: Partial<BackgroundPatternPreferences> | Record<string, unknown> | null,
): BackgroundPatternPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_BACKGROUND_PATTERN };
  }

  const candidate = raw as Partial<BackgroundPatternPreferences>;
  return {
    enabled: Boolean(candidate.enabled),
    style: isValidPatternStyle(candidate.style)
      ? candidate.style
      : DEFAULT_BACKGROUND_PATTERN.style,
  };
}
