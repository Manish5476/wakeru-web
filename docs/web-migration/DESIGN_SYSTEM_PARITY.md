# DESIGN SYSTEM PARITY AUDIT & SPECIFICATION

**Product:** TripSplit / Wakeru Web Platform  
**Target:** 1:1 Parity with Original Expo Design System (`D:\Split\New\TripSplit/src/theme`)  
**Status:** Synchronized

---

## 1. COLOR & PALETTE TOKENS

| Token Name | Expo Value (`theme/index.ts`) | Next.js CSS Variable (`globals.css`) | Usage |
|---|---|---|---|
| `neutral.50` | `#FAFAFA` | `--color-wakeru-bg` | Main Light Background |
| `neutral.100` | `#F4F4F5` | `--color-wakeru-surface-muted` | Muted Card Surface |
| `neutral.200` | `#E4E4E7` | `--color-wakeru-border` | Standard Borders |
| `neutral.300` | `#D4D4D8` | `--color-wakeru-border-strong` | Strong Borders |
| `neutral.600` | `#52525B` | `--color-wakeru-text-secondary` | Secondary Labels |
| `neutral.850` | `#1E1E21` | `--color-wakeru-surface-dark` | Dark Surface |
| `neutral.900` | `#18181B` | `--color-wakeru-brand` | Primary Headings / Text |
| `neutral.950` | `#09090B` | `--color-wakeru-brand-dark` | Dark Root Background |
| `gold.500` | `#D4A03C` | `--color-wakeru-brand-gold` | Signature Accent |
| `green.500` | `#10B981` | `--color-wakeru-success` | Positive Balance / Paid |
| `rose.500` | `#F43F5E` | `--color-wakeru-danger` | Negative Balance / You Owe |
| `amber.500` | `#F59E0B` | `--color-wakeru-warning` | Pending / Alerts |
| `cyan.500` | `#06B6D4` | `--color-wakeru-info` | Transport / Info |
| `indigo.500` | `#6366F1` | `--color-wakeru-indigo` | Bills / Tech |

---

## 2. GLASSMORPHISM TOKEN PARITY

### Light Mode Frosted Glass
- **Original Expo (`glass.light`):**
  - Background: `rgba(255, 255, 255, 0.70)`
  - Blur: `40px`
  - Border: `1px solid rgba(255, 255, 255, 0.70)`
  - Border Radius: `20px` (or `24px` for prominent cards)
  - Box Shadow: `0 8px 24px rgba(0, 0, 0, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.8)`
- **Next.js Web Implementation (`.glass-panel`):**
  ```css
  .glass-panel {
    background: linear-gradient(145deg, rgba(255, 255, 255, 0.75) 0%, rgba(255, 255, 255, 0.45) 100%);
    backdrop-filter: blur(20px) saturate(1.4);
    -webkit-backdrop-filter: blur(20px) saturate(1.4);
    border: 1px solid rgba(255, 255, 255, 0.7);
    box-shadow: 0 10px 30px -10px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  }
  ```

### Dark Mode Frosted Glass
- **Original Expo (`glass.dark`):**
  - Background: `rgba(24, 24, 27, 0.65)`
  - Blur: `40px`
  - Border: `1px solid rgba(255, 255, 255, 0.08)`
  - Box Shadow: `0 8px 32px rgba(0, 0, 0, 0.30), inset 0 1px 0 rgba(255, 255, 255, 0.05)`
- **Next.js Web Implementation (`.dark .glass-panel`):**
  ```css
  .dark .glass-panel {
    background: linear-gradient(145deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.01) 100%), rgba(24, 24, 27, 0.65);
    backdrop-filter: blur(30px) saturate(1.3);
    -webkit-backdrop-filter: blur(30px) saturate(1.3);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  }
  ```

---

## 3. GLOBAL BACKGROUND TREATMENT

In `TripSplit/src/components/ui/GlobalBackground.tsx`, the original app relied on dual subtle aura radials.
The web application reproduces this identically via:
```css
.global-background-aura {
  background-image: 
    radial-gradient(circle at 10% 20%, rgba(212, 160, 60, 0.08) 0%, transparent 40%),
    radial-gradient(circle at 90% 80%, rgba(6, 182, 212, 0.08) 0%, transparent 40%);
}
```

---

## 4. TYPOGRAPHY MATRIX

| Level | Family | Size | Weight | Line Height |
|---|---|---|---|---|
| `h1` | Inter / Bricolage Grotesque | 32px / 2rem | 800 (Extrabold) | 1.15 |
| `h2` | Inter / Bricolage Grotesque | 24px / 1.5rem | 700 (Bold) | 1.25 |
| `h3` | Inter | 18px / 1.125rem | 700 (Bold) | 1.35 |
| `body` | Inter | 14px / 0.875rem | 400 (Regular) | 1.5 |
| `bodySm` | Inter | 12px / 0.75rem | 500 (Medium) | 1.4 |
| `amountDisplay` | JetBrains Mono / IBM Plex Mono | 20-36px | 700-900 | 1.0 |
| `caption` | Inter | 11px / 0.6875rem | 500 (Medium) | 1.3 |
