'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { normalizeApiError } from '@/lib/error';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { GlassCard } from '@/design-system/components/GlassCard';
import { GlobalBackground } from '@/design-system/components/GlobalBackground';
import { Typography } from '@/design-system/components/Typography';

export function VerifyEmailClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const nextParam = searchParams.get('next') || '';

  const { resendVerificationEmail } = useAuth();
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;
    setIsResending(true);
    try {
      await resendVerificationEmail(email);
      showToast.success(
        'Email Sent!',
        `A fresh verification link has been sent to ${email || 'your account email'}.`,
      );
      setCooldown(60);
    } catch (err: unknown) {
      const normalized = normalizeApiError(err);
      showToast.error('Resend Failed', normalized.message);
    } finally {
      setIsResending(false);
    }
  };

  const handleProceedToLogin = () => {
    const query = new URLSearchParams();
    if (email) query.set('email', email);
    if (nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')) {
      query.set('next', nextParam);
    }
    const qs = query.toString();
    router.replace(qs ? `/login?${qs}` : '/login');
  };

  return (
    <GlobalBackground>
      <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md">
          <GlassCard padding="xl" variant="prominent">
            <div className="flex flex-col items-center text-center space-y-5">
              <div
                className="inline-flex items-center justify-center rounded-full"
                style={{
                  width: 'var(--token-semantic-sizes-avatar-xl)',
                  height: 'var(--token-semantic-sizes-avatar-xl)',
                  backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                  color: 'var(--token-semantic-colors-interaction-primary-default)',
                }}
              >
                <AppIcon name="mail" size={32} />
              </div>

              <div className="space-y-2 w-full">
                <Typography variant="h2" weight="bold" color="textPrimary" align="center">
                  Verify Your Email
                </Typography>
                <Typography variant="bodySm" color="textSecondary" align="center">
                  We have sent a verification link to:
                </Typography>

                <div
                  className="mx-auto inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 max-w-full"
                  style={{
                    backgroundColor: 'var(--token-semantic-colors-surface-elevated)',
                    borderColor: 'var(--token-semantic-colors-border-default)',
                  }}
                >
                  <AppIcon
                    name="mail"
                    size={16}
                    color="var(--token-semantic-colors-interaction-primary-default)"
                  />
                  <Typography variant="bodySm" weight="bold" color="textPrimary" truncate>
                    {email || 'your account email'}
                  </Typography>
                </div>
              </div>

              <div
                className="w-full flex items-start gap-2.5 rounded-xl border p-3.5 text-left"
                style={{
                  backgroundColor: 'var(--token-semantic-colors-feedback-info-background)',
                  borderColor: 'var(--token-semantic-colors-feedback-info-border)',
                  color: 'var(--token-semantic-colors-feedback-info-text)',
                }}
              >
                <AppIcon name="info" size={18} className="shrink-0 mt-0.5" />
                <Typography variant="caption" color="info">
                  Please check your inbox (and spam folder) and click the link to activate your account. You cannot log in until your email is verified.
                </Typography>
              </div>

              <div className="w-full space-y-3 pt-1">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={handleProceedToLogin}
                  rightIcon={<AppIcon name="arrow-right" size={18} />}
                >
                  I Have Verified My Email • Log In
                </Button>

                <Button
                  variant="outline"
                  size="md"
                  fullWidth
                  loading={isResending}
                  disabled={isResending || cooldown > 0}
                  onClick={() => void handleResend()}
                  leftIcon={<AppIcon name="refresh-cw" size={16} />}
                >
                  {cooldown > 0
                    ? `Resend email in ${cooldown}s`
                    : 'Resend Verification Email'}
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  fullWidth
                  onClick={() => router.replace('/login')}
                  leftIcon={<AppIcon name="arrow-left" size={14} />}
                >
                  Back to Sign In
                </Button>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </GlobalBackground>
  );
}
