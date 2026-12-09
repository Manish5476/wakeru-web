'use client';

import React, { useId, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { RoleGuard } from '@/features/auth/RoleGuard';
import { useAuth } from '@/features/auth/AuthContext';
import type { RegionCode } from '@/api/client';
import { PwaInstallButton } from '@/components/pwa/PwaSupport';
import { AppIcon, type AppIconName } from '@/design-system/components/AppIcon';
import { AppSidebar } from '@/design-system/components/AppSidebar';
import { GlobalBackground } from '@/design-system/components/GlobalBackground';
import { GlobalHeader } from '@/design-system/components/GlobalHeader';
import { Modal } from '@/design-system/components/Modal';
import { showToast } from '@/stores/toast.store';
import { useTheme } from '@/features/appearance/ThemeProvider';

const REGIONS: RegionCode[] = ['IN', 'US', 'EU', 'SEA'];

interface VendorNavLink {
  href: string;
  label: string;
  shortLabel: string;
  icon: AppIconName;
}

const VENDOR_NAV_LINKS: VendorNavLink[] = [
  { href: '/vendor', label: 'Vendor Hub', shortLabel: 'Hub', icon: 'briefcase' },
  { href: '/vendor/bookings', label: 'Bookings', shortLabel: 'Bookings', icon: 'calendar' },
  { href: '/vendor/businesses/create', label: 'New Listing', shortLabel: 'Add', icon: 'plus' },
  { href: '/vendor/inbox', label: 'Inbox & Leads', shortLabel: 'Inbox', icon: 'mail' },
  { href: '/vendor/payouts', label: 'Payouts & Tax', shortLabel: 'Payouts', icon: 'credit-card' },
  { href: '/vendor/organization', label: 'Organization', shortLabel: 'Org', icon: 'award' },
  { href: '/vendor/support', label: 'Support', shortLabel: 'Support', icon: 'help-circle' },
  { href: '/vendor/account', label: 'Account', shortLabel: 'Account', icon: 'user' },
];

const MOBILE_PRIMARY_LINKS = VENDOR_NAV_LINKS.slice(0, 4);

function isLinkActive(pathname: string, href: string): boolean {
  if (href === '/vendor') return pathname === '/vendor';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function VendorShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, vendor, regionCode, setRegionCode, logout, switchActiveMode } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const regionSelectId = useId();
  const mobileRegionSelectId = useId();
  const [switchingToTraveler, setSwitchingToTraveler] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  const openTravelerMode = async () => {
    if (switchingToTraveler) return;
    setSwitchingToTraveler(true);
    try {
      await switchActiveMode('customer');
      router.push('/dashboard');
    } catch (error) {
      showToast.error(
        'Could not switch modes',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setSwitchingToTraveler(false);
    }
  };

  const displayName = String(user?.displayName || user?.email || 'Partner');
  const initials =
    displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((p: string) => p[0]?.toUpperCase() || '')
      .join('') || 'VP';

  return (
    <RoleGuard allowedRoles={['VENDOR', 'ADMIN']} portalName="Vendor Partner Portal">
      <GlobalBackground>
        <div data-density="compact" className="flex min-h-dvh flex-col md:flex-row">
        <AppSidebar
          collapsed={sidebarCollapsed}
          onToggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)}
          mobileOnly
          mobileOpen={mobileDrawerOpen}
          onMobileClose={() => setMobileDrawerOpen(false)}
        />

        <aside
          className="glass-panel hidden min-h-0 shrink-0 flex-col overflow-hidden border md:sticky md:flex"
          style={{
            width: sidebarCollapsed
              ? 'var(--token-semantic-sizes-sidebar-collapsed)'
              : 'var(--token-semantic-sizes-sidebar-expanded)',
            height: 'calc(100dvh - var(--token-primitive-spacing-6))',
            borderRadius: 'var(--token-semantic-radii-card)',
            marginBlock: 'var(--token-primitive-spacing-3)',
            marginInlineStart: 'var(--token-primitive-spacing-3)',
            top: 'var(--token-primitive-spacing-3)',
            borderColor: 'var(--token-semantic-colors-border-subtle)',
            boxShadow: 'var(--token-semantic-shadows-trip-card)',
            transitionProperty: 'width',
            transitionDuration: 'var(--token-semantic-motion-duration-normal)',
          }}
        >
          <div
            className="border-b"
            style={{
              padding: 'var(--token-primitive-spacing-3)',
              borderColor: 'var(--token-semantic-colors-border-subtle)',
            }}
          >
            <div className="flex items-center justify-between" style={{ gap: 'var(--token-primitive-spacing-1-5)' }}>
              {!sidebarCollapsed ? (
                <Link
                  href="/vendor"
                  className="inline-flex min-w-0 flex-1 items-center font-bold"
                  style={{
                    minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                    gap: 'var(--token-primitive-spacing-2)',
                    fontSize: 'var(--token-semantic-typography-label-size)',
                    color: 'var(--token-semantic-colors-interaction-primary-default)',
                  }}
                >
                  <AppIcon name="briefcase" size={18} />
                  <span className="truncate">Partner Portal</span>
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="mx-auto inline-flex shrink-0 items-center justify-center rounded-lg border cursor-pointer"
                style={{
                  width: 'var(--token-semantic-sizes-touch-target-min)',
                  height: 'var(--token-semantic-sizes-touch-target-min)',
                  borderColor: 'var(--token-semantic-colors-border-default)',
                  color: 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                <AppIcon name={sidebarCollapsed ? 'chevron-right' : 'chevron-left'} size={16} />
              </button>
            </div>

            {!sidebarCollapsed ? (
              <div className="mt-2">
                <label htmlFor={regionSelectId} className="sr-only">
                  Operating Region
                </label>
                <select
                  id={regionSelectId}
                  value={regionCode}
                  onChange={async (e) => {
                    await setRegionCode(e.target.value as RegionCode);
                    router.refresh();
                  }}
                  className="w-full rounded-lg border px-2.5 font-semibold"
                  style={{
                    minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                    fontSize: 'var(--token-semantic-typography-caption-size)',
                    borderColor: 'var(--token-semantic-colors-border-default)',
                    backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                    color: 'var(--token-semantic-colors-text-primary)',
                  }}
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r} Region
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>

          <nav
            aria-label="Vendor portal navigation"
            className="app-scroll-region min-h-0 flex-1 space-y-1"
            style={{ padding: 'var(--token-primitive-spacing-2)' }}
          >
            {VENDOR_NAV_LINKS.map((link) => {
              const active = isLinkActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  title={sidebarCollapsed ? link.label : undefined}
                  className={`flex items-center rounded-xl font-semibold transition-colors ${
                    sidebarCollapsed ? 'justify-center' : ''
                  }`}
                  style={{
                    minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                    paddingInline: sidebarCollapsed
                      ? 'var(--token-primitive-spacing-2)'
                      : 'var(--token-primitive-spacing-3)',
                    gap: 'var(--token-primitive-spacing-2)',
                    fontSize: 'var(--token-semantic-typography-caption-size)',
                    backgroundColor: active
                      ? 'var(--token-semantic-colors-interaction-primary-soft)'
                      : 'transparent',
                    color: active
                      ? 'var(--token-semantic-colors-interaction-primary-default)'
                      : 'var(--token-semantic-colors-text-secondary)',
                  }}
                >
                  <AppIcon name={link.icon} size={17} />
                  {!sidebarCollapsed ? <span className="truncate">{link.label}</span> : null}
                </Link>
              );
            })}
          </nav>

          <div
            className="border-t"
            style={{
              padding: 'var(--token-primitive-spacing-2-5)',
              borderColor: 'var(--token-semantic-colors-border-subtle)',
            }}
          >
            {!sidebarCollapsed ? (
              <>
                <div className="flex items-center" style={{ gap: 'var(--token-primitive-spacing-2)' }}>
                  <div
                    className="flex shrink-0 items-center justify-center rounded-full font-bold"
                    style={{
                      width: 'var(--token-semantic-sizes-avatar-sm)',
                      height: 'var(--token-semantic-sizes-avatar-sm)',
                      fontSize: 'var(--token-semantic-typography-caption-size)',
                      backgroundColor: 'var(--token-semantic-colors-interaction-primary-default)',
                      color: 'var(--token-semantic-colors-interaction-on-primary)',
                    }}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate font-semibold"
                      style={{
                        fontSize: 'var(--token-semantic-typography-caption-size)',
                        color: 'var(--token-semantic-colors-text-primary)',
                      }}
                    >
                      {displayName}
                    </p>
                    <p
                      className="truncate"
                      style={{
                        fontSize: 'var(--token-semantic-typography-overline-size)',
                        color: 'var(--token-semantic-colors-text-secondary)',
                      }}
                    >
                      {vendor?.status || 'Partner'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
                    title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
                    className="inline-flex shrink-0 items-center justify-center rounded-full border cursor-pointer"
                    style={{
                      width: 'var(--token-semantic-sizes-touch-target-min)',
                      height: 'var(--token-semantic-sizes-touch-target-min)',
                      borderColor: 'var(--token-semantic-colors-border-default)',
                      color: 'var(--token-semantic-colors-text-secondary)',
                    }}
                  >
                    <AppIcon name={isDark ? 'sun' : 'moon'} size={16} />
                  </button>
                </div>

                <div
                  className="mt-2 flex items-center justify-between border-t pt-1"
                  style={{
                    gap: 'var(--token-primitive-spacing-1-5)',
                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => void openTravelerMode()}
                    disabled={switchingToTraveler}
                    className="inline-flex items-center px-1.5 font-semibold hover:underline cursor-pointer disabled:opacity-60 lg:hidden"
                    style={{
                      minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                      fontSize: 'var(--token-semantic-typography-caption-size)',
                      color: 'var(--token-semantic-colors-text-link)',
                    }}
                  >
                    {switchingToTraveler ? 'Switching…' : 'Traveler Mode'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await logout();
                      router.replace('/login');
                    }}
                    className="inline-flex items-center px-1.5 font-semibold hover:underline cursor-pointer"
                    style={{
                      minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                      fontSize: 'var(--token-semantic-typography-caption-size)',
                      color: 'var(--token-semantic-colors-feedback-error-text)',
                    }}
                  >
                    Sign Out
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
                  className="inline-flex items-center justify-center rounded-full border cursor-pointer"
                  style={{
                    width: 'var(--token-semantic-sizes-touch-target-min)',
                    height: 'var(--token-semantic-sizes-touch-target-min)',
                    borderColor: 'var(--token-semantic-colors-border-default)',
                    color: 'var(--token-semantic-colors-text-secondary)',
                  }}
                >
                  <AppIcon name={isDark ? 'sun' : 'moon'} size={16} />
                </button>
              </div>
            )}
          </div>
        </aside>

        <header
          className="sticky top-0 z-30 w-full px-2 pt-3 safe-pt safe-pl safe-pr sm:px-4 sm:pt-4 md:hidden"
          style={{
            zIndex: 'var(--token-semantic-z-index-dropdown)',
          }}
        >
          <div
            className="glass-panel-prominent flex min-w-0 items-center justify-between gap-2 rounded-[22px] border"
            style={{
              height: 'var(--token-semantic-sizes-header-height)',
              paddingInline: 'var(--token-primitive-spacing-3)',
              borderColor: 'var(--token-semantic-colors-border-subtle)',
              boxShadow: 'var(--token-semantic-shadows-raised)',
            }}
          >
            <div className="flex min-w-0 items-center" style={{ gap: 'var(--token-primitive-spacing-1)' }}>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex items-center justify-center rounded-xl cursor-pointer"
                style={{
                  minWidth: 'var(--token-semantic-sizes-touch-target-min)',
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  color: 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                <AppIcon name="menu" size={20} />
              </button>
              <Link
                href="/vendor"
                className="inline-flex min-w-0 items-center font-bold"
                style={{
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  gap: 'var(--token-primitive-spacing-2)',
                  fontSize: 'var(--token-semantic-typography-label-size)',
                  color: 'var(--token-semantic-colors-interaction-primary-default)',
                }}
              >
                <AppIcon name="briefcase" size={18} />
                <span className="truncate">Partner Portal</span>
              </Link>
            </div>
            <div className="flex shrink-0 items-center" style={{ gap: 'var(--token-primitive-spacing-1-5)' }}>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
                className="inline-flex items-center justify-center rounded-full border cursor-pointer"
                style={{
                  width: 'var(--token-semantic-sizes-touch-target-min)',
                  height: 'var(--token-semantic-sizes-touch-target-min)',
                  borderColor: 'var(--token-semantic-colors-border-default)',
                  color: 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                <AppIcon name={isDark ? 'sun' : 'moon'} size={16} />
              </button>
              <button
                type="button"
                onClick={() => void openTravelerMode()}
                disabled={switchingToTraveler}
                className="inline-flex items-center px-2 font-semibold cursor-pointer disabled:opacity-60"
                style={{
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  fontSize: 'var(--token-semantic-typography-caption-size)',
                  color: 'var(--token-semantic-colors-text-link)',
                }}
              >
                {switchingToTraveler ? 'Switching…' : 'Traveler'}
              </button>
            </div>
          </div>
        </header>

        <main
          className="app-main-container w-full max-w-full flex-1 min-w-0 px-3 py-4 sm:px-6 sm:py-6 lg:px-8"
          style={{
            paddingBottom:
              'calc(var(--token-semantic-sizes-bottom-bar-height) + var(--token-semantic-spacing-safe-bottom) + var(--token-primitive-spacing-4))',
          }}
        >
          <div className="hidden md:block -mx-6 -mt-6 lg:-mx-8">
            <GlobalHeader onMenuPress={() => setMoreSheetOpen(true)} />
          </div>
          {children}
        </main>

        <nav
          aria-label="Business navigation"
          className="glass-panel-prominent fixed inset-x-0 bottom-0 flex items-center justify-around border-t safe-pb safe-pl safe-pr md:hidden"
          style={{
            zIndex: 'var(--token-semantic-z-index-overlay)',
            borderColor: 'var(--token-semantic-colors-border-subtle)',
            minHeight: 'var(--token-semantic-sizes-bottom-bar-height)',
          }}
        >
          {MOBILE_PRIMARY_LINKS.map((link) => {
            const active = isLinkActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className="flex min-w-0 flex-1 flex-col items-center justify-center rounded-xl px-1 font-medium"
                style={{
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  gap: 'var(--token-primitive-spacing-0-5)',
                  fontSize: 'var(--token-semantic-typography-overline-size)',
                  backgroundColor: active
                    ? 'var(--token-semantic-colors-interaction-primary-soft)'
                    : 'transparent',
                  color: active
                    ? 'var(--token-semantic-colors-interaction-primary-default)'
                    : 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                <AppIcon name={link.icon} size={17} />
                <span className="max-w-full truncate">{link.shortLabel}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreSheetOpen(true)}
            aria-label="More partner options"
            className="flex min-w-0 flex-1 flex-col items-center justify-center rounded-xl px-1 font-medium cursor-pointer"
            style={{
              minHeight: 'var(--token-semantic-sizes-touch-target-min)',
              gap: 'var(--token-primitive-spacing-0-5)',
              fontSize: 'var(--token-semantic-typography-overline-size)',
              color: 'var(--token-semantic-colors-text-secondary)',
            }}
          >
            <AppIcon name="more-horizontal" size={17} />
            <span className="max-w-full truncate">More</span>
          </button>
        </nav>

        <Modal
          isOpen={moreSheetOpen}
          onClose={() => setMoreSheetOpen(false)}
          variant="sheet"
          size="md"
          title="Partner Workspace"
          description={displayName}
        >
          <div className="flex flex-col" style={{ gap: 'var(--token-primitive-spacing-2)' }}>
            <div>
              <label
                htmlFor={mobileRegionSelectId}
                className="mb-1 block font-semibold uppercase"
                style={{
                  fontSize: 'var(--token-semantic-typography-overline-size)',
                  color: 'var(--token-semantic-colors-text-tertiary)',
                }}
              >
                Operating Region
              </label>
              <select
                id={mobileRegionSelectId}
                value={regionCode}
                onChange={async (e) => {
                  await setRegionCode(e.target.value as RegionCode);
                  setMoreSheetOpen(false);
                  router.refresh();
                }}
                className="w-full rounded-lg border px-3 font-semibold"
                style={{
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  fontSize: 'var(--token-semantic-typography-body-size)',
                  borderColor: 'var(--token-semantic-colors-border-default)',
                  backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r} Region
                  </option>
                ))}
              </select>
            </div>

            {VENDOR_NAV_LINKS.slice(4).map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMoreSheetOpen(false)}
                className="flex items-center rounded-lg border px-3 font-semibold"
                style={{
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  gap: 'var(--token-primitive-spacing-2-5)',
                  borderColor: 'var(--token-semantic-colors-border-subtle)',
                  color: 'var(--token-semantic-colors-text-primary)',
                  fontSize: 'var(--token-semantic-typography-body-size)',
                }}
              >
                <AppIcon name={link.icon} size={17} />
                <span>{link.label}</span>
              </Link>
            ))}

            <PwaInstallButton className="w-full" />

            <button
              type="button"
              onClick={async () => {
                setMoreSheetOpen(false);
                await logout();
                router.replace('/login');
              }}
              className="flex items-center justify-center rounded-lg border px-3 font-semibold cursor-pointer"
              style={{
                minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                borderColor: 'var(--token-semantic-colors-feedback-error-border)',
                color: 'var(--token-semantic-colors-feedback-error-text)',
                fontSize: 'var(--token-semantic-typography-body-size)',
              }}
            >
              Sign Out
            </button>
          </div>
        </Modal>
        </div>
      </GlobalBackground>
    </RoleGuard>
  );
}
