'use client';

import React, { useId, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { useUpdateUserPreferences } from '@/hooks/useUsers';
import { LANGUAGE_OPTIONS, useTranslation } from '@/lib/i18n';
import {
  COMMON_TIMEZONES,
  MARKETPLACE_REGIONS,
  SUPPORTED_CURRENCIES,
  getRegionMeta,
  useRegionStore,
  type MarketplaceRegionCode,
} from '@/stores/region.store';
import { showToast } from '@/stores/toast.store';
import { Button } from '@/design-system/components/Button';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Typography } from '@/design-system/components/Typography';

export interface RegionalSettingsCardProps {
  compact?: boolean;
  onSaved?: () => void;
}

export function RegionalSettingsCard({
  compact = false,
  onSaved,
}: RegionalSettingsCardProps) {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const updatePrefs = useUpdateUserPreferences();
  const { t } = useTranslation();

  const regionCode = useRegionStore((s) => s.regionCode);
  const language = useRegionStore((s) => s.language);
  const currency = useRegionStore((s) => s.currency);
  const timezone = useRegionStore((s) => s.timezone);
  const setRegionCode = useRegionStore((s) => s.setRegionCode);
  const setLanguage = useRegionStore((s) => s.setLanguage);
  const setCurrency = useRegionStore((s) => s.setCurrency);
  const setTimezone = useRegionStore((s) => s.setTimezone);

  const [saving, setSaving] = useState(false);

  const regionId = useId();
  const langId = useId();
  const currId = useId();
  const tzId = useId();

  const activeRegion = getRegionMeta(regionCode);

  const persistRemotePrefs = async (next: {
    currency?: string;
    language?: string;
    timezone?: string;
  }) => {
    if (!isAuthenticated) {
      onSaved?.();
      return;
    }
    setSaving(true);
    try {
      await updatePrefs.mutateAsync({
        ...(next.currency ? { defaultCurrency: next.currency, currency: next.currency } : {}),
        ...(next.language ? { language: next.language } : {}),
        ...(next.timezone ? { timezone: next.timezone } : {}),
      });
      onSaved?.();
    } catch (err: unknown) {
      showToast.error(
        'Preference Sync Error',
        err instanceof Error ? err.message : 'Unable to save regional preferences.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <GlassCard variant="subtle" padding={compact ? 'md' : 'lg'} className="space-y-4">
      <div className="space-y-1">
        <Typography variant="h3" weight="bold" color="textPrimary">
          {t('regional.title')}
        </Typography>
        <Typography variant="caption" color="textSecondary">
          {t('regional.subtitle')}
        </Typography>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor={regionId}
            className="block text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
          >
            {t('regional.region')}
          </label>
          <select
            id={regionId}
            value={regionCode}
            disabled={saving}
            onChange={(e) => {
              const nextRegion = e.target.value as MarketplaceRegionCode;
              const nextMeta = getRegionMeta(nextRegion);
              setRegionCode(nextRegion, queryClient);
              void persistRemotePrefs({ currency: nextMeta.currency });
              showToast.success('Region Updated', `${nextMeta.flag} ${nextMeta.label} (${nextMeta.currency})`);
            }}
            className="w-full rounded-xl border px-3 py-2 text-sm font-medium outline-none"
            style={{
              backgroundColor: 'var(--token-component-colors-input-background)',
              borderColor: 'var(--token-component-colors-input-border)',
              color: 'var(--token-component-colors-input-text)',
            }}
          >
            {MARKETPLACE_REGIONS.map((region) => (
              <option key={region.code} value={region.code}>
                {region.flag} {region.label} ({region.currency})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={langId}
            className="block text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
          >
            {t('regional.language')}
          </label>
          <select
            id={langId}
            value={language}
            disabled={saving}
            onChange={(e) => {
              const nextLang = e.target.value;
              setLanguage(nextLang, queryClient);
              void persistRemotePrefs({ language: nextLang });
            }}
            className="w-full rounded-xl border px-3 py-2 text-sm font-medium outline-none"
            style={{
              backgroundColor: 'var(--token-component-colors-input-background)',
              borderColor: 'var(--token-component-colors-input-border)',
              color: 'var(--token-component-colors-input-text)',
            }}
          >
            {LANGUAGE_OPTIONS.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeLabel} ({lang.label})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={currId}
            className="block text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
          >
            {t('regional.currency')}
          </label>
          <select
            id={currId}
            value={currency}
            disabled={saving}
            onChange={(e) => {
              const nextCurrency = e.target.value;
              setCurrency(nextCurrency, queryClient);
              void persistRemotePrefs({ currency: nextCurrency });
            }}
            className="w-full rounded-xl border px-3 py-2 text-sm font-medium outline-none"
            style={{
              backgroundColor: 'var(--token-component-colors-input-background)',
              borderColor: 'var(--token-component-colors-input-border)',
              color: 'var(--token-component-colors-input-text)',
            }}
          >
            {SUPPORTED_CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={tzId}
            className="block text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
          >
            {t('regional.timezone')}
          </label>
          <select
            id={tzId}
            value={timezone}
            disabled={saving}
            onChange={(e) => {
              const nextTz = e.target.value;
              setTimezone(nextTz);
              void persistRemotePrefs({ timezone: nextTz });
            }}
            className="w-full rounded-xl border px-3 py-2 text-sm font-medium outline-none"
            style={{
              backgroundColor: 'var(--token-component-colors-input-background)',
              borderColor: 'var(--token-component-colors-input-border)',
              color: 'var(--token-component-colors-input-text)',
            }}
          >
            {!COMMON_TIMEZONES.includes(timezone as (typeof COMMON_TIMEZONES)[number]) && (
              <option value={timezone}>{timezone}</option>
            )}
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
        style={{
          borderColor: 'var(--token-semantic-colors-border-light)',
          backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
          color: 'var(--token-semantic-colors-text-secondary)',
        }}
      >
        <span>
          Payment rail: <strong style={{ color: 'var(--token-semantic-colors-text-primary)' }}>{activeRegion.paymentRail}</strong>
        </span>
        <Button
          variant="ghost"
          size="sm"
          disabled={saving}
          onClick={() => {
            const browserTz =
              Intl.DateTimeFormat().resolvedOptions().timeZone ||
              activeRegion.defaultTimezone;
            setTimezone(browserTz);
            void persistRemotePrefs({ timezone: browserTz });
            showToast.info('Timezone Detected', browserTz);
          }}
        >
          Auto-detect Timezone
        </Button>
      </div>
    </GlassCard>
  );
}
