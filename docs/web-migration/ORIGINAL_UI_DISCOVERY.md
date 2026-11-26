# ORIGINAL EXPO UI DISCOVERY & RECOVERY AUDIT

**Target:** TripSplit / Wakeru Web Application Migration  
**Source of Truth for Visual Design:** Original Expo application in `D:\Split\New\TripSplit`  
**Source of Truth for Business & API Logic:** Pure React Native application in `D:\Split\New\TripSplitNative` and live Express/Prisma backend in `D:\Split\wakeru`  
**Audit Timestamp:** October 2026

---

## 1. WHERE THE ORIGINAL UI WAS FOUND

A complete, intact repository containing the original Expo web & mobile application was located at:
`D:\Split\New\TripSplit`

Key discovery findings from Git inspection:
- **Active Git Branch:** `feature/expo-wakeru-local-complete` (ahead of origin by 5 commits).
- **Git Tag of Note:** `pre-native-migration` (marks the exact state prior to stripping Expo out for pure React Native).
- **Core Screen Implementations:** Found under `TripSplit/src/app/(app)/` and `TripSplit/src/app/(tabs)/`.
- **Component System:** Located under `TripSplit/src/components/ui/` and `TripSplit/src/components/common/`.
- **Design Tokens & Theme:** Fully intact in `TripSplit/src/theme/index.ts` and `TripSplit/src/theme/presets.ts`.

---

## 2. REUSABLE ORIGINAL COMPONENTS IDENTIFIED

The original Expo application had explicit, first-class Web styling branches (`Platform.OS === 'web'`) embedded directly in its components.

| Component | Source Path in `TripSplit` | Web Features / Behavior to Preserve |
|---|---|---|
| `AppSidebar` | `src/components/ui/AppSidebar.tsx` | Expanded (270px) / Collapsed (72px) floating dock, sections for Travel, Finance, Community, Analytics, Merchant, Admin, and Settings. |
| `GlobalHeader` | `src/components/ui/GlobalHeader.tsx` | Height: 52-60px, breadcrumb title, Live Cloud Sync status indicator, currency switcher (INR/USD), notifications bell with badge, user menu. |
| `GlobalBackground` | `src/components/ui/GlobalBackground.tsx` | Atmospheric radial aura gradients (`rgba(212,160,60,0.08)`, `rgba(6,182,212,0.08)`), cover image vignette, dark mode depth. |
| `GlassCard` | `src/components/ui/GlassCard.tsx` | `backdrop-filter: blur(40px) saturate(1.2)`, border gradient 20px radius, variants: `subtle`, `medium`, `prominent`, `warm`, `soft`. |
| `ExecutiveBalanceCard` | `src/app/(app)/(tabs)/dashboard.tsx` | Overall Net Balance, Status Tag (In Credit / In Debt / Settled), dual split metrics (You Owe in red vs Owed to You in green). |
| `BentoQuickActions` | `src/app/(app)/(tabs)/dashboard.tsx` | 4 gradient action buttons: Add Expense (`#F43F5E`), New Trip (`#38BDF8`), Settle Up (`#10B981`), Analytics (`#8B5CF6`). |
| `TripCardHorizontal` | `src/app/(app)/(tabs)/dashboard.tsx` | Cover image, gradient overlay, Days Left badge, member avatars group, budget progress bar. |
| `CustomBottomTabBar` | `src/app/(app)/(tabs)/_layout.tsx` | Floating glass bottom nav on mobile (`<= 768px`) with pills for Home, Trips, Splits, Alerts, Profile. |
| `TripTabs` | `src/components/ui/TripTabs.tsx` | 7 Trip tabs: Overview, Planner, Expenses, Stops, Members, Settle Up, Explore. |
| `AppIcon` | `src/components/common/AppIcon.tsx` | Unified icon wrapper covering Lucide / custom travel glyphs. |
| `SyncStatusIndicator` | `src/components/ui/SyncStatusIndicator.tsx` | Live WebSocket and online/offline status pill indicator. |

---

## 3. DESIGN TOKENS & THEMES AVAILABLE

From `TripSplit/src/theme/index.ts`:

### Palette Tokens
- **Neutral:** `50: #FAFAFA` (light background), `100: #F4F4F5`, `200: #E4E4E7`, `700: #3F3F46`, `800: #27272A`, `850: #1E1E21` (dark surface), `900: #18181B` (brand black), `950: #09090B` (dark background).
- **Gold Accent:** `500: #D4A03C`, `300: #E8D092`, `700: #966A25`.
- **Status Colors:**
  - Success / In Credit: `#10B981` (Green 500)
  - Danger / You Owe: `#EF4444` / `#F43F5E` (Rose 500)
  - Warning: `#F59E0B` (Amber 500)
  - Info / Sky: `#06B6D4` / `#38BDF8` (Cyan/Sky)

### Glassmorphism Tokens
- **Light Glass:** `background: rgba(255, 255, 255, 0.70)`, `blur: 40px`, `borderRadius: 20px`, `box-shadow: 0 8px 24px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.8)`.
- **Dark Glass:** `background: rgba(24, 24, 27, 0.65)`, `blur: 40px`, `borderRadius: 20px`, `box-shadow: 0 8px 32px rgba(0,0,0,0.30), inset 0 1px 0 rgba(255,255,255,0.05)`.

### Typography
- Primary Sans: `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
- Numeric / Monospace: `JetBrains Mono, "IBM Plex Mono", ui-monospace, monospace`
- Editorial Display: `Bricolage Grotesque, "Plus Jakarta Sans", sans-serif`

---

## 4. SCREEN INVENTORY & ORIGINAL IMPLEMENTATIONS

| Screen | Original Expo Path | Status | Web Parity Target |
|---|---|---|---|
| **Landing Page** | `src/components/wareku-onboarding/` | Ported | High-fidelity dark landing page (`/`) with 34 sections and custom animations. |
| **Dashboard** | `src/app/(app)/(tabs)/dashboard.tsx` | Complete | Greeting bar, Bento actions, Executive Balance card, active trip spotlight, category expense list. |
| **Trips Portfolio** | `src/app/(app)/(tabs)/home.tsx` | Complete | Status tabs (All, Active, Planning, Completed, Archived), Quick actions, TripCard grid. |
| **Trip Details** | `src/app/(app)/trips/[id].tsx` | Complete | Cover header, 7-tab system (Overview, Planner, Expenses, Stops, Members, Settle Up, Explore). |
| **Expenses** | `src/app/(app)/(tabs)/expenses.tsx` | Complete | Bento summary (Spent, Owe, Owed, Pending), Filter options, Date range presets, Expense list. |
| **Finance & Budgets** | `src/app/(app)/(tabs)/finance.tsx` | Complete | 6 Tabs (Overview, Analytics, Budget, Bills, Goals, Debts), Month switcher, Stat tiles. |
| **Balances & Settlements** | `src/app/(app)/settlements/index.tsx` & `SettlementTab.tsx` | Complete | Min-cash-flow greedy debt reduction cards, 1-click UPI payments. |
| **Authentication** | `src/app/(auth)/login.tsx` & `register.tsx` | Complete | Glassmorphic auth cards, validation, session persistence, forgot password flow. |
| **Profile & Settings** | `src/app/(app)/(tabs)/profile.tsx` | Complete | Account stats, theme switcher, session management, logout. |
| **Notifications** | `src/app/(app)/(tabs)/notifications.tsx` | Complete | Unread badge counter, notification feed, mark all read. |
| **Discover & Local** | `src/app/(app)/explore/index.tsx` | Complete | Stays, dining, activities, map preview. |

---

## 5. RECONSTRUCTION & ADAPTATION NOTES

1. **Next.js App Shell Architecture:**
   - Rather than forcing React Native's Stack/Tabs into the browser, we adapt `AppSidebar.tsx` and `GlobalHeader.tsx` into a responsive Next.js Layout Shell with CSS Backdrop-filter glassmorphism.
   - On Desktop (`>= 768px`), the left `AppSidebar` floats smoothly with expanded/collapsed states and deep category navigation.
   - On Mobile (`< 768px`), the top header provides a drawer toggle while the luxury `CustomBottomTabBar` floats at the bottom.
2. **Global Background:**
   - Reproduces the exact radial aura gradient layering from `GlobalBackground.tsx` across all pages.
3. **Data Integrity:**
   - All components consume the verified live backend endpoints via `@/api/*` without artificial mock delays.
