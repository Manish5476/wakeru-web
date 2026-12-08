'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthSplitShell } from '@/components/auth/AuthSplitShell';
import { useAuth } from '@/features/auth/AuthContext';
import { normalizeApiError } from '@/lib/error';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Input } from '@/design-system/components/Input';
import { Typography } from '@/design-system/components/Typography';

const RECOVERY_FEATURES = [
  {
    icon: 'lock' as const,
    title: 'Encrypted Security',
    desc: 'Protected reset links sent directly to your verified address.',
  },
  {
    icon: 'clock' as const,
    title: 'Fast 1-Min Reset',
    desc: 'Restore full access to your split accounts immediately.',
  },
  {
    icon: 'shield-check' as const,
    title: 'Data Safe & Sound',
    desc: 'All your past and present group trip ledger data stays safe.',
  },
];

export function ForgotPasswordClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { forgotPassword, error, clearError } = useAuth();

  const [email, setEmail] = useState(() => searchParams.get('email') || '');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      showToast.warning('Email Required', 'Please enter your email address.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      showToast.warning('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      await forgotPassword(trimmedEmail);
      showToast.success(
        'Reset Email Sent',
        'Check your inbox for password reset instructions.',
      );
      setIsSuccess(true);
    } catch (err: unknown) {
      const normalized = normalizeApiError(err);
      showToast.error('Reset Request Failed', normalized.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthSplitShell
      headlineAccent="Quick Recovery."
      headlineMain="Back on Track."
      subheadline="Reset your credentials securely and jump right back into your active trip expenses."
      badgeLabel="RECOVERY"
      pattern="rings"
      formPattern="sun"
      features={RECOVERY_FEATURES}
    >
      {isSuccess ? (
        <div className="space-y-5 text-center">
          <div
            className="mx-auto inline-flex items-center justify-center rounded-full border"
            style={{
              width: 'var(--token-semantic-sizes-avatar-xl)',
              height: 'var(--token-semantic-sizes-avatar-xl)',
              backgroundColor: 'var(--token-semantic-colors-feedback-success-background)',
              borderColor: 'var(--token-semantic-colors-feedback-success-border)',
              color: 'var(--token-semantic-colors-feedback-success-text)',
            }}
          >
            <AppIcon name="mail" size={28} />
          </div>

          <div className="space-y-2">
            <Typography variant="h2" weight="bold" color="textPrimary" align="center">
              Reset Link Dispatched
            </Typography>
            <Typography variant="bodySm" color="textSecondary" align="center">
              We&apos;ve sent password reset instructions to{' '}
              <span className="font-semibold">{email.trim()}</span>. Check your inbox and spam folder.
            </Typography>
          </div>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => router.replace('/login')}
            leftIcon={<AppIcon name="arrow-left" size={18} />}
          >
            Back to Log In
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="space-y-1.5">
            <Typography variant="h2" weight="bold" color="textPrimary">
              Forgot password?
            </Typography>
            <Typography variant="bodySm" color="textSecondary">
              Enter the email linked to your account and we&apos;ll send a secure reset link.
            </Typography>
          </div>

          {error ? (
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
                {error}
              </Typography>
            </div>
          ) : null}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <Input
              id="forgot-email"
              name="email"
              label="Email Address"
              type="email"
              autoComplete="email"
              spellCheck={false}
              autoCapitalize="none"
              enterKeyHint="done"
              placeholder="name@company.com"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                clearError();
              }}
              leftIcon={<AppIcon name="mail" size={18} />}
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={isSubmitting}
              disabled={isSubmitting}
              leftIcon={<AppIcon name="send" size={18} />}
            >
              Send Reset Link
            </Button>
          </form>

          <Button
            type="button"
            variant="ghost"
            size="md"
            fullWidth
            onClick={() => router.replace('/login')}
            leftIcon={<AppIcon name="arrow-left" size={16} />}
          >
            Back to Log In
          </Button>
        </div>
      )}
    </AuthSplitShell>
  );
}
