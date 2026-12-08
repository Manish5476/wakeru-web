import React from 'react';
import { PATTERN_CSS_VARS } from './PatternTokens';

export interface PatternDefIds {
  ambientGlowId: string;
  coreRadialId: string;
  midRadialId: string;
  orbitStrokeId: string;
  rayStrokeId: string;
}

export function createPatternDefIds(uid: string): PatternDefIds {
  const clean = uid.replace(/:/g, '');
  return {
    ambientGlowId: `pat-ambient-${clean}`,
    coreRadialId: `pat-core-${clean}`,
    midRadialId: `pat-mid-${clean}`,
    orbitStrokeId: `pat-orbit-${clean}`,
    rayStrokeId: `pat-ray-${clean}`,
  };
}

export function PatternDefinitions({ ids }: { ids: PatternDefIds }) {
  return (
    <defs>
      <radialGradient id={ids.ambientGlowId} cx="50%" cy="50%" r="55%">
        <stop offset="0%" stopColor={PATTERN_CSS_VARS.glowPrimary} stopOpacity="1" />
        <stop offset="55%" stopColor={PATTERN_CSS_VARS.glowSecondary} stopOpacity="0.6" />
        <stop offset="100%" stopColor={PATTERN_CSS_VARS.glowSecondary} stopOpacity="0" />
      </radialGradient>

      <radialGradient id={ids.coreRadialId} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={PATTERN_CSS_VARS.fillCore} stopOpacity="1" />
        <stop offset="72%" stopColor={PATTERN_CSS_VARS.fillMid} stopOpacity="0.88" />
        <stop offset="100%" stopColor={PATTERN_CSS_VARS.fillOuter} stopOpacity="0.35" />
      </radialGradient>

      <radialGradient id={ids.midRadialId} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={PATTERN_CSS_VARS.fillMid} stopOpacity="0.9" />
        <stop offset="100%" stopColor={PATTERN_CSS_VARS.fillOuter} stopOpacity="0.18" />
      </radialGradient>

      <linearGradient id={ids.orbitStrokeId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={PATTERN_CSS_VARS.strokeSolid} stopOpacity="0.22" />
        <stop offset="50%" stopColor={PATTERN_CSS_VARS.strokeSolid} stopOpacity="0.95" />
        <stop offset="100%" stopColor={PATTERN_CSS_VARS.strokeDashed} stopOpacity="0.3" />
      </linearGradient>

      <linearGradient id={ids.rayStrokeId} x1="0%" y1="50%" x2="100%" y2="50%">
        <stop offset="0%" stopColor={PATTERN_CSS_VARS.strokeHairline} stopOpacity="0.15" />
        <stop offset="55%" stopColor={PATTERN_CSS_VARS.strokeHairline} stopOpacity="0.85" />
        <stop offset="100%" stopColor={PATTERN_CSS_VARS.strokeHairline} stopOpacity="0.2" />
      </linearGradient>
    </defs>
  );
}
