import React, { memo } from 'react';
import { PATTERN_CSS_VARS } from './PatternTokens';

export interface PatternDefIds {
  ambientGlowId: string;
  coreRadialId: string;
  midRadialId: string;
  orbitStrokeId: string;
  rayStrokeId: string;
  routeStrokeId: string;
}

export function createPatternDefIds(uid: string): PatternDefIds {
  const clean = uid.replace(/:/g, '');
  return {
    ambientGlowId: `pat-ambient-${clean}`,
    coreRadialId: `pat-core-${clean}`,
    midRadialId: `pat-mid-${clean}`,
    orbitStrokeId: `pat-orbit-${clean}`,
    rayStrokeId: `pat-ray-${clean}`,
    routeStrokeId: `pat-route-${clean}`,
  };
}

export const PatternDefinitions = memo(function PatternDefinitions({
  ids,
}: {
  ids: PatternDefIds;
}) {
  return (
    <defs>
      <radialGradient id={ids.ambientGlowId} cx="50%" cy="50%" r="55%">
        <stop offset="0%" stopColor={PATTERN_CSS_VARS.glowPrimary} stopOpacity="0.68" />
        <stop offset="55%" stopColor={PATTERN_CSS_VARS.glowSecondary} stopOpacity="0.32" />
        <stop offset="100%" stopColor={PATTERN_CSS_VARS.glowSecondary} stopOpacity="0" />
      </radialGradient>

      <radialGradient id={ids.coreRadialId} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={PATTERN_CSS_VARS.fillCore} stopOpacity="0.44" />
        <stop offset="72%" stopColor={PATTERN_CSS_VARS.fillMid} stopOpacity="0.22" />
        <stop offset="100%" stopColor={PATTERN_CSS_VARS.fillOuter} stopOpacity="0.05" />
      </radialGradient>

      <radialGradient id={ids.midRadialId} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={PATTERN_CSS_VARS.fillMid} stopOpacity="0.26" />
        <stop offset="100%" stopColor={PATTERN_CSS_VARS.fillOuter} stopOpacity="0.03" />
      </radialGradient>

      <linearGradient id={ids.orbitStrokeId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={PATTERN_CSS_VARS.strokeSolid} stopOpacity="0.12" />
        <stop offset="50%" stopColor={PATTERN_CSS_VARS.strokeSolid} stopOpacity="0.8" />
        <stop offset="100%" stopColor={PATTERN_CSS_VARS.strokeDashed} stopOpacity="0.18" />
      </linearGradient>

      <linearGradient id={ids.rayStrokeId} x1="0%" y1="50%" x2="100%" y2="50%">
        <stop offset="0%" stopColor={PATTERN_CSS_VARS.strokeHairline} stopOpacity="0.06" />
        <stop offset="50%" stopColor={PATTERN_CSS_VARS.strokeHairline} stopOpacity="0.58" />
        <stop offset="100%" stopColor={PATTERN_CSS_VARS.strokeHairline} stopOpacity="0.08" />
      </linearGradient>

      <linearGradient id={ids.routeStrokeId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={PATTERN_CSS_VARS.strokeSolid} stopOpacity="0.14" />
        <stop offset="45%" stopColor={PATTERN_CSS_VARS.strokeSolid} stopOpacity="0.88" />
        <stop offset="85%" stopColor={PATTERN_CSS_VARS.strokeDashed} stopOpacity="0.65" />
        <stop offset="100%" stopColor={PATTERN_CSS_VARS.strokeDashed} stopOpacity="0.1" />
      </linearGradient>
    </defs>
  );
});

PatternDefinitions.displayName = 'PatternDefinitions';// import React from 'react';
// import { PATTERN_CSS_VARS } from './PatternTokens';

// export interface PatternDefIds {
//   ambientGlowId: string;
//   coreRadialId: string;
//   midRadialId: string;
//   orbitStrokeId: string;
//   rayStrokeId: string;
// }

// export function createPatternDefIds(uid: string): PatternDefIds {
//   const clean = uid.replace(/:/g, '');
//   return {
//     ambientGlowId: `pat-ambient-${clean}`,
//     coreRadialId: `pat-core-${clean}`,
//     midRadialId: `pat-mid-${clean}`,
//     orbitStrokeId: `pat-orbit-${clean}`,
//     rayStrokeId: `pat-ray-${clean}`,
//   };
// }

// export function PatternDefinitions({ ids }: { ids: PatternDefIds }) {
//   return (
//     <defs>
//       <radialGradient id={ids.ambientGlowId} cx="50%" cy="50%" r="55%">
//         <stop offset="0%" stopColor={PATTERN_CSS_VARS.glowPrimary} stopOpacity="0.72" />
//         <stop offset="55%" stopColor={PATTERN_CSS_VARS.glowSecondary} stopOpacity="0.34" />
//         <stop offset="100%" stopColor={PATTERN_CSS_VARS.glowSecondary} stopOpacity="0" />
//       </radialGradient>

//       <radialGradient id={ids.coreRadialId} cx="50%" cy="50%" r="50%">
//         <stop offset="0%" stopColor={PATTERN_CSS_VARS.fillCore} stopOpacity="0.46" />
//         <stop offset="72%" stopColor={PATTERN_CSS_VARS.fillMid} stopOpacity="0.24" />
//         <stop offset="100%" stopColor={PATTERN_CSS_VARS.fillOuter} stopOpacity="0.06" />
//       </radialGradient>

//       <radialGradient id={ids.midRadialId} cx="50%" cy="50%" r="50%">
//         <stop offset="0%" stopColor={PATTERN_CSS_VARS.fillMid} stopOpacity="0.28" />
//         <stop offset="100%" stopColor={PATTERN_CSS_VARS.fillOuter} stopOpacity="0.04" />
//       </radialGradient>

//       <linearGradient id={ids.orbitStrokeId} x1="0%" y1="0%" x2="100%" y2="100%">
//         <stop offset="0%" stopColor={PATTERN_CSS_VARS.strokeSolid} stopOpacity="0.18" />
//         <stop offset="50%" stopColor={PATTERN_CSS_VARS.strokeSolid} stopOpacity="0.76" />
//         <stop offset="100%" stopColor={PATTERN_CSS_VARS.strokeDashed} stopOpacity="0.24" />
//       </linearGradient>

//       <linearGradient id={ids.rayStrokeId} x1="0%" y1="50%" x2="100%" y2="50%">
//         <stop offset="0%" stopColor={PATTERN_CSS_VARS.strokeHairline} stopOpacity="0.1" />
//         <stop offset="55%" stopColor={PATTERN_CSS_VARS.strokeHairline} stopOpacity="0.56" />
//         <stop offset="100%" stopColor={PATTERN_CSS_VARS.strokeHairline} stopOpacity="0.12" />
//       </linearGradient>
//     </defs>
//   );
// }
