'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { getUserActiveMode } from '@/lib/roleHelpers';
import { usePlatformFlags } from '@/hooks/usePlatformFlags';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from './AppIcon';
import { ScrollableTabs, SegmentedTabs } from './SegmentedControl';

export interface ModeSwitchProps {
  compact?: boolean;
  stretch?: boolean;
  className?: string;
}

export function ModeSwitch({
  compact = false,
  stretch = false,
  className = '',
}: ModeSwitchProps) {
  const router = useRouter();
  const { user, hasVendorAccount, switchActiveMode } = useAuth();
  const [switchingTo, setSwitchingTo] = useState<'customer' | 'vendor' | null>(null);
  const activeMode = getUserActiveMode(user);
  const { marketplaceEnabled, vendorRegistrationEnabled } = usePlatformFlags();
  const isAdminUser = useMemo(() => {
    const r = String(user?.role || '').toLowerCase();
    if (r === 'admin' || r === 'superadmin') return true;
    const rolesArr = Array.isArray(user?.roles) ? user.roles : [];
    return rolesArr.some((item) => {
      const n = String(item).toLowerCase();
      return n === 'admin' || n === 'superadmin';
    });
  }, [user?.role, user?.roles]);

  useEffect(() => {
    if (!marketplaceEnabled || !hasVendorAccount) return;
    router.prefetch('/vendor');
    router.prefetch('/dashboard');
  }, [router, marketplaceEnabled, hasVendorAccount]);

  if (!marketplaceEnabled) {
    return null;
  }

  if (!hasVendorAccount) {
    if (!vendorRegistrationEnabled && !isAdminUser) {
      return null;
    }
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
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--token-domain-colors-business-accent) 14%, transparent)',
            color: 'var(--token-domain-colors-business-accent)',
          }}
        >
          <AppIcon name="store" size={14} />
        </span>
        <span>{compact ? 'Become Partner' : 'Become a Host / Partner'}</span>
        <AppIcon name="chevron-right" size={14} color="var(--token-semantic-colors-text-secondary)" />
      </Link>
    );
  }

  const isTraveler = activeMode !== 'vendor';

  const handleSelect = async (mode: 'customer' | 'vendor') => {
    if (
      switchingTo ||
      (mode === 'customer' && isTraveler) ||
      (mode === 'vendor' && !isTraveler)
    ) {
      return;
    }
    const targetRoute = mode === 'vendor' ? '/vendor' : '/dashboard';
    setSwitchingTo(mode);
    try {
      await switchActiveMode(mode);
      router.push(targetRoute);
    } catch (error) {
      showToast.error(
        'Could not switch modes',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setSwitchingTo(null);
    }
  };

  const tabs: Array<{ key: 'customer' | 'vendor'; label: string; icon: string }> = [
    { key: 'customer', label: 'Traveler', icon: 'plane' },
    { key: 'vendor', label: 'Business', icon: 'store' },
  ];
  const activeKey: 'customer' | 'vendor' = isTraveler ? 'customer' : 'vendor';
  const tabProps = {
    tabs,
    activeKey,
    onChange: handleSelect,
    size: 'sm' as const,
    compact,
    ariaLabel: 'Shell workspace mode',
    className: `${className} ${switchingTo ? 'pointer-events-none opacity-70' : ''}`,
  };

  return stretch ? (
    <SegmentedTabs<'customer' | 'vendor'> {...tabProps} />
  ) : (
    <ScrollableTabs<'customer' | 'vendor'> {...tabProps} />
  );
}

export default ModeSwitch;
