'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthSplitShell } from '@/components/auth/AuthSplitShell';
import {
  firebaseApplyRecoverEmailCode,
  firebaseConfirmPasswordReset,
  firebaseVerifyEmailActionCode,
  firebaseVerifyPasswordResetCode,
} from '@/lib/firebaseAuth';
import { normalizeApiError } from '@/lib/error';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import { Input } from '@/design-system/components/Input';
import { Typography } from '@/design-system/components/Typography';

type ActionState = 'verifying' | 'reset_form' | 'success' | 'error';

const ACTION_SECURITY_FEATURES = [
  {
    icon: 'shield-check' as const,
    title: 'Encrypted One-Time Link',
    desc: 'Action links expire automatically and can only be redeemed once.',
  },
  {
    icon: 'lock' as const,
    title: 'Direct Account Recovery',
    desc: 'Set a new password right inside Wakeru with instant verification.',
  },
  {
    icon: 'circle-check' as const,
    title: 'Zero Data Disruption',
    desc: 'Your trips, expense splits, and settlement history remain intact.',
  },
];

export function AuthActionClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = searchParams.get('mode') || '';
  const oobCode = searchParams.get('oobCode') || '';

  const [state, setState] = useState<ActionState>('verifying');
  const [targetEmail, setTargetEmail] = useState('');
  const [statusTitle, setStatusTitle] = useState('Processing link...');
  const [statusMessage, setStatusMessage] = useState(
    'Please wait while we validate your security link.',
  );
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      if (!oobCode || !mode) {
        if (!cancelled) {
          setState('error');
          setStatusTitle('Invalid Security Link');
          setStatusMessage(
            'This action link is missing required verification parameters.',
          );
        }
        return;
      }

      try {
        if (mode === 'verifyEmail') {
          await firebaseVerifyEmailActionCode(oobCode);
          if (!cancelled) {
            setState('success');
            setStatusTitle('Email Verified!');
            setStatusMessage(
              'Your email address has been verified. You can now sign in to your Wakeru account.',
            );
          }
          return;
        }

        if (mode === 'resetPassword') {
          const email = await firebaseVerifyPasswordResetCode(oobCode);
          if (!cancelled) {
            setTargetEmail(email);
            setState('reset_form');
            setStatusTitle('Set a New Password');
            setStatusMessage(`Enter a new password for ${email}.`);
          }
          return;
        }

        if (mode === 'recoverEmail') {
          const restoredEmail = await firebaseApplyRecoverEmailCode(oobCode);
          if (!cancelled) {
            setTargetEmail(restoredEmail || '');
            setState('success');
            setStatusTitle('Email Address Restored');
            setStatusMessage(
              restoredEmail
                ? `Your account email has been restored to ${restoredEmail}.`
                : 'Your account email has been restored.',
            );
          }
          return;
        }

        if (!cancelled) {
          setState('error');
          setStatusTitle('Unsupported Action');
          setStatusMessage('This email action link is not supported.');
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const normalized = normalizeApiError(err);
          setState('error');
          setStatusTitle('Link Expired or Invalid');
          setStatusMessage(normalized.message);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [mode, oobCode]);

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast.warning(
        'Weak Password',
        'Password must be at least 6 characters long.',
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast.warning(
        'Passwords Do Not Match',
        'Please make sure both passwords match.',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await firebaseConfirmPasswordReset(oobCode, newPassword);
      setState('success');
      setStatusTitle('Password Updated');
      setStatusMessage(
        'Your password has been reset successfully. You can now sign in with your new password.',
      );
      showToast.success('Password Reset', 'Sign in with your new password.');
    } catch (err: unknown) {
      const normalized = normalizeApiError(err);
      showToast.error('Reset Failed', normalized.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const loginHref = targetEmail
    ? `/login?email=${encodeURIComponent(targetEmail)}`
    : '/login';

  const passwordsMatch =
    confirmPassword.length === 0 || newPassword === confirmPassword;

  return (
    <AuthSplitShell
      headlineAccent="Account Security."
      headlineMain="Verified Access."
      subheadline="Complete email verification or reset your password safely so you can jump back into your group trips."
      badgeLabel="SECURE"
      pattern="rings"
      formPattern="sun"
      features={ACTION_SECURITY_FEATURES}
    >
      {state === 'verifying' ? (
        <div className="space-y-4 py-6 text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-default">
            <AppIcon name="loader" size={24} className="animate-spin" />
          </div>
          <Typography variant="h3" weight="bold" color="textPrimary" align="center">
            {statusTitle}
          </Typography>
          <Typography variant="bodySm" color="textSecondary" align="center">
            {statusMessage}
          </Typography>
        </div>
      ) : null}

      {state === 'reset_form' ? (
        <div className="space-y-6">
          <div className="space-y-2">
            {targetEmail ? (
              <div
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
                style={{
                  borderColor: 'var(--token-semantic-colors-border-default)',
                  backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                  color: 'var(--token-semantic-colors-text-secondary)',
                }}
              >
                <AppIcon name="mail" size={14} />
                <span>{targetEmail}</span>
              </div>
            ) : null}
            <Typography variant="h2" weight="bold" color="textPrimary">
              {statusTitle}
            </Typography>
            <Typography variant="bodySm" color="textSecondary">
              {statusMessage}
            </Typography>
          </div>

          <form
            onSubmit={(e) => void handleResetPasswordSubmit(e)}
            className="space-y-4"
          >
            <Input
              label="New Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 6 characters"
              value={newPassword}
              onChangeText={setNewPassword}
              leftIcon={<AppIcon name="lock" size={18} />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="cursor-pointer rounded-md p-1"
                >
                  <AppIcon name={showPassword ? 'eye-off' : 'eye'} size={18} />
                </button>
              }
              required
            />

            <Input
              label="Confirm Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Repeat your new password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              error={passwordsMatch ? undefined : 'Passwords do not match yet.'}
              leftIcon={<AppIcon name="shield-check" size={18} />}
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={isSubmitting}
              disabled={isSubmitting}
            >
              Reset Password
            </Button>
          </form>

          <Button
            type="button"
            variant="ghost"
            size="md"
            fullWidth
            onClick={() => router.replace(loginHref)}
            leftIcon={<AppIcon name="arrow-left" size={16} />}
          >
            Back to Log In
          </Button>
        </div>
      ) : null}

      {state === 'success' ? (
        <div className="space-y-5 text-center">
          <div
            className="mx-auto inline-flex items-center justify-center rounded-full border"
            style={{
              width: 'var(--token-semantic-sizes-avatar-xl)',
              height: 'var(--token-semantic-sizes-avatar-xl)',
              backgroundColor:
                'var(--token-semantic-colors-feedback-success-background)',
              borderColor:
                'var(--token-semantic-colors-feedback-success-border)',
              color: 'var(--token-semantic-colors-feedback-success-text)',
            }}
          >
            <AppIcon name="circle-check" size={28} />
          </div>
          <div className="space-y-2">
            <Typography variant="h2" weight="bold" color="textPrimary" align="center">
              {statusTitle}
            </Typography>
            <Typography variant="bodySm" color="textSecondary" align="center">
              {statusMessage}
            </Typography>
          </div>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => router.replace(loginHref)}
            rightIcon={<AppIcon name="arrow-right" size={18} />}
          >
            Continue to Log In
          </Button>
        </div>
      ) : null}

      {state === 'error' ? (
        <div className="space-y-5 text-center">
          <div
            className="mx-auto inline-flex items-center justify-center rounded-full border"
            style={{
              width: 'var(--token-semantic-sizes-avatar-xl)',
              height: 'var(--token-semantic-sizes-avatar-xl)',
              backgroundColor:
                'var(--token-semantic-colors-feedback-error-background)',
              borderColor: 'var(--token-semantic-colors-feedback-error-border)',
              color: 'var(--token-semantic-colors-feedback-error-text)',
            }}
          >
            <AppIcon name="circle-alert" size={28} />
          </div>
          <div className="space-y-2">
            <Typography variant="h2" weight="bold" color="textPrimary" align="center">
              {statusTitle}
            </Typography>
            <Typography variant="bodySm" color="textSecondary" align="center">
              {statusMessage}
            </Typography>
          </div>
          <div className="space-y-2.5">
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={() =>
                router.replace(
                  mode === 'resetPassword' ? '/forgot-password' : '/login',
                )
              }
            >
              {mode === 'resetPassword'
                ? 'Request New Reset Link'
                : 'Go to Log In'}
            </Button>
          </div>
        </div>
      ) : null}
    </AuthSplitShell>
  );
}
