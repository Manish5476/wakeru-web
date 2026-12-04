'use client';

import { themePresets, type ThemePreset } from '@/design-system/tokens/generated';
import { useTheme } from './ThemeProvider';

const themeLabels: Record<ThemePreset, string> = {
  light: 'Light',
  dark: 'Dark',
  midnight: 'Midnight',
  ocean: 'Ocean',
  sunset: 'Sunset',
  forest: 'Forest',
  monochrome: 'Monochrome',
  rose: 'Rose',
  gold: 'Gold',
  aurora: 'Aurora',
  obsidian: 'Obsidian',
  emerald: 'Emerald',
  amethyst: 'Amethyst',
  titanium: 'Titanium',
};

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  return (
    <label
      htmlFor="wakeru-theme-preset"
      className="flex flex-col gap-1 font-semibold text-[var(--color-wakeru-text-primary)]"
    >
      <span>Color preset</span>
      <select
        id="wakeru-theme-preset"
        value={theme}
        onChange={(event) => {
          const preset = themePresets.find((candidate) => candidate === event.currentTarget.value);
          if (preset) setTheme(preset);
        }}
        className="w-full rounded-md border border-[var(--color-wakeru-border-strong)] bg-[var(--color-wakeru-surface-elevated)] px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[var(--color-wakeru-primary)]"
      >
        {themePresets.map((preset) => (
          <option key={preset} value={preset}>
            {themeLabels[preset]}
          </option>
        ))}
      </select>
    </label>
  );
}
