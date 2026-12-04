'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { getUserActiveMode } from '@/lib/roleHelpers';
import { usePlatformFlags } from '@/hooks/usePlatformFlags';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from './AppIcon';

export interface ModeSwitchProps {
  compact?: boolean;
  className?: string;
}

export function ModeSwitch({ compact = false, className = '' }: ModeSwitchProps) {
  const router = useRouter();
  const { user, hasVendorAccount, switchActiveMode } = useAuth();
  const activeMode = getUserActiveMode(user);
  const { marketplaceEnabled } = usePlatformFlags();

  useEffect(() => {
    if (!marketplaceEnabled || !hasVendorAccount) return;
    router.prefetch('/vendor');
    router.prefetch('/dashboard');
  }, [router, marketplaceEnabled, hasVendorAccount]);

  if (!marketplaceEnabled) {
    return null;
  }

  if (!hasVendorAccount) {
    return (
      <Link
        href="/vendor"
        className={`inline-flex items-center gap-2 rounded-full border text-xs font-semibold transition-colors ${className}`}
        style={{
          minHeight: 'var(--token-semantic-sizes-control-md)',
          paddingInline: 'var(--token-primitive-spacing-3)',
          backgroundColor: 'var(--token-semantic-colors-surface-raised)',
          borderColor: 'var(--token-semantic-colors-border-strong)',
          color: 'var(--token-semantic-colors-text-primary)',
        }}
      >
        <span
          aria-hidden="true"
          className="inline-block rounded-full"
          style={{
            width: 'var(--token-primitive-spacing-2)',
            height: 'var(--token-primitive-spacing-2)',
            backgroundColor: 'var(--token-domain-colors-business-accent)',
          }}
        />
        <span>{compact ? 'Become Partner' : 'Become a Host / Partner'}</span>
        <AppIcon name="chevron-right" size={14} color="var(--token-semantic-colors-text-secondary)" />
      </Link>
    );
  }

  const isTraveler = activeMode !== 'vendor';

  const handleSelect = (mode: 'customer' | 'vendor') => {
    if ((mode === 'customer' && isTraveler) || (mode === 'vendor' && !isTraveler)) {
      return;
    }
    const targetRoute = mode === 'vendor' ? '/vendor' : '/dashboard';
    router.push(targetRoute);
    void switchActiveMode(mode).catch(() => {
      showToast.error(
        'Sync Delayed',
        'Could not confirm workspace mode with server yet.',
      );
    });
  };

  return (
    <div
      role="tablist"
      aria-label="Shell workspace mode"
      className={`inline-flex items-center rounded-full border p-0.5 ${className}`}
      style={{
        backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
        borderColor: 'var(--token-semantic-colors-border-default)',
        gap: 'var(--token-primitive-spacing-1)',
      }}
    >
      <button
        type="button"
        role="tab"
        aria-selected={isTraveler}
        onClick={() => handleSelect('customer')}
        className="inline-flex items-center gap-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors"
        style={{
          minHeight: 'var(--token-semantic-sizes-control-sm)',
          paddingInline: compact ? 'var(--token-primitive-spacing-2-5)' : 'var(--token-primitive-spacing-3)',
          backgroundColor: isTraveler
            ? 'var(--token-semantic-colors-interaction-primary-default)'
            : 'transparent',
          color: isTraveler
            ? 'var(--token-semantic-colors-interaction-on-primary)'
            : 'var(--token-semantic-colors-text-secondary)',
        }}
      >
        <AppIcon name="plane" size={13} />
        <span>Traveler</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={!isTraveler}
        onClick={() => handleSelect('vendor')}
        className="inline-flex items-center gap-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors"
        style={{
          minHeight: 'var(--token-semantic-sizes-control-sm)',
          paddingInline: compact ? 'var(--token-primitive-spacing-2-5)' : 'var(--token-primitive-spacing-3)',
          backgroundColor: !isTraveler
            ? 'var(--token-domain-colors-business-accent)'
            : 'transparent',
          color: !isTraveler
            ? 'var(--token-domain-colors-business-on-accent)'
            : 'var(--token-semantic-colors-text-secondary)',
        }}
      >
        <AppIcon name="store" size={13} />
        <span>Business</span>
      </button>
    </div>
  );
}

export default ModeSwitch;
