export const LANDING_ACCENTS = [
  {
    key: 'teal',
    label: 'Fresh Teal',
    primary: '#087f70',
    hover: '#066758',
    foreground: '#ffffff',
  },
  {
    key: 'emerald',
    label: 'Emerald Green',
    primary: '#059669',
    hover: '#047857',
    foreground: '#ffffff',
  },
  {
    key: 'blue',
    label: 'Ocean Blue',
    primary: '#2563eb',
    hover: '#1d4ed8',
    foreground: '#ffffff',
  },
  {
    key: 'rose',
    label: 'Coral Rose',
    primary: '#e11d48',
    hover: '#be123c',
    foreground: '#ffffff',
  },
  {
    key: 'violet',
    label: 'Crisp Violet',
    primary: '#7c3aed',
    hover: '#6d28d9',
    foreground: '#ffffff',
  },
] as const;

export type LandingAccent = (typeof LANDING_ACCENTS)[number]['key'];

export const DEFAULT_LANDING_ACCENT: LandingAccent = 'teal';

export function isLandingAccent(value: unknown): value is LandingAccent {
  return (
    typeof value === 'string' &&
    LANDING_ACCENTS.some((accent) => accent.key === value)
  );
}

export function applyLandingAccentToDom(accent: LandingAccent): void {
  if (typeof document === 'undefined') return;

  const selected =
    LANDING_ACCENTS.find((option) => option.key === accent) ?? LANDING_ACCENTS[0];
  if (!selected) return;

  const root = document.documentElement;
  root.dataset.landingAccent = selected.key;
  root.style.setProperty('--landing-accent-primary', selected.primary);
  root.style.setProperty('--landing-accent-hover', selected.hover);
  root.style.setProperty('--landing-accent-foreground', selected.foreground);
}
