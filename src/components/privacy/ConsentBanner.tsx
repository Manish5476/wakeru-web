'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { useUpdateUserConsent, useUserConsent } from '@/hooks/useUsers';
import {
  buildAcceptAllConsent,
  buildRejectNonEssentialConsent,
  CONSENT_CHANGED_EVENT,
  readAnonymousConsent,
  writeAnonymousConsent,
  type ConsentToggleState,
} from '@/lib/consent';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';

function subscribeToAnonymousConsent(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(CONSENT_CHANGED_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(CONSENT_CHANGED_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

function getClientDecisionSnapshot(): boolean {
  return Boolean(readAnonymousConsent()?.hasRecordedDecision);
}

// Keep SSR markup empty until client mounts and inspects localStorage/server consent.
function getServerDecisionSnapshot(): boolean {
  return true;
}

export function ConsentBanner() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const isLoggedIn = Boolean(isAuthenticated && user);

  const localDecisionRecorded = useSyncExternalStore(
    subscribeToAnonymousConsent,
    getClientDecisionSnapshot,
    getServerDecisionSnapshot,
  );
  const syncedAnonymousRef = useRef<string | null>(null);

  const { data: serverConsent, isLoading: consentLoading } =
    useUserConsent(isLoggedIn);
  const { mutateAsync: updateConsent, isPending: isSaving } =
    useUpdateUserConsent();

  // When an anonymous visitor already answered the banner and later signs in,
  // persist that decision server-side if the account has no saved record yet.
  useEffect(() => {
    if (!isLoggedIn || !user?._id || consentLoading || !serverConsent) {
      return;
    }
    if (serverConsent.hasRecordedDecision) {
      writeAnonymousConsent(
        {
          location: serverConsent.location,
          camera: serverConsent.camera,
          contacts: serverConsent.contacts,
          marketing: serverConsent.marketing,
          analytics: serverConsent.analytics,
        },
        serverConsent.source === 'banner' ? 'banner' : 'settings',
      );
      return;
    }

    const pendingLocal = readAnonymousConsent();
    if (!pendingLocal || syncedAnonymousRef.current === user._id) {
      return;
    }
    syncedAnonymousRef.current = user._id;

    void updateConsent({
      location: pendingLocal.location,
      camera: pendingLocal.camera,
      contacts: pendingLocal.contacts,
      marketing: pendingLocal.marketing,
      analytics: pendingLocal.analytics,
      source: pendingLocal.source,
    }).catch(() => {
      syncedAnonymousRef.current = null;
    });
  }, [consentLoading, isLoggedIn, serverConsent, updateConsent, user?._id]);

  if (authLoading) {
    return null;
  }

  // Do not clutter the dedicated consent customization page itself.
  if (pathname?.startsWith('/settings/privacy')) {
    return null;
  }

  const serverDecided = Boolean(isLoggedIn && serverConsent?.hasRecordedDecision);
  if (serverDecided || localDecisionRecorded) {
    return null;
  }

  // Wait briefly for server consent lookup on authenticated pages before popping the banner.
  if (isLoggedIn && consentLoading) {
    return null;
  }

  const saveBannerChoice = async (values: ConsentToggleState) => {
    writeAnonymousConsent(values, 'banner');

    if (isLoggedIn) {
      try {
        await updateConsent({
          ...values,
          source: 'banner',
        });
      } catch {
        // Anonymous localStorage record already captured; banner remains dismissed.
      }
    }
  };

  return (
    <aside
      role="dialog"
      aria-label="Privacy and consent preferences"
      className="fixed inset-x-0 bottom-0 z-50 border-t px-4 py-3.5 shadow-2xl sm:px-6"
      style={{
        borderColor: 'var(--token-semantic-colors-border-default)',
        backgroundColor: 'var(--token-semantic-colors-surface)',
        color: 'var(--token-semantic-colors-text-primary)',
      }}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span
            className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
            style={{
              borderColor: 'var(--token-semantic-colors-border-default)',
              backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
              color: 'var(--token-semantic-colors-interaction-primary-default)',
            }}
          >
            <AppIcon name="shield-check" size={16} />
          </span>
          <div className="space-y-0.5 text-xs sm:text-sm">
            <p className="font-bold">Your privacy under India&apos;s DPDP Act</p>
            <p style={{ color: 'var(--token-semantic-colors-text-secondary)' }}>
              Wakeru keeps optional permissions (Location, Camera/OCR, Contacts, Marketing, and
              Analytics) off by default. Accept all optional features, reject non-essential
              processing, or customize by category.{' '}
              <Link href="/privacy-policy" className="font-semibold underline">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            disabled={isSaving}
            onClick={() => void saveBannerChoice(buildRejectNonEssentialConsent())}
          >
            Reject non-essential
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => router.push('/settings/privacy')}
          >
            Customize
          </Button>
          <Button
            size="sm"
            variant="primary"
            isLoading={isSaving}
            onClick={() => void saveBannerChoice(buildAcceptAllConsent())}
          >
            Accept all
          </Button>
        </div>
      </div>
    </aside>
  );
}
