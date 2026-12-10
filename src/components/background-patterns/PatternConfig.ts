export type BackgroundPatternStyle =
  | 'geometric-orbit'
  | 'architectural-grid'
  | 'route-arcs';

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

export type PatternDensity = 'minimal' | 'subtle' | 'balanced';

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
      'Offset orbit rings, segmented arcs, hollow nodes, and precise crosshair details.',
    accentSummary: 'Offset rings · Dotted orbits · Crosshair nodes',
  },
  'architectural-grid': {
    id: 'architectural-grid',
    name: 'Architectural Grid',
    description:
      'A crisp drafting grid with a fading arc, viewfinder brackets, and coordinate ticks.',
    accentSummary: 'Drafting grid · Fading arc · Registration ticks',
  },
  'route-arcs': {
    id: 'route-arcs',
    name: 'Route Arcs',
    description:
      'Curved travel trajectories with dashed legs and exact on-path waypoint rings.',
    accentSummary: 'Travel arcs · Dashed routes · Waypoint rings',
  },
};

export function isValidPatternStyle(
  value: unknown,
): value is BackgroundPatternStyle {
  return (
    value === 'geometric-orbit' ||
    value === 'architectural-grid' ||
    value === 'route-arcs'
  );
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
// export type BackgroundPatternStyle =
//   | 'geometric-orbit'
//   | 'architectural-grid'
//   | 'route-arcs';

// export type PatternSurfaceVariant =
//   | 'canvas'
//   | 'hero'
//   | 'card'
//   | 'empty'
//   | 'header'
//   | 'section';

// export type PatternPlacement =
//   | 'corner-br'
//   | 'corner-tr'
//   | 'corner-tl'
//   | 'center'
//   | 'full';

// export type PatternDensity = 'minimal' | 'subtle' | 'balanced';

// export interface BackgroundPatternPreferences {
//   enabled: boolean;
//   style: BackgroundPatternStyle;
// }

// export interface PatternStyleDefinition {
//   id: BackgroundPatternStyle;
//   name: string;
//   description: string;
//   accentSummary: string;
// }

// export const DEFAULT_BACKGROUND_PATTERN: BackgroundPatternPreferences = {
//   enabled: false,
//   style: 'geometric-orbit',
// };

// export const BACKGROUND_PATTERN_STYLES: Record<
//   BackgroundPatternStyle,
//   PatternStyleDefinition
// > = {
//   'geometric-orbit': {
//     id: 'geometric-orbit',
//     name: 'Geometric Orbit',
//     description:
//       'Offset orbit rings, segmented arcs, hollow nodes, and precise crosshair details.',
//     accentSummary: 'Concentric rings · Dotted orbits · Geometric nodes',
//   },
//   'architectural-grid': {
//     id: 'architectural-grid',
//     name: 'Architectural Grid',
//     description:
//       'A quiet geometric grid with one sweeping arc and precise corner ticks.',
//     accentSummary: 'Fine grid · Sweeping arc · Corner ticks',
//   },
//   'route-arcs': {
//     id: 'route-arcs',
//     name: 'Route Arcs',
//     description:
//       'Curved travel trajectories with dashed legs and hollow waypoint markers.',
//     accentSummary: 'Curved routes · Dashed segments · Waypoint rings',
//   },
// };

// export function isValidPatternStyle(
//   value: unknown,
// ): value is BackgroundPatternStyle {
//   return (
//     value === 'geometric-orbit' ||
//     value === 'architectural-grid' ||
//     value === 'route-arcs'
//   );
// }

// export function normalizeBackgroundPattern(
//   raw?: Partial<BackgroundPatternPreferences> | Record<string, unknown> | null,
// ): BackgroundPatternPreferences {
//   if (!raw || typeof raw !== 'object') {
//     return { ...DEFAULT_BACKGROUND_PATTERN };
//   }

//   const candidate = raw as Partial<BackgroundPatternPreferences>;
//   return {
//     enabled: Boolean(candidate.enabled),
//     style: isValidPatternStyle(candidate.style)
//       ? candidate.style
//       : DEFAULT_BACKGROUND_PATTERN.style,
//   };
// }
