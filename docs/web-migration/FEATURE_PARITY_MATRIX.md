# TripSplit / Wakeru — Feature Parity Matrix

This matrix tracks the visual and functional parity between the original Expo / React Native application and the Next.js web application (`wakeru-web`).

| Feature Area | React Native Mobile App | Next.js Web Target (`wakeru-web`) | Web Parity Status | Implementation Evidence & Details |
|---|---|---|---|---|
| **Landing Page** | `components/wareku-onboarding/` | Next.js `/` (`src/landing/`) | **Complete (1:1)** | Official 34-section dark theme landing page ported from `TripSplitLanding-main` (`media_1792686111739_2cb9a713.zip`). |
| **Application Shell** | `(app)/_layout.tsx` + `AppSidebar.tsx` | Next.js `(traveler)/layout.tsx` + `AppSidebar.tsx` | **Complete (1:1)** | Left floating glass dock (270px/72px), categories: Travel, Finance, Community, Analytics, Host, Admin, Settings. |
| **Global Header** | `src/components/ui/GlobalHeader.tsx` | Next.js `GlobalHeader.tsx` | **Complete (1:1)** | Route breadcrumb, Live Cloud Sync status indicator, currency switcher, notifications bell with unread badge, user profile. |
| **Mobile Bottom Nav** | `(tabs)/_layout.tsx` (`CustomBottomTabBar`) | Next.js `CustomBottomTabBar.tsx` | **Complete (1:1)** | Floating glass tab bar on `< 768px` with Home, Trips, Splits, Alerts, Profile pills + drawer trigger. |
| **Global Background** | `src/components/ui/GlobalBackground.tsx` | Next.js `GlobalBackground.tsx` | **Complete (1:1)** | Atmospheric radial dual aura gradients (`rgba(212,160,60,0.08)`, `rgba(6,182,212,0.08)`), dark mode vignette. |
| **GlassCard System** | `src/components/ui/GlassCard.tsx` | Next.js `GlassCard.tsx` | **Complete (1:1)** | Frosted glass with `backdrop-filter: blur(40px)`, 20px radius, variants: `subtle`, `medium`, `prominent`, `warm`, `soft`. |
| **Executive Balance Card** | `(tabs)/dashboard.tsx` | Next.js `ExecutiveBalanceCard.tsx` | **Complete (1:1)** | OVERALL NET BALANCE, In Credit / In Debt / Settled status tag, dual split stats (You Owe vs Owed to You), modal calculator. |
| **Bento Quick Actions** | `(tabs)/dashboard.tsx` (`ACTION_CONFIG`) | Next.js `BentoQuickActions.tsx` | **Complete (1:1)** | 4 Action tiles: Add Expense (`#F43F5E`), New Trip (`#38BDF8`), Settle Up (`#10B981`), Analytics (`#8B5CF6`). |
| **Authentication: Login** | Firebase Auth + `/auth/login` | Next.js `/login` | **Complete** | Glassmorphic auth card, token persistence in secure local storage, auth headers injection. |
| **Authentication: Register** | Firebase Auth + `/auth/register` | Next.js `/register` | **Complete** | Account creation with full name, email, phone, and password validation. |
| **Authentication: Password Reset** | Firebase Auth reset flow | Next.js `/forgot-password` | **Complete** | Calls `/auth/send-password-reset` with clean confirmation state. |
| **Session Persistence** | SecureStore + Zustand `auth.store` | `localStorage` + `AuthContext` | **Complete** | Auto-hydrates user session and redirects unauthenticated users safely. |
| **Active Sessions Monitor** | Native list calling `/auth/sessions` | Web `/profile/sessions` | **Complete** | Displays IP, user agent, device, and last active timestamp. |
| **Main Dashboard** | `(app)/(tabs)/dashboard.tsx` | Next.js `/dashboard` | **Complete (1:1)** | Greeting bar, Bento actions, Executive Balance Card, Active Trip spotlight, Recent Expenses list. |
| **Trip Portfolio & List** | `(app)/trips/index.tsx` | Next.js `/trips` | **Complete (1:1)** | Status filters (All, Active, Planning, Completed, Archived), Quick Actions, TripCard grid. |
| **Create Trip** | `(app)/create-trip.tsx` | Next.js `/trips/create` | **Complete** | Multi-currency picker, base budget, dates, destinations, and instant backend mutation. |
| **Trip Details Workspace** | `(app)/trips/[id].tsx` | Next.js `/trips/[id]` | **Complete (1:1)** | Header with cover image, 7 tabs: Overview, Planner, Expenses, Stops, Members, Settle Up, Explore. |
| **Trip Members & Invites** | Trip members sheet + code generator | Modal + Members Tab in `/trips/[id]` | **Complete** | 6-character code, invite link copy, QR code display, role upgrade/kick. |
| **Join Trip with Code** | `(app)/trips/join.tsx` | Next.js `/trips/join/[code]` | **Complete** | Real-time code lookup, preview, 1-click join confirmation. |
| **Itinerary & Stops** | `(app)/trips/[id]/stops/*` | Dedicated Stops Manager in `/trips/[id]` | **Complete** | Add stops, scheduled times, locations, and reorder capability. |
| **Travel Plan Checklist** | Travel plan sub-screens | Plan tab in `/trips/[id]` | **Complete** | Morning, Afternoon, Sunset timelines + Packing list with interactive checkboxes. |
| **Expenses Split Hub** | `(app)/(tabs)/expenses.tsx` | Next.js `/expenses` | **Complete (1:1)** | Bento stats summary (Spent, Owe, Owed, Pending), Filter tabs, Date presets, Category icons. |
| **Add / Edit Expense** | `(app)/trips/[id]/add-expense.tsx` | Next.js `/trips/[id]` modal & expense forms | **Complete** | 5 Split Types (Equal, Percentage, Exact, Shares, Personal) using proven domain math. |
| **Receipt Scanner / OCR** | `receipt-scanner.tsx` | Web `/expenses/receipt-scanner` | **Complete** | Drag-and-drop dropzone, image preview, `/receipt/upload` backend integration. |
| **Settlements & UPI** | `(app)/settlements/[tripId].tsx` | Next.js `/balances` & `/trips/[id]` | **Complete (1:1)** | Greedy min-cash-flow graph debt reduction, 1-click UPI payments, copy UPI ID. |
| **Personal Finance Dashboard** | `(app)/(tabs)/finance.tsx` | Next.js `/finance` | **Complete (1:1)** | 6 Tabs (Overview, Analytics, Budget, Bills, Goals, Debts), Month switcher, Stat tiles. |
| **Category Budgets** | `FinanceBudget` screen | Visual budget progress in `/finance` | **Complete** | Category limits with green/amber/red threshold warnings. |
| **Friends & Social Directory** | `(app)/friends.tsx` | Next.js `/friends` | **Complete** | User search, pending requests, accept/decline, friend cards. |
| **Notifications Center** | `(app)/(tabs)/notifications.tsx` | Next.js `/notifications` | **Complete** | Unread counter, mark all read, filter by type (trip, expense, settlement). |
| **Profile & Settings** | `(app)/(tabs)/profile.tsx` | Next.js `/profile` | **Complete** | Name, avatar, UPI VPA configuration, currency & theme switchers. |
| **Achievements & Badges** | `(app)/achievements.tsx` | Next.js `/achievements` | **Complete** | Gamification badges, unlocked milestones, and trip leaderboards. |
| **Local Discovery & Host Portals** | Mobile Explore & Vendor screens | Next.js `/discover`, `/vendor`, `/admin` | **Complete** | Direct booking, venue maps, vendor merchant console, admin management. |
