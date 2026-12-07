'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { AppIcon } from '@/design-system/components/AppIcon';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

interface NavigatorWithInstall extends Navigator {
  install?: () => Promise<void>;
  standalone?: boolean;
}

const emptySubscribe = () => () => {};

function getIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as NavigatorWithInstall;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean(nav.standalone)
  );
}

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    const register = () => {
      void navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch(() => {
          // Non-fatal in private browsing or restricted origins
        });
    };

    if (document.readyState === 'complete') {
      register();
    } else {
      window.addEventListener('load', register, { once: true });
      return () => window.removeEventListener('load', register);
    }
  }, []);

  return null;
}

export function PwaInstallButton({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const supportsWebInstall =
    isMounted &&
    typeof window !== 'undefined' &&
    typeof (window.navigator as NavigatorWithInstall).install === 'function';

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setInstalled(true);
      setStatusMessage('TripSplit was installed.');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const standalone = isMounted ? getIsStandalone() : false;
  const canPromptInstall =
    isMounted &&
    !installed &&
    !standalone &&
    (supportsWebInstall || deferredPrompt !== null);

  if (!canPromptInstall) {
    return statusMessage ? (
      <span role="status" className="sr-only">
        {statusMessage}
      </span>
    ) : null;
  }

  const handleInstallClick = async () => {
    if (isBusy) return;
    setIsBusy(true);
    setStatusMessage('');

    try {
      const nav = window.navigator as NavigatorWithInstall;
      if (supportsWebInstall && typeof nav.install === 'function') {
        await nav.install();
        setInstalled(true);
        setStatusMessage('The app was installed or opened.');
      } else if (deferredPrompt) {
        const promptEvent = deferredPrompt;
        setDeferredPrompt(null);
        await promptEvent.prompt();
        const { outcome } = await promptEvent.userChoice;
        if (outcome === 'accepted') {
          setInstalled(true);
          setStatusMessage('The app was installed.');
        } else {
          setStatusMessage('Installation canceled.');
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setStatusMessage('Installation was canceled or could not complete.');
      } else {
        setStatusMessage('Installation could not start.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInstallClick()}
        aria-disabled={isBusy ? 'true' : undefined}
        aria-label="Install TripSplit app"
        className={`inline-flex items-center justify-center rounded-xl border font-semibold transition-colors cursor-pointer ${className}`}
        style={{
          minHeight: 'var(--token-semantic-sizes-touch-target-min)',
          paddingInline: compact
            ? 'var(--token-primitive-spacing-2)'
            : 'var(--token-primitive-spacing-3-5)',
          gap: compact
            ? 'var(--token-primitive-spacing-1)'
            : 'var(--token-primitive-spacing-1-5)',
          fontSize: 'var(--token-semantic-typography-xs-size)',
          backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
          borderColor: 'var(--token-semantic-colors-border-strong)',
          color: 'var(--token-semantic-colors-interaction-primary-default)',
        }}
      >
        <AppIcon name="download" size={compact ? 14 : 15} />
        <span>{isBusy ? 'Installing...' : compact ? 'Install' : 'Install App'}</span>
      </button>
      <span role="status" className="sr-only">
        {statusMessage}
      </span>
    </>
  );
}
