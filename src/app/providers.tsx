'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/features/auth/AuthContext';
import { ThemeProvider } from '@/features/appearance/ThemeProvider';
import { BackgroundPatternProvider } from '@/components/background-patterns';
import { PwaInstallButton, ServiceWorkerRegister } from '@/components/pwa/PwaSupport';
import { AppDialogHost } from '@/design-system/components/AppDialogHost';
import { AppErrorBoundary } from '@/design-system/components/AppErrorBoundary';
import { ToastHost } from '@/design-system/components/ToastHost';
import { ConsentBanner } from '@/components/privacy/ConsentBanner';
import { useRegionStore } from '@/stores/region.store';

export function AppProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    useRegionStore.getState().rehydrate();
  }, []);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 2,
            retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 8000),
          },
          mutations: {
            retry: 0,
          },
        },
      }),
  );

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BackgroundPatternProvider>
            <AppErrorBoundary>
              <ServiceWorkerRegister />
              {children}
              <ConsentBanner />
              <AppDialogHost />
              <ToastHost />
            </AppErrorBoundary>
          </BackgroundPatternProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export { PwaInstallButton };
