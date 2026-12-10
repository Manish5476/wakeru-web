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
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Typography } from '@/design-system/components/Typography';

export interface RegionalSettingsCardProps {
  compact?: boolean;
  onSaved?: () => void;
}

const TOKEN_LABEL_STYLE: React.CSSProperties = {
  fontSize: 'var(--token-semantic-typography-overline-size)',
  letterSpacing: 'var(--token-primitive-letter-spacing-label)',
  color: 'var(--token-semantic-colors-text-secondary)',
};

const TOKEN_SELECT_STYLE: React.CSSProperties = {
  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
  borderRadius: 'var(--token-semantic-radii-control)',
  backgroundColor: 'var(--token-component-colors-input-background)',
  borderColor: 'var(--token-component-colors-input-border)',
  color: 'var(--token-component-colors-input-text)',
  fontSize: 'var(--token-semantic-typography-body-size)',
  outlineColor: 'var(--token-component-colors-input-focus)',
};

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

  const headingId = useId();
  const regionId = useId();
  const langId = useId();
  const currId = useId();
  const tzId = useId();

  const activeRegion = getRegionMeta(regionCode);
  const isBusy = saving || updatePrefs.isPending;

  const hasCustomTimezone =
    Boolean(timezone) &&
    !COMMON_TIMEZONES.includes(timezone as (typeof COMMON_TIMEZONES)[number]);

  const persistRemotePrefs = async (
    next: {
      currency?: string;
      language?: string;
      timezone?: string;
    },
    feedback?: { title: string; message: string },
  ) => {
    if (!isAuthenticated) {
      if (feedback) showToast.success(feedback.title, feedback.message);
      onSaved?.();
      return;
    }

    setSaving(true);
    try {
      await updatePrefs.mutateAsync({
        ...(next.currency
          ? { defaultCurrency: next.currency, currency: next.currency }
          : {}),
        ...(next.language ? { language: next.language } : {}),
        ...(next.timezone ? { timezone: next.timezone } : {}),
      });
      if (feedback) showToast.success(feedback.title, feedback.message);
      onSaved?.();
    } catch (err: unknown) {
      showToast.error(
        'Preference Sync Error',
        err instanceof Error
          ? err.message
          : 'Unable to save regional preferences.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAutoDetectTimezone = () => {
    let browserTz = activeRegion.defaultTimezone;
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) browserTz = detected;
    } catch {
      // Fallback to active region default timezone
    }

    if (browserTz === timezone) {
      showToast.info('Timezone Up to Date', browserTz);
      return;
    }

    setTimezone(browserTz);
    void persistRemotePrefs(
      { timezone: browserTz },
      { title: 'Timezone Updated', message: browserTz },
    );
  };

  return (
    <Card
      variant="outlined"
      padding={compact ? 'md' : 'lg'}
      aria-labelledby={headingId}
      className="space-y-4"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center border"
            style={{
              borderRadius: 'var(--token-semantic-radii-control)',
              borderColor: 'var(--token-semantic-colors-border-subtle)',
              backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
              color: 'var(--token-semantic-colors-interaction-primary-default)',
            }}
          >
            <AppIcon name="globe" size={17} />
          </span>

          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <Typography
                id={headingId}
                variant="h3"
                weight="bold"
                color="textPrimary"
              >
                {t('regional.title')}
              </Typography>
              {isBusy ? (
                <span
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-1.5 text-xs font-medium"
                  style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
                >
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Saving…
                </span>
              ) : null}
            </div>
            <Typography variant="caption" color="textSecondary" className="block">
              {t('regional.subtitle')}
            </Typography>
          </div>
        </div>

        <Badge variant="neutral" size="sm">
          {activeRegion.flag} {activeRegion.code} · {currency}
        </Badge>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor={regionId}
            className="block font-semibold uppercase"
            style={TOKEN_LABEL_STYLE}
          >
            {t('regional.region')}
          </label>
          <select
            id={regionId}
            value={regionCode}
            disabled={isBusy}
            onChange={(e) => {
              const nextRegion = e.target.value as MarketplaceRegionCode;
              const nextMeta = getRegionMeta(nextRegion);
              setRegionCode(nextRegion, queryClient);
              void persistRemotePrefs(
                { currency: nextMeta.currency },
                {
                  title: 'Region Updated',
                  message: `${nextMeta.flag} ${nextMeta.label} (${nextMeta.currency})`,
                },
              );
            }}
            className="w-full border px-3 py-2 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            style={TOKEN_SELECT_STYLE}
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
            className="block font-semibold uppercase"
            style={TOKEN_LABEL_STYLE}
          >
            {t('regional.language')}
          </label>
          <select
            id={langId}
            value={language}
            disabled={isBusy}
            onChange={(e) => {
              const nextLang = e.target.value;
              const matched = LANGUAGE_OPTIONS.find((item) => item.code === nextLang);
              setLanguage(nextLang, queryClient);
              void persistRemotePrefs(
                { language: nextLang },
                {
                  title: 'Language Updated',
                  message: matched
                    ? `${matched.nativeLabel} (${matched.label})`
                    : nextLang,
                },
              );
            }}
            className="w-full border px-3 py-2 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            style={TOKEN_SELECT_STYLE}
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
            className="block font-semibold uppercase"
            style={TOKEN_LABEL_STYLE}
          >
            {t('regional.currency')}
          </label>
          <select
            id={currId}
            value={currency}
            disabled={isBusy}
            onChange={(e) => {
              const nextCurrency = e.target.value;
              setCurrency(nextCurrency, queryClient);
              void persistRemotePrefs(
                { currency: nextCurrency },
                { title: 'Currency Updated', message: nextCurrency },
              );
            }}
            className="w-full border px-3 py-2 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            style={TOKEN_SELECT_STYLE}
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
            className="block font-semibold uppercase"
            style={TOKEN_LABEL_STYLE}
          >
            {t('regional.timezone')}
          </label>
          <select
            id={tzId}
            value={timezone}
            disabled={isBusy}
            onChange={(e) => {
              const nextTz = e.target.value;
              setTimezone(nextTz);
              void persistRemotePrefs(
                { timezone: nextTz },
                { title: 'Timezone Updated', message: nextTz },
              );
            }}
            className="w-full border px-3 py-2 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            style={TOKEN_SELECT_STYLE}
          >
            {hasCustomTimezone ? (
              <option value={timezone}>{timezone}</option>
            ) : null}
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Footer Strip: Payment Rail + Timezone Auto-Detect */}
      <div
        className="flex flex-wrap items-center justify-between gap-2.5 border px-3.5 py-2.5"
        style={{
          borderRadius: 'var(--token-semantic-radii-control)',
          borderColor: 'var(--token-semantic-colors-border-subtle)',
          backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
          fontSize: 'var(--token-semantic-typography-caption-size)',
          color: 'var(--token-semantic-colors-text-secondary)',
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <AppIcon
            name="credit-card"
            size={14}
            color="var(--token-semantic-colors-text-tertiary)"
          />
          <span>
            Payment rail:{' '}
            <strong style={{ color: 'var(--token-semantic-colors-text-primary)' }}>
              {activeRegion.paymentRail}
            </strong>
          </span>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={isBusy}
          leftIcon={<AppIcon name="clock" size={14} />}
          onClick={handleAutoDetectTimezone}
        >
          Auto-detect Timezone
        </Button>
      </div>
    </Card>
  );
}

// 'use client';

// import React, { useId, useState } from 'react';
// import { useQueryClient } from '@tanstack/react-query';
// import { useAuth } from '@/features/auth/AuthContext';
// import { useUpdateUserPreferences } from '@/hooks/useUsers';
// import { LANGUAGE_OPTIONS, useTranslation } from '@/lib/i18n';
// import {
//   COMMON_TIMEZONES,
//   MARKETPLACE_REGIONS,
//   SUPPORTED_CURRENCIES,
//   getRegionMeta,
//   useRegionStore,
//   type MarketplaceRegionCode,
// } from '@/stores/region.store';
// import { showToast } from '@/stores/toast.store';
// import { Button } from '@/design-system/components/Button';
// import { GlassCard } from '@/design-system/components/GlassCard';
// import { Typography } from '@/design-system/components/Typography';

// export interface RegionalSettingsCardProps {
//   compact?: boolean;
//   onSaved?: () => void;
// }

// export function RegionalSettingsCard({
//   compact = false,
//   onSaved,
// }: RegionalSettingsCardProps) {
//   const queryClient = useQueryClient();
//   const { isAuthenticated } = useAuth();
//   const updatePrefs = useUpdateUserPreferences();
//   const { t } = useTranslation();

//   const regionCode = useRegionStore((s) => s.regionCode);
//   const language = useRegionStore((s) => s.language);
//   const currency = useRegionStore((s) => s.currency);
//   const timezone = useRegionStore((s) => s.timezone);
//   const setRegionCode = useRegionStore((s) => s.setRegionCode);
//   const setLanguage = useRegionStore((s) => s.setLanguage);
//   const setCurrency = useRegionStore((s) => s.setCurrency);
//   const setTimezone = useRegionStore((s) => s.setTimezone);

//   const [saving, setSaving] = useState(false);

//   const regionId = useId();
//   const langId = useId();
//   const currId = useId();
//   const tzId = useId();

//   const activeRegion = getRegionMeta(regionCode);

//   const persistRemotePrefs = async (next: {
//     currency?: string;
//     language?: string;
//     timezone?: string;
//   }) => {
//     if (!isAuthenticated) {
//       onSaved?.();
//       return;
//     }
//     setSaving(true);
//     try {
//       await updatePrefs.mutateAsync({
//         ...(next.currency ? { defaultCurrency: next.currency, currency: next.currency } : {}),
//         ...(next.language ? { language: next.language } : {}),
//         ...(next.timezone ? { timezone: next.timezone } : {}),
//       });
//       onSaved?.();
//     } catch (err: unknown) {
//       showToast.error(
//         'Preference Sync Error',
//         err instanceof Error ? err.message : 'Unable to save regional preferences.',
//       );
//     } finally {
//       setSaving(false);
//     }
//   };

//   return (
//     <GlassCard variant="subtle" padding={compact ? 'md' : 'lg'} className="space-y-4">
//       <div className="space-y-1">
//         <Typography variant="h3" weight="bold" color="textPrimary">
//           {t('regional.title')}
//         </Typography>
//         <Typography variant="caption" color="textSecondary">
//           {t('regional.subtitle')}
//         </Typography>
//       </div>

//       <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//         <div className="space-y-1.5">
//           <label
//             htmlFor={regionId}
//             className="block text-xs font-semibold uppercase tracking-wider"
//             style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
//           >
//             {t('regional.region')}
//           </label>
//           <select
//             id={regionId}
//             value={regionCode}
//             disabled={saving}
//             onChange={(e) => {
//               const nextRegion = e.target.value as MarketplaceRegionCode;
//               const nextMeta = getRegionMeta(nextRegion);
//               setRegionCode(nextRegion, queryClient);
//               void persistRemotePrefs({ currency: nextMeta.currency });
//               showToast.success('Region Updated', `${nextMeta.flag} ${nextMeta.label} (${nextMeta.currency})`);
//             }}
//             className="w-full rounded-xl border px-3 py-2 text-sm font-medium outline-none"
//             style={{
//               backgroundColor: 'var(--token-component-colors-input-background)',
//               borderColor: 'var(--token-component-colors-input-border)',
//               color: 'var(--token-component-colors-input-text)',
//             }}
//           >
//             {MARKETPLACE_REGIONS.map((region) => (
//               <option key={region.code} value={region.code}>
//                 {region.flag} {region.label} ({region.currency})
//               </option>
//             ))}
//           </select>
//         </div>

//         <div className="space-y-1.5">
//           <label
//             htmlFor={langId}
//             className="block text-xs font-semibold uppercase tracking-wider"
//             style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
//           >
//             {t('regional.language')}
//           </label>
//           <select
//             id={langId}
//             value={language}
//             disabled={saving}
//             onChange={(e) => {
//               const nextLang = e.target.value;
//               setLanguage(nextLang, queryClient);
//               void persistRemotePrefs({ language: nextLang });
//             }}
//             className="w-full rounded-xl border px-3 py-2 text-sm font-medium outline-none"
//             style={{
//               backgroundColor: 'var(--token-component-colors-input-background)',
//               borderColor: 'var(--token-component-colors-input-border)',
//               color: 'var(--token-component-colors-input-text)',
//             }}
//           >
//             {LANGUAGE_OPTIONS.map((lang) => (
//               <option key={lang.code} value={lang.code}>
//                 {lang.nativeLabel} ({lang.label})
//               </option>
//             ))}
//           </select>
//         </div>

//         <div className="space-y-1.5">
//           <label
//             htmlFor={currId}
//             className="block text-xs font-semibold uppercase tracking-wider"
//             style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
//           >
//             {t('regional.currency')}
//           </label>
//           <select
//             id={currId}
//             value={currency}
//             disabled={saving}
//             onChange={(e) => {
//               const nextCurrency = e.target.value;
//               setCurrency(nextCurrency, queryClient);
//               void persistRemotePrefs({ currency: nextCurrency });
//             }}
//             className="w-full rounded-xl border px-3 py-2 text-sm font-medium outline-none"
//             style={{
//               backgroundColor: 'var(--token-component-colors-input-background)',
//               borderColor: 'var(--token-component-colors-input-border)',
//               color: 'var(--token-component-colors-input-text)',
//             }}
//           >
//             {SUPPORTED_CURRENCIES.map((code) => (
//               <option key={code} value={code}>
//                 {code}
//               </option>
//             ))}
//           </select>
//         </div>

//         <div className="space-y-1.5">
//           <label
//             htmlFor={tzId}
//             className="block text-xs font-semibold uppercase tracking-wider"
//             style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
//           >
//             {t('regional.timezone')}
//           </label>
//           <select
//             id={tzId}
//             value={timezone}
//             disabled={saving}
//             onChange={(e) => {
//               const nextTz = e.target.value;
//               setTimezone(nextTz);
//               void persistRemotePrefs({ timezone: nextTz });
//             }}
//             className="w-full rounded-xl border px-3 py-2 text-sm font-medium outline-none"
//             style={{
//               backgroundColor: 'var(--token-component-colors-input-background)',
//               borderColor: 'var(--token-component-colors-input-border)',
//               color: 'var(--token-component-colors-input-text)',
//             }}
//           >
//             {!COMMON_TIMEZONES.includes(timezone as (typeof COMMON_TIMEZONES)[number]) && (
//               <option value={timezone}>{timezone}</option>
//             )}
//             {COMMON_TIMEZONES.map((tz) => (
//               <option key={tz} value={tz}>
//                 {tz}
//               </option>
//             ))}
//           </select>
//         </div>
//       </div>

//       <div
//         className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
//         style={{
//           borderColor: 'var(--token-semantic-colors-border-light)',
//           backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
//           color: 'var(--token-semantic-colors-text-secondary)',
//         }}
//       >
//         <span>
//           Payment rail: <strong style={{ color: 'var(--token-semantic-colors-text-primary)' }}>{activeRegion.paymentRail}</strong>
//         </span>
//         <Button
//           variant="ghost"
//           size="sm"
//           disabled={saving}
//           onClick={() => {
//             const browserTz =
//               Intl.DateTimeFormat().resolvedOptions().timeZone ||
//               activeRegion.defaultTimezone;
//             setTimezone(browserTz);
//             void persistRemotePrefs({ timezone: browserTz });
//             showToast.info('Timezone Detected', browserTz);
//           }}
//         >
//           Auto-detect Timezone
//         </Button>
//       </div>
//     </GlassCard>
//   );
// }
