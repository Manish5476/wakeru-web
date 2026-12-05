'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { RoleGuard } from '@/features/auth/RoleGuard';
import { useAuth } from '@/features/auth/AuthContext';
import type { RegionCode } from '@/api/client';
import { PwaInstallButton } from '@/components/pwa/PwaSupport';
import { AppIcon, type AppIconName } from '@/design-system/components/AppIcon';

const REGIONS: RegionCode[] = ['IN', 'US', 'EU', 'SEA'];

type AdminNavItem = { href: string; label: string; icon: AppIconName };
type AdminNavGroup = { label: string; items: AdminNavItem[] };

const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    label: 'Workspace',
    items: [{ href: '/admin', label: 'Overview', icon: 'grid' }],
  },
  {
    label: 'Marketplace',
    items: [
      { href: '/admin/master', label: 'Master data', icon: 'layers' },
      { href: '/admin/businesses', label: 'Businesses & KYC', icon: 'building' },
      { href: '/admin/vendors', label: 'Vendor partners', icon: 'store' },
      { href: '/admin/campaigns', label: 'Ad campaigns', icon: 'tag' },
      { href: '/admin/media', label: 'Media moderation', icon: 'image' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { href: '/admin/bookings', label: 'Booking queue', icon: 'calendar' },
      { href: '/admin/reservations', label: 'Reservations', icon: 'ticket' },
      { href: '/admin/demand', label: 'Demand insights', icon: 'trending-up' },
      { href: '/admin/reviews/reports', label: 'Reported reviews', icon: 'alert-circle' },
    ],
  },
  {
    label: 'System',
    items: [
      { href: '/admin/plans', label: 'Plans & entitlements', icon: 'credit-card' },
      { href: '/admin/audit-logs', label: 'Audit logs', icon: 'file-text' },
    ],
  },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, regionCode, setRegionCode, logout } = useAuth();
  const regionSelectId = useId();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isSuperAdmin = String(user?.role || '').toLowerCase() === 'superadmin';
  const activePage = ADMIN_NAV_GROUPS.flatMap(group => group.items).find(
    item =>
      pathname === item.href ||
      (item.href !== '/admin' && pathname.startsWith(`${item.href}/`)),
  );

  useEffect(() => {
    const dlg = drawerRef.current;
    if (!dlg) return;
    if (mobileMenuOpen && !dlg.open) {
      dlg.showModal();
    } else if (!mobileMenuOpen && dlg.open) {
      dlg.close();
    }
  }, [mobileMenuOpen]);

  const renderSidebarContent = (isMobile: boolean) => {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-5 pb-3 pt-5">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-secondary">
              Workspace
            </p>
            <p className="mt-1 text-[11px] text-secondary">Wakeru Admin</p>
          </div>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close admin menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-default text-secondary"
            >
              <AppIcon name="x" size={17} />
            </button>
          )}
        </div>

        <nav aria-label="Admin navigation" className="app-scroll-region flex-1 px-3 pb-4">
          {ADMIN_NAV_GROUPS.map(group => (
            <div key={group.label} className="mb-5">
              <h2 className="px-3 pb-1.5 pt-2 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-tertiary">
                {group.label}
              </h2>
              <div className="space-y-0.5">
                {group.items.map(item => {
                  const active =
                    pathname === item.href ||
                    (item.href !== '/admin' && pathname.startsWith(`${item.href}/`));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={`group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[var(--token-semantic-colors-interaction-primary-soft)] text-[var(--token-semantic-colors-interaction-primary-default)]'
                          : 'text-secondary hover:bg-surface-sunken hover:text-primary'
                      }`}
                    >
                      {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-primary" />}
                      <AppIcon name={item.icon} size={16} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-subtle p-3">
          <div className="flex items-center gap-2.5 rounded-lg p-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-xs font-bold text-primary">
              {(user?.name || user?.email || 'A').slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-primary">
                {user?.name || 'Administrator'}
              </p>
              <p className="truncate text-[10px] text-secondary">{user?.email || 'Platform account'}</p>
            </div>
            <AppIcon name="shield-check" size={15} className="shrink-0 text-primary" />
          </div>
          <p className="px-2 pb-2 text-[10px] font-medium uppercase tracking-wide text-secondary">
            RLS protected · {isSuperAdmin ? 'Super admin' : 'Admin'}
          </p>
          <div className="flex gap-2 border-t border-subtle pt-2">
            <Link
              href="/vendor"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 rounded-md px-2 py-2 text-center text-xs font-medium text-secondary hover:bg-surface-sunken hover:text-primary"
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
              className="flex-1 rounded-md px-2 py-2 text-xs font-medium text-secondary hover:bg-surface-sunken hover:text-primary"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <RoleGuard allowedRoles={['ADMIN']} portalName="Admin Operations Console">
      <div
        data-shell="admin-command-center"
        className="admin-command-center flex h-dvh flex-col overflow-hidden"
      >
        <header
          className="sticky top-0 z-30 flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-subtle bg-surface-raised px-3 safe-pt safe-pl safe-pr sm:px-5"
        >
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-default text-secondary md:hidden"
            >
              <AppIcon name="menu" size={20} />
            </button>
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
            <Link href="/admin" className="truncate text-sm font-bold text-primary sm:text-base">
              {user?.name || 'Wakeru Admin'}
            </Link>
            <span className="hidden rounded-md border border-default bg-surface-sunken px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.13em] text-secondary sm:inline-flex">
              Command center
            </span>
            <span aria-hidden="true" className="hidden text-secondary sm:inline">/</span>
            <span className="hidden truncate text-xs text-secondary sm:inline">
              {activePage?.label || 'Admin workspace'}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <label htmlFor={regionSelectId} className="sr-only">Admin region</label>
            <select
              id={regionSelectId}
              value={regionCode}
              onChange={async event => {
                await setRegionCode(event.target.value as RegionCode);
                router.refresh();
              }}
              className="h-9 rounded-lg border border-default bg-surface-raised px-2 text-xs font-semibold text-primary"
              aria-label="Admin region"
            >
              {REGIONS.map(region => (
                <option key={region} value={region}>{region}</option>
              ))}
            </select>
            <PwaInstallButton compact className="h-9 px-2" />
            <Link
              href="/"
              className="hidden h-9 items-center gap-2 rounded-lg border border-default px-3 text-xs font-semibold text-primary transition-colors hover:bg-surface-sunken lg:inline-flex"
            >
              View public site <AppIcon name="external-link" size={13} />
            </Link>
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <aside className="sticky top-[68px] hidden h-[calc(100dvh-68px)] w-64 shrink-0 flex-col border-r border-subtle bg-surface-raised md:flex">
            {renderSidebarContent(false)}
          </aside>

          <dialog
            ref={drawerRef}
            closedby="any"
            aria-label="Admin mobile drawer"
            onCancel={() => setMobileMenuOpen(false)}
            onClose={() => setMobileMenuOpen(false)}
            className="admin-mobile-drawer m-0 mr-auto h-dvh max-h-dvh w-72 max-w-[85vw] border-r border-default bg-surface-raised p-0 safe-pt safe-pb open:flex open:flex-col md:hidden"
          >
            {renderSidebarContent(true)}
          </dialog>

          <main
            className={`min-w-0 flex-1 safe-pb ${
              pathname === '/admin/bookings' || pathname === '/admin/master'
                ? 'overflow-hidden'
                : 'overflow-y-auto'
            }`}
          >
            {children}
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}
