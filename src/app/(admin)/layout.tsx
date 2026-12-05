import React from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/features/admin/AdminShell';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '@/server/auth';
import { verifyAdminFromServerCookies } from '@/server/adminGuard';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const store = await cookies();
  const hasToken =
    Boolean(store.get(ACCESS_TOKEN_COOKIE)?.value) ||
    Boolean(store.get(REFRESH_TOKEN_COOKIE)?.value);

  if (!hasToken) {
    redirect('/login?next=/admin');
  }

  const check = await verifyAdminFromServerCookies();
  if (!check.authorized && !check.unreachable) {
    if (check.status === 401) {
      redirect('/login?next=/admin');
    }
    redirect('/dashboard');
  }

  return <AdminShell>{children}</AdminShell>;
}
