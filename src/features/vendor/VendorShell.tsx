'use client';

import React, { useId, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { RoleGuard } from '@/features/auth/RoleGuard';
import { useAuth } from '@/features/auth/AuthContext';
import type { RegionCode } from '@/api/client';
import { PwaInstallButton } from '@/components/pwa/PwaSupport';
import { AppIcon } from '@/design-system/components/AppIcon';
import { showToast } from '@/stores/toast.store';
import { useTheme } from '@/features/appearance/ThemeProvider';

const REGIONS: RegionCode[] = ['IN', 'US', 'EU', 'SEA'];

export function VendorShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, vendor, regionCode, setRegionCode, logout, switchActiveMode } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const regionSelectId = useId();
  const [switchingToTraveler, setSwitchingToTraveler] = useState(false);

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

  const navLinks = [
    { href: '/vendor', label: 'Vendor Hub', icon: 'briefcase' as const },
    { href: '/vendor/bookings', label: 'Bookings', icon: 'calendar' as const },
    { href: '/vendor/payouts', label: 'Payouts & Tax', icon: 'credit-card' as const },
    { href: '/vendor/organization', label: 'Organization', icon: 'award' as const },
    { href: '/vendor/businesses/create', label: 'New Listing', icon: 'plus' as const },
  ];

  const displayName = String(user?.displayName || user?.email || 'Partner');
  const initials =
    displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((p: string) => p[0]?.toUpperCase() || '')
      .join('') || 'VP';

  return (
    <RoleGuard allowedRoles={['VENDOR', 'ADMIN']} portalName="Vendor Partner Portal">
      <div
        data-shell="business"
        data-vendor-theme={isDark ? 'dark' : 'light'}
        className="vendor-portal-theme flex min-h-dvh flex-col md:flex-row"
        style={{ backgroundColor: 'var(--token-semantic-colors-surface-background)' }}
      >
        <aside
          className="hidden w-64 shrink-0 flex-col border-r md:flex"
          style={{
            backgroundColor: 'var(--token-semantic-colors-surface-raised)',
            borderColor: 'var(--token-semantic-colors-border-subtle)',
          }}
        >
          <div
            className="border-b p-5"
            style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
          >
            <Link
              href="/vendor"
              className="flex items-center gap-2 text-lg font-bold"
              style={{ color: 'var(--token-semantic-colors-interaction-primary-default)' }}
            >
              <AppIcon name="briefcase" size={20} />
              <span>Partner Portal</span>
            </Link>
            <p
              className="mt-1 text-xs"
              style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
            >
              Listings, Bookings &amp; Settlements
            </p>

            <div className="mt-3">
              <label
                htmlFor={regionSelectId}
                className="mb-1 block text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--token-semantic-colors-text-tertiary)' }}
              >
                Operating Region
              </label>
              <select
                id={regionSelectId}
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

          <nav aria-label="Vendor portal navigation" className="flex-1 space-y-1 p-3 app-scroll-region">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors"
                  style={{
                    backgroundColor: active
                      ? 'var(--token-semantic-colors-interaction-primary-default)'
                      : 'transparent',
                    color: active
                      ? 'var(--token-semantic-colors-interaction-on-primary)'
                      : 'var(--token-semantic-colors-text-secondary)',
                  }}
                >
                  <AppIcon name={link.icon} size={16} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          <div
            className="space-y-3 border-t p-4 text-xs"
            style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
          >
            <div className="flex items-center gap-3">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                style={{
                  backgroundColor: 'var(--token-semantic-colors-interaction-primary-default)',
                  color: 'var(--token-semantic-colors-interaction-on-primary)',
                }}
              >
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className="truncate font-semibold"
                  style={{ color: 'var(--token-semantic-colors-text-primary)' }}
                >
                  {displayName}
                </p>
                <p
                  className="truncate text-xs"
                  style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                >
                  {vendor?.status || 'Authenticated Partner'}
                </p>
              </div>
            </div>

            <div
              className="flex items-center justify-between gap-2 border-t pt-2.5"
              style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
            >
              <button
                type="button"
                onClick={() => void openTravelerMode()}
                disabled={switchingToTraveler}
                className="font-semibold hover:underline cursor-pointer disabled:opacity-60"
                style={{ color: 'var(--token-semantic-colors-interaction-primary-default)' }}
              >
                {switchingToTraveler ? 'Switching…' : 'Traveler Mode'}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
                title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border cursor-pointer"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-default)',
                  color: 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                <AppIcon name={isDark ? 'sun' : 'moon'} size={15} />
              </button>
              <button
                type="button"
                onClick={async () => {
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
        </aside>

        <header
          className="sticky top-0 flex items-center justify-between border-b px-4 py-3 safe-pt safe-pl safe-pr md:hidden"
          style={{
            zIndex: 'var(--token-semantic-z-index-dropdown)',
            backgroundColor: 'var(--token-semantic-colors-surface-raised)',
            borderColor: 'var(--token-semantic-colors-border-subtle)',
          }}
        >
          <Link
            href="/vendor"
            className="flex items-center gap-2 text-base font-bold min-w-0"
            style={{ color: 'var(--token-semantic-colors-interaction-primary-default)' }}
          >
            <AppIcon name="briefcase" size={18} />
            <span className="truncate">Partner Portal</span>
          </Link>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
              title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border cursor-pointer"
              style={{
                borderColor: 'var(--token-semantic-colors-border-default)',
                color: 'var(--token-semantic-colors-text-secondary)',
              }}
            >
              <AppIcon name={isDark ? 'sun' : 'moon'} size={16} />
            </button>
            <PwaInstallButton compact />
            <button
              type="button"
              onClick={() => void openTravelerMode()}
              disabled={switchingToTraveler}
              className="text-xs font-semibold cursor-pointer disabled:opacity-60"
              style={{ color: 'var(--token-semantic-colors-interaction-primary-default)' }}
            >
              {switchingToTraveler ? 'Switching…' : 'Traveler Mode'}
            </button>
          </div>
        </header>

        <main className="app-main-container w-full max-w-full flex-1 min-w-0 p-4 sm:p-6">
          {children}
        </main>

        <nav
          aria-label="Business navigation"
          className="fixed inset-x-0 bottom-0 flex items-center justify-around border-t py-2 safe-pb safe-pl safe-pr md:hidden"
          style={{
            zIndex: 'var(--token-semantic-z-index-overlay)',
            backgroundColor: 'var(--token-semantic-colors-surface-raised)',
            borderColor: 'var(--token-semantic-colors-border-subtle)',
            minHeight: 'var(--token-semantic-sizes-bottom-bar-height)',
          }}
        >
          {navLinks.slice(0, 4).map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className="flex flex-col items-center gap-0.5 px-2 py-1 text-xs font-medium min-w-0 flex-1"
                style={{
                  color: active
                    ? 'var(--token-semantic-colors-interaction-primary-default)'
                    : 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                <AppIcon name={link.icon} size={18} />
                <span className="truncate max-w-full">{link.label.split(' ')[0]}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </RoleGuard>
  );
}
