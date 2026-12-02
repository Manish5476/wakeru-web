'use client';

import React, { useId } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { RoleGuard } from '@/features/auth/RoleGuard';
import { useAuth } from '@/features/auth/AuthContext';
import type { RegionCode } from '@/api/client';

const REGIONS: RegionCode[] = ['IN', 'US', 'EU', 'SEA'];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, regionCode, setRegionCode, logout } = useAuth();
  const regionSelectId = useId();

  const navItems = [
    { href: '/admin', label: 'Overview & Flags' },
    { href: '/admin/businesses', label: 'Businesses & KYC' },
    { href: '/admin/bookings', label: 'Booking Queue' },
    { href: '/admin/reservations', label: 'Reservations' },
    { href: '/admin/vendors', label: 'Vendor Partners' },
    { href: '/admin/media', label: 'Media Moderation' },
    { href: '/admin/reviews/reports', label: 'Reported Reviews' },
    { href: '/admin/campaigns', label: 'Ad Campaigns' },
    { href: '/admin/demand', label: 'Demand Velocity' },
    { href: '/admin/audit-logs', label: 'Audit Logs' },
  ];

  return (
    <RoleGuard allowedRoles={['ADMIN']} portalName="Admin Operations Console">
      <div className="min-h-screen bg-[var(--color-wakeru-surface-muted)] flex flex-col md:flex-row">
        <aside className="w-full md:w-64 bg-[#0f172a] text-white flex-shrink-0 flex flex-col">
          <div className="p-6 border-b border-[#1e293b]">
            <Link href="/admin" className="text-xl font-bold flex items-center gap-2">
              <span>Wakeru Admin</span>
            </Link>
            <p className="text-xs text-slate-400 mt-1">Platform Operations Console</p>
            <div className="mt-3">
              <label
                htmlFor={regionSelectId}
                className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1"
              >
                Region Shard
              </label>
              <select
                id={regionSelectId}
                value={regionCode}
                onChange={async (e) => {
                  await setRegionCode(e.target.value as RegionCode);
                  router.refresh();
                }}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white"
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
            {navItems.map(item => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    active ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-[#1e293b]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-[#1e293b] space-y-2 text-xs">
            {user?.email ? (
              <p className="text-slate-400 truncate">{user.email}</p>
            ) : null}
            <div className="flex items-center justify-between gap-2 pt-1">
              <Link href="/vendor" className="text-slate-400 hover:text-white transition-colors">
                Vendor Portal
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push('/login');
                }}
                className="text-rose-400 hover:underline font-medium"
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
