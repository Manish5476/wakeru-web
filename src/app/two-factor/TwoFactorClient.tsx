'use client';

import React, { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TwoFactorCodeInput } from '@/components/security/TwoFactorCodeInput';
import { useAuth } from '@/features/auth/AuthContext';
import { normalizeApiError } from '@/lib/error';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { GlobalBackground } from '@/design-system/components/GlobalBackground';
import { Input } from '@/design-system/components/Input';
import { Typography } from '@/design-system/components/Typography';

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/dashboard';
  }
  return rawNext;
}

export function TwoFactorClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = useMemo(
    () => getSafeNextPath(searchParams.get('next')),
    [searchParams],
  );

  const { pending2fa, verifyTwoFactor, cancelPendingTwoFactor } = useAuth();

  const [code, setCode] = useState('');
  const [backupCode, setBackupCode] = useState('');
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const handleBackToLogin = () => {
    cancelPendingTwoFactor();
    router.replace('/login');
  };

  const submitVerification = async (
    codeOverride?: string,
    backupOverride?: boolean,
  ) => {
    if (!pending2fa || isSubmitting) return;

    const usingBackup = backupOverride ?? useBackupCode;
    const rawCode = usingBackup ? (codeOverride ?? backupCode) : (codeOverride ?? code);
    const cleaned = usingBackup
      ? rawCode.trim().toUpperCase()
      : rawCode.replace(/\D/g, '');

    if (usingBackup && cleaned.replace(/[\s-]/g, '').length < 6) {
      setErrorMessage('Enter one of your 8-character backup recovery codes.');
      return;
    }

    if (!usingBackup && cleaned.length !== 6) {
      setErrorMessage('Enter the 6-digit code from your authenticator app.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setErrorCode(null);

    try {
      const result = await verifyTwoFactor(pending2fa.token, cleaned, usingBackup);
      if (result?.usedBackupCode) {
        const remaining = result.backupCodesRemaining ?? 0;
        showToast.info(
          'Recovery Code Used',
          remaining === 1
            ? '1 recovery code remaining. Consider regenerating codes in Privacy & Security.'
            : `${remaining} recovery codes remaining.`,
        );
      }

      if (result?.user && !result.user.hasPassword) {
        router.replace(
          nextPath !== '/dashboard'
            ? `/set-password?next=${encodeURIComponent(nextPath)}`
            : '/set-password',
        );
      } else {
        router.replace(nextPath);
      }
    } catch (err: unknown) {
      const normalized = normalizeApiError(err);
      setErrorMessage(normalized.message);
      setErrorCode(normalized.code || null);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!pending2fa) {
    return (
      <GlobalBackground>
        <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-md">
            <Card variant="outlined" padding="lg" className="space-y-4">
              <Typography variant="title" weight="bold" color="textPrimary">
                Verification Session Required
              </Typography>
              <Typography variant="bodySm" color="textSecondary">
                Sign in with your email or Google account to start a two-factor verification session.
              </Typography>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={() => router.replace('/login')}
              >
                Go to Sign In
              </Button>
            </Card>
          </div>
        </div>
      </GlobalBackground>
    );
  }

  const isSessionExpired = errorCode === 'PENDING_2FA_EXPIRED';
  const isLocked =
    errorCode === 'TWO_FA_LOCKED' || errorCode === 'TWO_FA_RATE_LIMITED';
  const showClockDriftHelp =
    errorCode === 'CLOCK_DRIFT_DETECTED' ||
    errorCode === 'INVALID_2FA_CODE' ||
    errorCode === 'CODE_REPLAYED';

  return (
    <GlobalBackground>
      <div className="min-h-screen w-full flex flex-col">
        <header
          className="flex items-center justify-between px-4 py-3.5 border-b"
          style={{
            backgroundColor: 'var(--token-semantic-colors-surface-default)',
            borderColor: 'var(--token-semantic-colors-border-default)',
          }}
        >
          <button
            type="button"
            onClick={handleBackToLogin}
            aria-label="Cancel two-factor sign in"
            className="p-2 rounded-lg cursor-pointer"
            style={{ color: 'var(--token-semantic-colors-text-primary)' }}
          >
            <AppIcon name="arrow-left" size={20} />
          </button>
          <Typography variant="subtitle" weight="bold" color="textPrimary">
            Two-Factor Verification
          </Typography>
          <div className="w-9" />
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-md">
            <Card variant="outlined" padding="lg" className="space-y-5">
              <div className="flex flex-col items-center text-center space-y-3">
                <div
                  className="inline-flex items-center justify-center rounded-full border"
                  style={{
                    width: 'var(--token-semantic-sizes-avatar-xl)',
                    height: 'var(--token-semantic-sizes-avatar-xl)',
                    backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                    color: 'var(--token-semantic-colors-interaction-primary-default)',
                  }}
                >
                  <AppIcon name="shield-check" size={28} />
                </div>

                <Typography variant="title" weight="bold" color="textPrimary" align="center">
                  {useBackupCode
                    ? 'Enter a Recovery Code'
                    : 'Enter Authenticator Code'}
                </Typography>

                <Typography variant="bodySm" color="textSecondary" align="center">
                  {useBackupCode
                    ? `Use one of your saved 8-character backup codes${pending2fa.email ? ` for ${pending2fa.email}` : ''}.`
                    : `Enter the 6-digit code shown in your authenticator app${pending2fa.email ? ` for ${pending2fa.email}` : ''}.`}
                </Typography>
              </div>

              {errorMessage ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border p-3"
                  style={{
                    backgroundColor: 'var(--token-semantic-colors-feedback-error-background)',
                    borderColor: 'var(--token-semantic-colors-feedback-error-border)',
                    color: 'var(--token-semantic-colors-feedback-error-text)',
                  }}
                >
                  <AppIcon name="circle-alert" size={18} className="shrink-0 mt-0.5" />
                  <Typography variant="caption" color="danger">
                    {errorMessage}
                  </Typography>
                </div>
              ) : null}

              {showClockDriftHelp && !useBackupCode ? (
                <div
                  className="flex items-start gap-2.5 rounded-xl border p-3"
                  style={{
                    backgroundColor: 'var(--token-semantic-colors-surface-elevated)',
                    borderColor: 'var(--token-semantic-colors-border-default)',
                  }}
                >
                  <AppIcon
                    name="clock"
                    size={16}
                    className="shrink-0 mt-0.5"
                    color="var(--token-semantic-colors-text-secondary)"
                  />
                  <Typography variant="caption" color="textSecondary">
                    Codes change every 30 seconds. Make sure your device time is set to automatic before entering the next code.
                  </Typography>
                </div>
              ) : null}

              {useBackupCode ? (
                <Input
                  label="Recovery Code"
                  placeholder="XXXX-XXXX"
                  autoComplete="off"
                  spellCheck={false}
                  disabled={isSubmitting || isSessionExpired || isLocked}
                  value={backupCode}
                  onChangeText={(text) => {
                    setBackupCode(text.toUpperCase());
                    if (errorMessage) setErrorMessage(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void submitVerification(backupCode, true);
                    }
                  }}
                />
              ) : (
                <TwoFactorCodeInput
                  value={code}
                  onChange={(next) => {
                    setCode(next);
                    if (errorMessage) {
                      setErrorMessage(null);
                      setErrorCode(null);
                    }
                  }}
                  onComplete={(completed) => {
                    if (!isSessionExpired && !isLocked) {
                      void submitVerification(completed, false);
                    }
                  }}
                  disabled={isSubmitting || isSessionExpired || isLocked}
                  autoFocus
                />
              )}

              {isSessionExpired ? (
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={handleBackToLogin}
                >
                  Back to Sign In
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={isSubmitting}
                  disabled={
                    isSubmitting ||
                    isLocked ||
                    (useBackupCode
                      ? backupCode.replace(/[\s-]/g, '').length < 6
                      : code.replace(/\D/g, '').length !== 6)
                  }
                  onClick={() => void submitVerification()}
                >
                  {useBackupCode ? 'Verify Recovery Code' : 'Verify & Sign In'}
                </Button>
              )}

              <div className="flex justify-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setErrorMessage(null);
                    setErrorCode(null);
                    setUseBackupCode((prev) => !prev);
                  }}
                >
                  {useBackupCode
                    ? 'Use 6-digit authenticator code instead'
                    : 'Use a backup code'}
                </Button>
              </div>
            </Card>
          </div>
        </main>
      </div>
    </GlobalBackground>
  );
}
