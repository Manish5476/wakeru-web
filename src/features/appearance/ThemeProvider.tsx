'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { themePresets, type ThemePreset } from '@/design-system/tokens/generated';

interface ThemeContextValue {
  theme: ThemePreset;
  setTheme: (theme: ThemePreset) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
const STORAGE_KEY = 'wakeru-theme-preset';

function isThemePreset(value: string | null): value is ThemePreset {
  return value !== null && (themePresets as readonly string[]).includes(value);
}

function readStoredTheme(): ThemePreset {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isThemePreset(stored) ? stored : 'light';
  } catch {
    return 'light';
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreset>(() =>
    typeof window === 'undefined' ? 'light' : readStoredTheme(),
  );

  const setTheme = useCallback((nextTheme: ThemePreset) => {
    setThemeState(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    try {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // The selected theme remains applied for this page view.
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within a ThemeProvider.');
  return context;
}
