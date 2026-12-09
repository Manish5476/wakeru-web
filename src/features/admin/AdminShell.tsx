'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { RoleGuard } from '@/features/auth/RoleGuard';
import { useAuth } from '@/features/auth/AuthContext';
import type { RegionCode } from '@/api/client';
import { PwaInstallButton } from '@/components/pwa/PwaSupport';
import { AppIcon, type AppIconName } from '@/design-system/components/AppIcon';
import { getUserActiveMode } from '@/lib/roleHelpers';
import { BackgroundPattern } from '@/components/background-patterns';
import { showToast } from '@/stores/toast.store';

const REGIONS: RegionCode[] = ['IN', 'US', 'EU', 'SEA'];

type AdminNavItem = { href: string; label: string; shortLabel: string; icon: AppIconName };
type AdminNavGroup = { label: string; items: AdminNavItem[] };

const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    label: 'Workspace',
    items: [{ href: '/admin', label: 'Overview', shortLabel: 'Home', icon: 'grid' }],
  },
  {
    label: 'Marketplace',
    items: [
      { href: '/admin/master', label: 'Master data', shortLabel: 'Master', icon: 'layers' },
      { href: '/admin/businesses', label: 'Businesses & KYC', shortLabel: 'KYC', icon: 'building' },
      { href: '/admin/vendors', label: 'Vendor partners', shortLabel: 'Vendors', icon: 'store' },
      { href: '/admin/campaigns', label: 'Ad campaigns', shortLabel: 'Ads', icon: 'tag' },
      { href: '/admin/media', label: 'Media moderation', shortLabel: 'Media', icon: 'image' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { href: '/admin/bookings', label: 'Booking queue', shortLabel: 'Queue', icon: 'calendar' },
      { href: '/admin/reservations', label: 'Reservations', shortLabel: 'Vouchers', icon: 'ticket' },
      { href: '/admin/payouts', label: 'Payouts & KYC', shortLabel: 'Payouts', icon: 'banknote' },
      { href: '/admin/support', label: 'Support tickets', shortLabel: 'Support', icon: 'help-circle' },
      { href: '/admin/demand', label: 'Demand insights', shortLabel: 'Demand', icon: 'trending-up' },
      { href: '/admin/reviews/reports', label: 'Reported reviews', shortLabel: 'Reports', icon: 'alert-circle' },
    ],
  },
  {
    label: 'System',
    items: [
      { href: '/admin/plans', label: 'Plans & entitlements', shortLabel: 'Plans', icon: 'credit-card' },
      { href: '/admin/audit-logs', label: 'Audit logs', shortLabel: 'Logs', icon: 'file-text' },
      { href: '/admin/api-docs', label: 'API documentation', shortLabel: 'API Docs', icon: 'globe' },
    ],
  },
];

const MOBILE_PRIMARY_HREFS = ['/admin', '/admin/master', '/admin/businesses', '/admin/bookings'];

function isNavActive(pathname: string, href: string): boolean {
  return pathname === href || (href !== '/admin' && pathname.startsWith(`${href}/`));
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, regionCode, setRegionCode, logout, switchActiveMode } = useAuth();
  const regionSelectId = useId();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const isSuperAdmin = String(user?.role || '').toLowerCase() === 'superadmin';
  const allItems = ADMIN_NAV_GROUPS.flatMap((group) => group.items);
  const activePage = allItems.find((item) => isNavActive(pathname, item.href));
  const mobilePrimaryItems = allItems.filter((item) => MOBILE_PRIMARY_HREFS.includes(item.href));

  const openTravelerWorkspace = async () => {
    setMobileMenuOpen(false);
    try {
      if (getUserActiveMode(user) === 'vendor') {
        await switchActiveMode('customer');
      }
      router.push('/dashboard');
    } catch (error) {
      showToast.error(
        'Could not switch modes',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  };

  useEffect(() => {
    const dlg = drawerRef.current;
    if (!dlg) return;
    if (mobileMenuOpen && !dlg.open) {
      dlg.showModal();
    } else if (!mobileMenuOpen && dlg.open) {
      dlg.close();
    }
  }, [mobileMenuOpen]);

  const renderSidebarContent = (isMobile: boolean, collapsed: boolean) => {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div
          className="flex items-center justify-between border-b border-subtle"
          style={{
            paddingInline: collapsed && !isMobile ? 'var(--token-primitive-spacing-2)' : 'var(--token-primitive-spacing-3)',
            paddingBlock: 'var(--token-primitive-spacing-2-5)',
          }}
        >
          {collapsed && !isMobile ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="mx-auto inline-flex items-center justify-center rounded-lg border border-default text-secondary cursor-pointer hover:bg-surface-muted"
              style={{
                width: 'var(--token-semantic-sizes-touch-target-min)',
                height: 'var(--token-semantic-sizes-touch-target-min)',
              }}
            >
              <AppIcon name="chevron-right" size={16} />
            </button>
          ) : (
            <>
              <div className="min-w-0 flex items-center gap-2.5">
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border"
                  style={{
                    borderColor: 'color-mix(in oklab, var(--admin-accent, #087f70) 24%, transparent)',
                    backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                    color: 'var(--token-semantic-colors-interaction-primary-default)',
                  }}
                >
                  <AppIcon name="shield-check" size={16} />
                </span>
                <div className="min-w-0">
                  <p
                    className="truncate font-bold uppercase text-primary"
                    style={{
                      fontSize: 'var(--token-semantic-typography-overline-size)',
                      letterSpacing: 'var(--token-primitive-letter-spacing-label)',
                    }}
                  >
                    TripSplit Admin
                  </p>
                  <p
                    className="truncate text-tertiary"
                    style={{ fontSize: 'var(--token-semantic-typography-caption-size)' }}
                  >
                    {isSuperAdmin ? 'Super admin' : 'Operations'}
                  </p>
                </div>
              </div>
              {isMobile ? (
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close admin menu"
                  className="inline-flex shrink-0 items-center justify-center rounded-lg border border-default text-secondary cursor-pointer"
                  style={{
                    width: 'var(--token-semantic-sizes-touch-target-min)',
                    height: 'var(--token-semantic-sizes-touch-target-min)',
                  }}
                >
                  <AppIcon name="x" size={18} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                  className="inline-flex shrink-0 items-center justify-center rounded-lg border border-default bg-surface-raised text-secondary cursor-pointer hover:bg-surface-muted hover:text-primary"
                  style={{
                    width: 'var(--token-semantic-sizes-touch-target-min)',
                    height: 'var(--token-semantic-sizes-touch-target-min)',
                  }}
                >
                  <AppIcon name="chevron-left" size={16} />
                </button>
              )}
            </>
          )}
        </div>

        <nav
          aria-label="Admin navigation"
          className="app-scroll-region flex-1"
          style={{
            padding: 'var(--token-primitive-spacing-2)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--token-primitive-spacing-3)',
          }}
        >
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed || isMobile ? (
                <h2
                  className="px-2 pb-1 font-mono font-bold uppercase text-tertiary"
                  style={{
                    fontSize: 'var(--token-semantic-typography-overline-size)',
                    letterSpacing: 'var(--token-primitive-letter-spacing-label)',
                  }}
                >
                  {group.label}
                </h2>
              ) : null}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isNavActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={`group relative flex items-center rounded-lg font-medium transition-colors ${
                        collapsed && !isMobile ? 'justify-center' : ''
                      } ${active ? 'bg-primary-soft text-accent' : 'text-secondary hover:bg-surface-muted hover:text-primary'}`}
                      style={{
                        minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                        paddingInline:
                          collapsed && !isMobile
                            ? 'var(--token-primitive-spacing-2)'
                            : 'var(--token-primitive-spacing-3)',
                        gap: 'var(--token-primitive-spacing-2-5)',
                        fontSize: 'var(--token-semantic-typography-caption-size)',
                      }}
                    >
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-2 left-0 rounded-r bg-primary"
                          style={{ width: 'var(--token-semantic-borders-strong)' }}
                        />
                      ) : null}
                      <AppIcon name={item.icon} size={17} />
                      {!collapsed || isMobile ? <span className="truncate">{item.label}</span> : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div
          className="border-t border-subtle"
          style={{ padding: 'var(--token-primitive-spacing-2)' }}
        >
          {!collapsed || isMobile ? (
            <>
              <div
                className="flex items-center rounded-lg"
                style={{
                  gap: 'var(--token-primitive-spacing-2)',
                  padding: 'var(--token-primitive-spacing-1-5)',
                }}
              >
                <div
                  className="flex shrink-0 items-center justify-center rounded-lg bg-primary-soft font-bold text-accent"
                  style={{
                    width: 'var(--token-semantic-sizes-avatar-sm)',
                    height: 'var(--token-semantic-sizes-avatar-sm)',
                    fontSize: 'var(--token-semantic-typography-caption-size)',
                  }}
                >
                  {(user?.name || user?.email || 'A').slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className="truncate font-semibold text-primary"
                    style={{ fontSize: 'var(--token-semantic-typography-caption-size)' }}
                  >
                    {user?.name || 'Administrator'}
                  </p>
                  <p
                    className="truncate text-tertiary"
                    style={{ fontSize: 'var(--token-semantic-typography-overline-size)' }}
                  >
                    {user?.email || 'Platform account'}
                  </p>
                </div>
                <AppIcon name="shield-check" size={15} className="shrink-0 text-accent" />
              </div>

              <div
                className="mt-1 grid grid-cols-3 border-t border-subtle pt-1"
                style={{ gap: 'var(--token-primitive-spacing-1-5)' }}
              >
                <button
                  type="button"
                  onClick={() => void openTravelerWorkspace()}
                  className="inline-flex items-center justify-center rounded-md px-1 font-medium text-secondary hover:bg-surface-muted hover:text-primary cursor-pointer"
                  style={{
                    minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                    fontSize: 'var(--token-semantic-typography-caption-size)',
                  }}
                >
                  Traveler
                </button>
                <Link
                  href="/vendor"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center rounded-md px-1 font-medium text-secondary hover:bg-surface-muted hover:text-primary"
                  style={{
                    minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                    fontSize: 'var(--token-semantic-typography-caption-size)',
                  }}
                >
                  Vendor portal
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    setMobileMenuOpen(false);
                    await logout();
                    router.push('/login');
                  }}
                  className="inline-flex items-center justify-center rounded-md px-2 font-medium text-secondary cursor-pointer hover:bg-surface-muted hover:text-primary"
                  style={{
                    minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                    fontSize: 'var(--token-semantic-typography-caption-size)',
                  }}
                >
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push('/login');
              }}
              aria-label="Sign out"
              title="Sign out"
              className="mx-auto flex items-center justify-center rounded-lg text-secondary cursor-pointer hover:bg-surface-muted hover:text-primary"
              style={{
                width: 'var(--token-semantic-sizes-touch-target-min)',
                height: 'var(--token-semantic-sizes-touch-target-min)',
              }}
            >
              <AppIcon name="log-out" size={16} />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <RoleGuard allowedRoles={['ADMIN']} portalName="Admin Operations Console">
      <div
        data-shell="admin-command-center"
        data-density="compact"
        className="admin-command-center relative isolate flex h-dvh flex-col overflow-hidden"
      >
        <BackgroundPattern
          variant="canvas"
          density="subtle"
          className="pointer-events-none fixed inset-0 -z-10"
        />
        <header
          className="sticky top-0 z-30 w-full shrink-0 px-2 pt-3 safe-pt safe-pl safe-pr sm:px-4 sm:pt-4"
          style={{
            zIndex: 'var(--token-semantic-z-index-dropdown)',
          }}
        >
          <div
            className="glass-panel-prominent mx-auto flex min-w-0 items-center justify-between gap-2 rounded-[22px] border sm:gap-3"
            style={{
              maxWidth: 'var(--token-semantic-sizes-wide)',
              height: 'var(--token-semantic-sizes-header-height)',
              paddingInline: 'var(--token-primitive-spacing-3)',
              borderColor: 'var(--token-semantic-colors-border-subtle)',
              boxShadow: 'var(--token-semantic-shadows-raised)',
            }}
          >
            <div className="flex min-w-0 items-center" style={{ gap: 'var(--token-primitive-spacing-2)' }}>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open admin menu"
                className="inline-flex shrink-0 items-center justify-center rounded-lg border border-default text-secondary cursor-pointer md:hidden"
                style={{
                  width: 'var(--token-semantic-sizes-touch-target-min)',
                  height: 'var(--token-semantic-sizes-touch-target-min)',
                }}
              >
                <AppIcon name="menu" size={18} />
              </button>
              <Link
                href="/admin"
                className="inline-flex items-center truncate font-bold text-primary"
                style={{
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  gap: 'var(--token-primitive-spacing-2)',
                  fontSize: 'var(--token-semantic-typography-label-size)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="shrink-0 rounded-full bg-primary"
                  style={{
                    width: 'var(--token-primitive-spacing-2)',
                    height: 'var(--token-primitive-spacing-2)',
                  }}
                />
                <span className="truncate">{user?.name || 'Wakeru Admin'}</span>
              </Link>
              <span aria-hidden="true" className="hidden text-tertiary sm:inline">/</span>
              <span
                className="hidden truncate text-secondary sm:inline"
                style={{ fontSize: 'var(--token-semantic-typography-caption-size)' }}
              >
                {activePage?.label || 'Workspace'}
              </span>
            </div>

            <div className="flex shrink-0 items-center" style={{ gap: 'var(--token-primitive-spacing-2)' }}>
              <label htmlFor={regionSelectId} className="sr-only">
                Admin region
              </label>
              <select
                id={regionSelectId}
                value={regionCode}
                onChange={async (event) => {
                  await setRegionCode(event.target.value as RegionCode);
                  router.refresh();
                }}
                className="rounded-lg border border-default bg-surface-raised px-2.5 font-semibold text-primary"
                style={{
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  fontSize: 'var(--token-semantic-typography-caption-size)',
                }}
                aria-label="Admin region"
              >
                {REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
              <PwaInstallButton compact />
              <Link
                href="/"
                className="hidden items-center rounded-lg border border-default bg-surface-raised px-3 font-semibold text-primary transition-colors hover:bg-surface-muted lg:inline-flex"
                style={{
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  gap: 'var(--token-primitive-spacing-1-5)',
                  fontSize: 'var(--token-semantic-typography-caption-size)',
                }}
              >
                <span>Public site</span>
                <AppIcon name="external-link" size={13} />
              </Link>
            </div>
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <aside
            className="glass-panel-prominent hidden shrink-0 flex-col rounded-2xl border md:sticky md:flex"
            style={{
              width: sidebarCollapsed
                ? 'var(--token-semantic-sizes-sidebar-collapsed)'
                : 'var(--token-semantic-sizes-sidebar-expanded)',
              margin: 'var(--token-primitive-spacing-3)',
              borderColor: 'var(--token-semantic-colors-border-subtle)',
              boxShadow: 'var(--token-semantic-shadows-raised)',
              transitionProperty: 'width',
              transitionDuration: 'var(--token-semantic-motion-duration-normal)',
            }}
          >
            {renderSidebarContent(false, sidebarCollapsed)}
          </aside>

          <dialog
            ref={drawerRef}
            closedby="any"
            aria-label="Admin mobile drawer"
            onCancel={() => setMobileMenuOpen(false)}
            onClose={() => setMobileMenuOpen(false)}
            className="admin-mobile-drawer m-0 mr-auto h-dvh max-h-dvh w-72 border-r border-default bg-surface-raised p-0 safe-pt safe-pb open:flex open:flex-col md:hidden"
            style={{ maxWidth: '85vw' }}
          >
            {renderSidebarContent(true, false)}
          </dialog>

          <main
            className="min-w-0 flex-1 overflow-y-auto overflow-x-clip safe-pb px-3 py-4 sm:px-6 sm:py-6 lg:px-8"
            style={{
              paddingBottom:
                'calc(var(--token-semantic-sizes-bottom-bar-height) + var(--token-semantic-spacing-safe-bottom) + var(--token-primitive-spacing-4))',
            }}
          >
            {children}
          </main>
        </div>

        <nav
          aria-label="Admin quick navigation"
          className="glass-panel-prominent fixed inset-x-0 bottom-0 flex items-center justify-around border-t border-subtle safe-pb safe-pl safe-pr md:hidden"
          style={{
            zIndex: 'var(--token-semantic-z-index-overlay)',
            minHeight: 'var(--token-semantic-sizes-bottom-bar-height)',
          }}
        >
          {mobilePrimaryItems.map((item) => {
            const active = isNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-w-0 flex-1 flex-col items-center justify-center rounded-xl px-1 font-medium ${
                  active ? 'text-accent' : 'text-secondary'
                }`}
                style={{
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  gap: 'var(--token-primitive-spacing-0-5)',
                  fontSize: 'var(--token-semantic-typography-overline-size)',
                  backgroundColor: active
                    ? 'var(--token-semantic-colors-interaction-primary-soft)'
                    : 'transparent',
                }}
              >
                <AppIcon name={item.icon} size={17} />
                <span className="max-w-full truncate">{item.shortLabel}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="More admin tools"
            className="flex min-w-0 flex-1 flex-col items-center justify-center rounded-xl px-1 font-medium text-secondary cursor-pointer"
            style={{
              minHeight: 'var(--token-semantic-sizes-touch-target-min)',
              gap: 'var(--token-primitive-spacing-0-5)',
              fontSize: 'var(--token-semantic-typography-overline-size)',
            }}
          >
            <AppIcon name="more-horizontal" size={17} />
            <span className="max-w-full truncate">More</span>
          </button>
        </nav>
      </div>
    </RoleGuard>
  );
}
