'use client';

import React, { useId } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { RoleGuard } from '@/features/auth/RoleGuard';
import { useAuth } from '@/features/auth/AuthContext';
import type { RegionCode } from '@/api/client';

const REGIONS: RegionCode[] = ['IN', 'US', 'EU', 'SEA'];

export function VendorShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, vendor, regionCode, setRegionCode, logout } = useAuth();
  const regionSelectId = useId();

  const displayName =
    vendor?.name || user?.displayName || user?.name || user?.email || 'Vendor Partner';
  const initials = displayName.charAt(0).toUpperCase();

  const navLinks = [
    { href: '/vendor', label: 'My Businesses' },
    { href: '/vendor/organization', label: 'Organization Portfolio' },
    { href: '/vendor/payouts', label: 'Wallet, Payouts & GST' },
    { href: '/vendor/businesses/create', label: '+ Add Business' },
  ];

  return (
    <RoleGuard allowedRoles={['VENDOR', 'ADMIN']} portalName="Vendor Partner Portal">
      <div className="min-h-screen bg-[var(--color-wakeru-surface-muted)] flex flex-col md:flex-row">
        <aside className="w-full md:w-64 bg-[var(--color-wakeru-surface-elevated)] border-r border-[var(--color-wakeru-border)] flex-shrink-0 flex flex-col">
          <div className="p-6 border-b border-[var(--color-wakeru-border)]">
            <Link href="/vendor" className="text-xl font-bold text-[var(--color-wakeru-text-primary)]">
              Vendor Portal
            </Link>
            <p className="text-xs text-[var(--color-wakeru-text-secondary)] mt-1">
              Wakeru Marketplace v2.0
            </p>
            <div className="mt-3">
              <label
                htmlFor={regionSelectId}
                className="block text-[10px] font-bold uppercase tracking-wider text-[var(--color-wakeru-text-tertiary)] mb-1"
              >
                Active Region Shard
              </label>
              <select
                id={regionSelectId}
                value={regionCode}
                onChange={async (e) => {
                  await setRegionCode(e.target.value as RegionCode);
                  router.refresh();
                }}
                className="w-full rounded-md border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-wakeru-text-primary)]"
              >
                {REGIONS.map(r => (
                  <option key={r} value={r}>
                    {r} Region
                  </option>
                ))}
              </select>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {navLinks.map(link => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[var(--color-wakeru-primary)] text-white'
                      : 'text-[var(--color-wakeru-text-secondary)] hover:bg-[var(--color-wakeru-surface-muted)] hover:text-[var(--color-wakeru-text-primary)]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-[var(--color-wakeru-border)] space-y-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-[var(--color-wakeru-primary)] text-white flex items-center justify-center text-xs font-bold">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium truncate text-[var(--color-wakeru-text-primary)]">
                  {displayName}
                </p>
                <p className="text-[11px] truncate text-[var(--color-wakeru-text-secondary)]">
                  {vendor?.status || 'Authenticated Partner'}
                </p>
              </div>
            </div>
            <div className="pt-2 border-t border-[var(--color-wakeru-border)] flex items-center justify-between gap-2">
              <Link
                href="/trips"
                className="text-[var(--color-wakeru-text-secondary)] hover:text-[var(--color-wakeru-primary)] transition-colors"
              >
                Traveler Hub
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push('/login');
                }}
                className="text-rose-600 hover:underline font-medium"
              >
                Sign Out
              </button>
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto bg-[var(--color-wakeru-bg)]">
          {children}
        </main>
      </div>
    </RoleGuard>
  );
}
