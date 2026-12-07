'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { useUnreadCount } from '@/hooks/useNotifications';
import { GlobalBackground } from '@/design-system/components/GlobalBackground';
import { AppSidebar } from '@/design-system/components/AppSidebar';
import { GlobalHeader } from '@/design-system/components/GlobalHeader';
import { CustomBottomTabBar } from '@/design-system/components/CustomBottomTabBar';

function TravelerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isInitialized, refreshUser } = useAuth();
  const { data: unreadCount = 0 } = useUnreadCount();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const isPublicJoinRoute = pathname.startsWith('/trips/join');

  useEffect(() => {
    if (isPublicJoinRoute) return;
    if (isInitialized && !isAuthenticated) {
      const nextParam =
        pathname && pathname !== '/dashboard'
          ? `?next=${encodeURIComponent(pathname)}`
          : '';
      router.replace(`/login${nextParam}`);
    }
  }, [isInitialized, isAuthenticated, isPublicJoinRoute, pathname, router]);

  useEffect(() => {
    if (isPublicJoinRoute || typeof window === 'undefined') return;
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        void refreshUser();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [isPublicJoinRoute, refreshUser]);

  if (!isPublicJoinRoute && (!isInitialized || !isAuthenticated)) {
    return (
      <GlobalBackground>
        <div
          className="min-h-dvh flex items-center justify-center p-6 text-sm font-medium"
          style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
        >
          Verifying session...
        </div>
      </GlobalBackground>
    );
  }

  return (
    <GlobalBackground>
      <div data-shell="traveler" className="min-h-dvh flex flex-col">
        <AppSidebar
          collapsed={sidebarCollapsed}
          onToggleCollapsed={() => setSidebarCollapsed((prev) => !prev)}
          mobileOpen={mobileDrawerOpen}
          onMobileClose={() => setMobileDrawerOpen(false)}
        />

        <div
          className={`flex-1 flex flex-col min-h-dvh min-w-0 transition-all duration-300 ease-in-out app-shell-main ${
            sidebarCollapsed ? 'app-shell-main-collapsed' : ''
          }`}
        >
          <GlobalHeader
            onMenuPress={() => setMobileDrawerOpen(true)}
            sidebarCollapsed={sidebarCollapsed}
          />

          <main className="app-main-container flex-1 w-full mx-auto min-w-0 px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
            {children}
          </main>
        </div>

        <CustomBottomTabBar
          unreadCount={unreadCount}
          onMenuPress={() => setMobileDrawerOpen(true)}
        />
      </div>
    </GlobalBackground>
  );
}

export default function TravelerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (pathname === '/') {
    return <>{children}</>;
  }

  return <TravelerShell>{children}</TravelerShell>;
}
