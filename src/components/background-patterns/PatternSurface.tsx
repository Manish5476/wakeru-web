'use client';

import React, { forwardRef, memo, type CSSProperties } from 'react';
import { BackgroundPattern } from './BackgroundPattern';
import type {
  BackgroundPatternStyle,
  PatternDensity,
  PatternPlacement,
  PatternSurfaceVariant,
} from './PatternConfig';

export interface PatternSurfaceProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style'> {
  variant?: PatternSurfaceVariant;
  placement?: PatternPlacement;
  density?: PatternDensity;
  patternStyle?: BackgroundPatternStyle;
  forceVisible?: boolean;
  animated?: boolean;
  disabled?: boolean;
  style?: CSSProperties;
  children: React.ReactNode;
}

export const PatternSurface = memo(
  forwardRef<HTMLDivElement, PatternSurfaceProps>(function PatternSurface(
    {
      variant = 'card',
      placement,
      density = 'balanced',
      patternStyle,
      forceVisible = false,
      animated = false,
      disabled = false,
      className = '',
      style,
      children,
      ...rest
    },
    ref,
  ) {
    return (
      <div
        ref={ref}
        className={`relative isolate overflow-hidden ${className}`}
        style={style}
        {...rest}
      >
        {!disabled ? (
          <BackgroundPattern
            variant={variant}
            placement={placement}
            density={density}
            patternStyle={patternStyle}
            forceVisible={forceVisible}
            animated={animated}
            className="absolute inset-0 -z-10"
          />
        ) : null}
        {children}
      </div>
    );
  }),
);

PatternSurface.displayName = 'PatternSurface';

export default PatternSurface;// 'use client';

// import React, { type CSSProperties } from 'react';
// import { BackgroundPattern } from './BackgroundPattern';
// import type {
//   BackgroundPatternStyle,
//   PatternDensity,
//   PatternPlacement,
//   PatternSurfaceVariant,
// } from './PatternConfig';

// export interface PatternSurfaceProps
//   extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style'> {
//   variant?: PatternSurfaceVariant;
//   placement?: PatternPlacement;
//   density?: PatternDensity;
//   patternStyle?: BackgroundPatternStyle;
//   forceVisible?: boolean;
//   disabled?: boolean;
//   style?: CSSProperties;
//   children: React.ReactNode;
// }

// export function PatternSurface({
//   variant = 'card',
//   placement,
//   density = 'balanced',
//   patternStyle,
//   forceVisible = false,
//   disabled = false,
//   className = '',
//   style,
//   children,
//   ...rest
// }: PatternSurfaceProps) {
//   return (
//     <div
//       className={`relative isolate overflow-hidden ${className}`}
//       style={style}
//       {...rest}
//     >
//       {!disabled ? (
//         <BackgroundPattern
//           variant={variant}
//           placement={placement}
//           density={density}
//           patternStyle={patternStyle}
//           forceVisible={forceVisible}
//           className="absolute inset-0 -z-10"
//         />
//       ) : null}
//       {children}
//     </div>
//   );
// }

// export default PatternSurface;
