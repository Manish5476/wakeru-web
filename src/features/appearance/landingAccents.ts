export const LANDING_ACCENTS = [
  {
    key: 'brown',
    label: 'Warm Brown',
    primary: '#946244',
    hover: '#754b34',
    foreground: '#fffaf3',
  },
  {
    key: 'teal',
    label: 'Fresh Teal',
    primary: '#087f70',
    hover: '#066758',
    foreground: '#ffffff',
  },
  {
    key: 'blue',
    label: 'Ocean Blue',
    primary: '#4966c5',
    hover: '#3851a3',
    foreground: '#ffffff',
  },
  {
    key: 'rose',
    label: 'Warm Rose',
    primary: '#bf4d70',
    hover: '#a23d5d',
    foreground: '#ffffff',
  },
  {
    key: 'violet',
    label: 'Soft Violet',
    primary: '#7556b5',
    hover: '#5e4497',
    foreground: '#ffffff',
  },
] as const;

export type LandingAccent = (typeof LANDING_ACCENTS)[number]['key'];

export const DEFAULT_LANDING_ACCENT: LandingAccent = 'brown';

export function isLandingAccent(value: unknown): value is LandingAccent {
  return (
    typeof value === 'string' &&
    LANDING_ACCENTS.some((accent) => accent.key === value)
  );
}

export function applyLandingAccentToDom(accent: LandingAccent): void {
  if (typeof document === 'undefined') return;

  const selected = LANDING_ACCENTS.find((option) => option.key === accent);
  if (!selected) return;

  const root = document.documentElement;
  root.dataset.landingAccent = selected.key;
  root.style.setProperty('--landing-accent-primary', selected.primary);
  root.style.setProperty('--landing-accent-hover', selected.hover);
  root.style.setProperty('--landing-accent-foreground', selected.foreground);
}
