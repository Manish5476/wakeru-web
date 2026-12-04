'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import type { ThemePreset } from '@/design-system/tokens/generated';
import {
  useThemeStore,
  THEME_PRESET_META,
  type ThemeMode,
  type CardStyle,
  type FontPreset,
} from '@/stores/theme.store';

interface ThemeContextValue {
  theme: ThemePreset;
  setTheme: (theme: ThemePreset) => void;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  isDark: boolean;
  cardStyle: CardStyle;
  setCardStyle: (style: CardStyle) => void;
  fontPreset: FontPreset;
  setFontPreset: (font: FontPreset) => void;
  toggleTheme: () => void;
  presetsMeta: typeof THEME_PRESET_META;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const preset = useThemeStore((s) => s.preset);
  const mode = useThemeStore((s) => s.mode);
  const isDark = useThemeStore((s) => s.isDark);
  const cardStyle = useThemeStore((s) => s.cardStyle);
  const fontPreset = useThemeStore((s) => s.fontPreset);
  const setPreset = useThemeStore((s) => s.setPreset);
  const setMode = useThemeStore((s) => s.setMode);
  const setCardStyle = useThemeStore((s) => s.setCardStyle);
  const setFontPreset = useThemeStore((s) => s.setFontPreset);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const rehydrateFromStorage = useThemeStore((s) => s.rehydrateFromStorage);
  const syncWithSystem = useThemeStore((s) => s.syncWithSystem);

  useEffect(() => {
    rehydrateFromStorage();
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => syncWithSystem();
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [rehydrateFromStorage, syncWithSystem]);

  const setTheme = useCallback(
    (nextTheme: ThemePreset) => {
      setPreset(nextTheme);
    },
    [setPreset],
  );

  const value = useMemo(
    () => ({
      theme: preset,
      setTheme,
      mode,
      setMode,
      isDark,
      cardStyle,
      setCardStyle,
      fontPreset,
      setFontPreset,
      toggleTheme,
      presetsMeta: THEME_PRESET_META,
    }),
    [
      preset,
      setTheme,
      mode,
      setMode,
      isDark,
      cardStyle,
      setCardStyle,
      fontPreset,
      setFontPreset,
      toggleTheme,
    ],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider.');
  }
  return context;
}
