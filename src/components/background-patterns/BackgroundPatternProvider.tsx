'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { useUpdateBackgroundPatternPreference } from '@/hooks/useUsers';
import { useThemeStore } from '@/stores/theme.store';
import {
  DEFAULT_BACKGROUND_PATTERN,
  normalizeBackgroundPattern,
  type BackgroundPatternPreferences,
  type BackgroundPatternStyle,
} from './PatternConfig';

const emptySubscribe = () => () => {};

interface BackgroundPatternContextValue {
  preferences: BackgroundPatternPreferences;
  enabled: boolean;
  style: BackgroundPatternStyle;
  isHydrated: boolean;
  isLoaded: boolean;
  isSaving: boolean;
  error: string | null;
  setEnabled: (enabled: boolean) => Promise<void>;
  setStyle: (style: BackgroundPatternStyle) => Promise<void>;
  toggle: () => Promise<void>;
}

const BackgroundPatternContext = createContext<
  BackgroundPatternContextValue | undefined
>(undefined);

export function BackgroundPatternProvider({
  children,
}: {
  children: ReactNode;
}) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const { isAuthenticated } = useAuth();
  const backgroundPattern = useThemeStore((s) => s.backgroundPattern);
  const backgroundPatternLoaded = useThemeStore(
    (s) => s.backgroundPatternLoaded,
  );
  const {
    mutateAsync,
    isPending: isSaving,
    error: mutationError,
  } = useUpdateBackgroundPatternPreference();

  const effectivePreferences = useMemo<BackgroundPatternPreferences>(() => {
    if (!isHydrated || !isAuthenticated) {
      return DEFAULT_BACKGROUND_PATTERN;
    }
    return normalizeBackgroundPattern(backgroundPattern);
  }, [isHydrated, isAuthenticated, backgroundPattern]);

  const setEnabled = useCallback(
    async (enabled: boolean) => {
      if (enabled === effectivePreferences.enabled) return;
      await mutateAsync({
        enabled,
        style: effectivePreferences.style,
      });
    },
    [effectivePreferences.enabled, effectivePreferences.style, mutateAsync],
  );

  const setStyle = useCallback(
    async (style: BackgroundPatternStyle) => {
      if (style === effectivePreferences.style) return;
      await mutateAsync({
        enabled: effectivePreferences.enabled,
        style,
      });
    },
    [effectivePreferences.enabled, effectivePreferences.style, mutateAsync],
  );

  const toggle = useCallback(async () => {
    await setEnabled(!effectivePreferences.enabled);
  }, [effectivePreferences.enabled, setEnabled]);

  const value = useMemo<BackgroundPatternContextValue>(
    () => ({
      preferences: effectivePreferences,
      enabled: effectivePreferences.enabled,
      style: effectivePreferences.style,
      isHydrated,
      isLoaded: backgroundPatternLoaded,
      isSaving,
      error: mutationError instanceof Error ? mutationError.message : null,
      setEnabled,
      setStyle,
      toggle,
    }),
    [
      effectivePreferences,
      isHydrated,
      backgroundPatternLoaded,
      isSaving,
      mutationError,
      setEnabled,
      setStyle,
      toggle,
    ],
  );

  return (
    <BackgroundPatternContext.Provider value={value}>
      {children}
    </BackgroundPatternContext.Provider>
  );
}

export function useBackgroundPattern(): BackgroundPatternContextValue {
  const context = useContext(BackgroundPatternContext);
  if (!context) {
    throw new Error(
      'useBackgroundPattern must be used within a BackgroundPatternProvider.',
    );
  }
  return context;
}// 'use client';

// import React, {
//   createContext,
//   useCallback,
//   useContext,
//   useMemo,
//   useSyncExternalStore,
//   type ReactNode,
// } from 'react';
// import { useAuth } from '@/features/auth/AuthContext';
// import { useUpdateBackgroundPatternPreference } from '@/hooks/useUsers';
// import { useThemeStore } from '@/stores/theme.store';
// import {
//   DEFAULT_BACKGROUND_PATTERN,
//   normalizeBackgroundPattern,
//   type BackgroundPatternPreferences,
//   type BackgroundPatternStyle,
// } from './PatternConfig';

// const emptySubscribe = () => () => {};

// interface BackgroundPatternContextValue {
//   preferences: BackgroundPatternPreferences;
//   enabled: boolean;
//   style: BackgroundPatternStyle;
//   isHydrated: boolean;
//   isLoaded: boolean;
//   isSaving: boolean;
//   error: string | null;
//   setEnabled: (enabled: boolean) => Promise<void>;
//   setStyle: (style: BackgroundPatternStyle) => Promise<void>;
//   toggle: () => Promise<void>;
// }

// const BackgroundPatternContext = createContext<
//   BackgroundPatternContextValue | undefined
// >(undefined);

// export function BackgroundPatternProvider({
//   children,
// }: {
//   children: ReactNode;
// }) {
//   const isHydrated = useSyncExternalStore(
//     emptySubscribe,
//     () => true,
//     () => false,
//   );
//   const { isAuthenticated } = useAuth();
//   const backgroundPattern = useThemeStore((s) => s.backgroundPattern);
//   const backgroundPatternLoaded = useThemeStore(
//     (s) => s.backgroundPatternLoaded,
//   );
//   const updateMutation = useUpdateBackgroundPatternPreference();

//   const effectivePreferences = useMemo<BackgroundPatternPreferences>(() => {
//     if (!isHydrated || !isAuthenticated) {
//       return DEFAULT_BACKGROUND_PATTERN;
//     }
//     return normalizeBackgroundPattern(backgroundPattern);
//   }, [isHydrated, isAuthenticated, backgroundPattern]);

//   const setEnabled = useCallback(
//     async (enabled: boolean) => {
//       await updateMutation.mutateAsync({
//         enabled,
//         style: effectivePreferences.style,
//       });
//     },
//     [effectivePreferences.style, updateMutation],
//   );

//   const setStyle = useCallback(
//     async (style: BackgroundPatternStyle) => {
//       await updateMutation.mutateAsync({
//         enabled: effectivePreferences.enabled,
//         style,
//       });
//     },
//     [effectivePreferences.enabled, updateMutation],
//   );

//   const toggle = useCallback(async () => {
//     await setEnabled(!effectivePreferences.enabled);
//   }, [effectivePreferences.enabled, setEnabled]);

//   const value = useMemo<BackgroundPatternContextValue>(
//     () => ({
//       preferences: effectivePreferences,
//       enabled: effectivePreferences.enabled,
//       style: effectivePreferences.style,
//       isHydrated,
//       isLoaded: backgroundPatternLoaded,
//       isSaving: updateMutation.isPending,
//       error:
//         updateMutation.error instanceof Error
//           ? updateMutation.error.message
//           : null,
//       setEnabled,
//       setStyle,
//       toggle,
//     }),
//     [
//       effectivePreferences,
//       isHydrated,
//       backgroundPatternLoaded,
//       updateMutation.isPending,
//       updateMutation.error,
//       setEnabled,
//       setStyle,
//       toggle,
//     ],
//   );

//   return (
//     <BackgroundPatternContext.Provider value={value}>
//       {children}
//     </BackgroundPatternContext.Provider>
//   );
// }

// export function useBackgroundPattern(): BackgroundPatternContextValue {
//   const context = useContext(BackgroundPatternContext);
//   if (!context) {
//     throw new Error(
//       'useBackgroundPattern must be used within a BackgroundPatternProvider.',
//     );
//   }
//   return context;
// }
