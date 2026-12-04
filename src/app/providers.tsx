'use client';

import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/features/auth/AuthContext';
import { ThemeProvider } from '@/features/appearance/ThemeProvider';
import { PwaInstallButton, ServiceWorkerRegister } from '@/components/pwa/PwaSupport';
import { AppDialogHost } from '@/design-system/components/AppDialogHost';
import { AppErrorBoundary } from '@/design-system/components/AppErrorBoundary';
import { ToastHost } from '@/design-system/components/ToastHost';

export function AppProviders({ children }: { children: ReactNode }) {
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
          <AppErrorBoundary>
            <ServiceWorkerRegister />
            {children}
            <AppDialogHost />
            <ToastHost />
          </AppErrorBoundary>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export { PwaInstallButton };
