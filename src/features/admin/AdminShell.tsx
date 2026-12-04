'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { RoleGuard } from '@/features/auth/RoleGuard';
import { useAuth } from '@/features/auth/AuthContext';
import type { RegionCode } from '@/api/client';
import { PwaInstallButton } from '@/components/pwa/PwaSupport';
import { AppIcon } from '@/design-system/components/AppIcon';

const REGIONS: RegionCode[] = ['IN', 'US', 'EU', 'SEA'];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, regionCode, setRegionCode, logout } = useAuth();
  const regionSelectId = useId();
  const mobileSelectId = useId();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: '/admin', label: 'Overview & Flags' },
    { href: '/admin/businesses', label: 'Businesses & KYC' },
    { href: '/admin/plans', label: 'Plans & Entitlements' },
    { href: '/admin/bookings', label: 'Booking Queue' },
    { href: '/admin/reservations', label: 'Reservations' },
    { href: '/admin/vendors', label: 'Vendor Partners' },
    { href: '/admin/media', label: 'Media Moderation' },
    { href: '/admin/reviews/reports', label: 'Reported Reviews' },
    { href: '/admin/campaigns', label: 'Ad Campaigns' },
    { href: '/admin/demand', label: 'Demand Velocity' },
    { href: '/admin/audit-logs', label: 'Audit Logs' },
  ];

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
    const selectDomId = isMobile ? mobileSelectId : regionSelectId;
    return (
      <>
        <div
          className="border-b p-5 flex flex-col gap-3"
          style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 text-lg font-bold"
              style={{ color: 'var(--token-semantic-colors-interaction-primary-default)' }}
            >
              <AppIcon name="shield" size={20} />
              <span>Admin Console</span>
            </Link>
            {isMobile ? (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close admin menu"
                className="inline-flex items-center justify-center rounded-lg cursor-pointer"
                style={{
                  minWidth: 'var(--token-semantic-sizes-touch-target-min)',
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  color: 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                <AppIcon name="x" size={18} />
              </button>
            ) : null}
          </div>
          <p
            className="text-xs"
            style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
          >
            Platform Operations &amp; Moderation
          </p>
          <div>
            <label
              htmlFor={selectDomId}
              className="mb-1 block text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
            >
              Region Shard
            </label>
            <select
              id={selectDomId}
              value={regionCode}
              onChange={async (e) => {
                await setRegionCode(e.target.value as RegionCode);
                router.refresh();
              }}
              className="w-full rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
              style={{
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
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-1 p-3 app-scroll-region">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={active ? 'page' : undefined}
                className="block rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
                style={{
                  backgroundColor: active
                    ? 'var(--token-semantic-colors-interaction-primary-default)'
                    : 'transparent',
                  color: active
                    ? 'var(--token-semantic-colors-interaction-on-primary)'
                    : 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div
          className="space-y-2 border-t p-4 text-xs"
          style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
        >
          {user?.email ? (
            <p
              className="truncate"
              style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
            >
              {user.email}
            </p>
          ) : null}
          <div className="flex items-center justify-between gap-2 pt-1">
            <Link
              href="/vendor"
              onClick={() => setMobileMenuOpen(false)}
              className="font-semibold hover:underline"
              style={{ color: 'var(--token-semantic-colors-interaction-primary-default)' }}
            >
              Vendor Portal
            </Link>
            <button
              type="button"
              onClick={async () => {
                setMobileMenuOpen(false);
                await logout();
                router.push('/login');
              }}
              className="font-semibold hover:underline cursor-pointer"
              style={{ color: 'var(--token-semantic-colors-feedback-error-text)' }}
            >
              Sign Out
            </button>
          </div>
        </div>
      </>
    );
  };

  return (
    <RoleGuard allowedRoles={['ADMIN']} portalName="Admin Operations Console">
      <div
        data-shell="business"
        className="flex min-h-dvh flex-col md:flex-row"
        style={{ backgroundColor: 'var(--token-semantic-colors-surface-background)' }}
      >
        <aside
          className="hidden md:flex w-64 shrink-0 flex-col border-r"
          style={{
            backgroundColor: 'var(--token-semantic-colors-surface-raised)',
            borderColor: 'var(--token-semantic-colors-border-subtle)',
          }}
        >
          {renderSidebarContent(false)}
        </aside>

        <header
          className="sticky top-0 flex items-center justify-between border-b px-4 py-3 safe-pt safe-pl safe-pr md:hidden"
          style={{
            zIndex: 'var(--token-semantic-z-index-dropdown)',
            backgroundColor: 'var(--token-semantic-colors-surface-raised)',
            borderColor: 'var(--token-semantic-colors-border-subtle)',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin menu"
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
              href="/admin"
              className="flex items-center gap-2 text-base font-bold truncate"
              style={{ color: 'var(--token-semantic-colors-interaction-primary-default)' }}
            >
              <AppIcon name="shield" size={18} />
              <span className="truncate">Admin Console</span>
            </Link>
          </div>
          <PwaInstallButton compact />
        </header>

        <dialog
          ref={drawerRef}
          closedby="any"
          aria-label="Admin mobile drawer"
          onCancel={() => setMobileMenuOpen(false)}
          onClose={() => setMobileMenuOpen(false)}
          className="md:hidden m-0 mr-auto h-dvh max-h-dvh w-72 max-w-full p-0 safe-pt safe-pb open:flex open:flex-col"
          style={{
            backgroundColor: 'var(--token-semantic-colors-surface-raised)',
            borderRight: 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-border-default)',
            overscrollBehavior: 'contain',
          }}
        >
          {renderSidebarContent(true)}
        </dialog>

        <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 safe-pb">
          {children}
        </main>
      </div>
    </RoleGuard>
  );
}
