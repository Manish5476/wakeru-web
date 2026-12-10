'use client';

import React, { useEffect, useId, useMemo, useState } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { normalizeApiError } from '@/lib/error';
import { getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebaseAuth';
import {
  evaluatePasswordStrength,
  MIN_PASSWORD_LENGTH,
  validatePasswordForm,
} from '@/lib/passwordStrength';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { GlobalBackground } from '@/design-system/components/GlobalBackground';
import { Input } from '@/design-system/components/Input';
import { Switch } from '@/design-system/components/Primitives';
import { Typography } from '@/design-system/components/Typography';

export interface PasswordFormProps {
  mode: 'set' | 'change';
  onSuccess: () => void;
  onBack?: () => void;
  onSkip?: () => void;
  subtitle?: string;
}

export function PasswordForm({
  mode,
  onSuccess,
  onBack,
  onSkip,
  subtitle,
}: PasswordFormProps) {
  const { user, setPassword, changePassword, clearError } = useAuth();
  const isChangeMode = mode === 'change';
  const signOutSwitchId = useId();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [touchedCurrent, setTouchedCurrent] = useState(false);
  const [touchedNew, setTouchedNew] = useState(false);
  const [touchedConfirm, setTouchedConfirm] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const [signOutOtherDevices, setSignOutOtherDevices] = useState(true);
  const [hasRecentSessionAuth, setHasRecentSessionAuth] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const checkRecentAuth = async () => {
      if (isChangeMode || !isFirebaseConfigured()) return;
      try {
        const currentUser = getFirebaseAuth().currentUser;
        if (!currentUser) {
          if (active) setHasRecentSessionAuth(false);
          return;
        }
        const tokenRes = await currentUser.getIdTokenResult();
        const authTimeMs = tokenRes?.authTime ? Date.parse(tokenRes.authTime) : 0;
        const recent =
          Number.isFinite(authTimeMs) && Date.now() - authTimeMs <= 4 * 60 * 1000;
        if (active) setHasRecentSessionAuth(recent);
      } catch {
        if (active) setHasRecentSessionAuth(false);
      }
    };
    void checkRecentAuth();
    return () => {
      active = false;
    };
  }, [isChangeMode]);

  const strength = useMemo(
    () => evaluatePasswordStrength(newPassword),
    [newPassword],
  );

  const validation = useMemo(
    () =>
      validatePasswordForm({
        mode,
        currentPassword,
        newPassword,
        confirmPassword,
      }),
    [mode, currentPassword, newPassword, confirmPassword],
  );

  const strengthColor = useMemo(() => {
    switch (strength.level) {
      case 'weak':
        return 'var(--token-semantic-colors-feedback-danger)';
      case 'fair':
        return 'var(--token-semantic-colors-feedback-warning)';
      case 'good':
        return 'var(--token-semantic-colors-interaction-primary-default)';
      case 'strong':
        return 'var(--token-semantic-colors-feedback-success)';
      default:
        return 'var(--token-semantic-colors-border-default)';
    }
  }, [strength.level]);

  const strengthBadgeVariant = useMemo(() => {
    switch (strength.level) {
      case 'weak':
        return 'danger' as const;
      case 'fair':
        return 'warning' as const;
      case 'good':
        return 'info' as const;
      case 'strong':
        return 'success' as const;
      default:
        return 'neutral' as const;
    }
  }, [strength.level]);

  const passwordRules = useMemo(
    () => [
      {
        ok: newPassword.length >= MIN_PASSWORD_LENGTH,
        text: `At least ${MIN_PASSWORD_LENGTH} characters`,
      },
      { ok: /[A-Z]/.test(newPassword), text: 'One uppercase letter' },
      { ok: /[a-z]/.test(newPassword), text: 'One lowercase letter' },
      { ok: /\d/.test(newPassword), text: 'One number' },
    ],
    [newPassword],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitAttempted(true);
    setSubmitError(null);
    clearError();

    if (!validation.valid) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (isChangeMode) {
        await changePassword(currentPassword, newPassword, {
          signOutOtherDevices,
        });
        showToast.success(
          'Password Changed',
          signOutOtherDevices
            ? 'Your password was updated and other devices were signed out.'
            : 'Your password was updated successfully.',
        );
      } else {
        await setPassword(newPassword, { signOutOtherDevices });
        showToast.success(
          'Password Set',
          'You can now sign in with your email and password.',
        );
      }
      onSuccess();
    } catch (err: unknown) {
      const normalized = normalizeApiError(err);
      setSubmitError(normalized.message);
      showToast.error(
        isChangeMode ? 'Could Not Change Password' : 'Could Not Set Password',
        normalized.message,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const title = isChangeMode ? 'Change Password' : 'Set Password';
  const defaultSubtitle = isChangeMode
    ? 'Confirm your current password and choose a strong new password.'
    : `Create a password for ${user?.email || 'your account'} so you can sign in anytime.`;

  return (
    <GlobalBackground disableWallpaper>
      <div
        className="flex min-h-dvh flex-col"
        style={{ backgroundColor: 'var(--token-semantic-colors-surface-background)' }}
      >
        <header
          className="sticky top-0 z-20 grid grid-cols-[1fr_auto_1fr] items-center border-b px-4 safe-pt safe-pl safe-pr"
          style={{
            height: 'var(--token-semantic-sizes-header-height)',
            backgroundColor: 'var(--token-semantic-colors-surface-raised)',
            borderColor: 'var(--token-semantic-colors-border-subtle)',
          }}
        >
          <div className="flex items-center justify-start">
            {onBack ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onBack}
                aria-label="Go back"
                className="inline-flex cursor-pointer items-center justify-center border border-transparent transition-colors hover:bg-surface-muted disabled:opacity-50"
                style={{
                  minWidth: 'var(--token-semantic-sizes-touch-target-min)',
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  borderRadius: 'var(--token-semantic-radii-control)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                <AppIcon name="arrow-left" size={18} />
              </button>
            ) : null}
          </div>

          <Typography variant="title" weight="bold" color="textPrimary">
            {title}
          </Typography>

          <div className="flex items-center justify-end">
            {onSkip ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onSkip}
                className="cursor-pointer px-3 font-semibold transition-opacity hover:opacity-80 disabled:opacity-50"
                style={{
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  borderRadius: 'var(--token-semantic-radii-control)',
                  fontSize: 'var(--token-semantic-typography-caption-size)',
                  color: 'var(--token-semantic-colors-text-link)',
                }}
              >
                Skip for now
              </button>
            ) : null}
          </div>
        </header>

        <div className="flex flex-1 items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-lg space-y-4">
            <div className="space-y-1">
              <Typography variant="bodySm" color="textSecondary">
                {subtitle || defaultSubtitle}
              </Typography>
            </div>

            <Card variant="outlined" padding="sm">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="inline-flex shrink-0 items-center justify-center border"
                  style={{
                    width: 'var(--token-semantic-sizes-avatar-sm)',
                    height: 'var(--token-semantic-sizes-avatar-sm)',
                    borderRadius: 'var(--token-semantic-radii-control)',
                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                    backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
                    color: 'var(--token-semantic-colors-interaction-primary-default)',
                  }}
                >
                  <AppIcon
                    name={isChangeMode || hasRecentSessionAuth ? 'shield-check' : 'lock'}
                    size={16}
                  />
                </span>
                <Typography variant="caption" color="textSecondary" className="leading-relaxed">
                  {isChangeMode
                    ? 'Updating your password verifies your current credentials first and optionally revokes active sessions on other devices.'
                    : hasRecentSessionAuth
                      ? 'Your recent sign-in session allows adding an email/password login method right away.'
                      : 'You may be prompted to confirm your Google account before setting a password.'}
                </Typography>
              </div>
            </Card>

            <Card variant="outlined" padding="lg">
              <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
                {isChangeMode ? (
                  <Input
                    label="Current Password"
                    type={showCurrent ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter current password"
                    value={currentPassword}
                    disabled={isSubmitting}
                    onChangeText={(val) => {
                      setCurrentPassword(val);
                      if (submitError) setSubmitError(null);
                    }}
                    onBlur={() => setTouchedCurrent(true)}
                    error={
                      touchedCurrent || submitAttempted
                        ? validation.errors.currentPassword
                        : undefined
                    }
                    leftIcon={<AppIcon name="lock" size={16} />}
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowCurrent((s) => !s)}
                        aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                        className="inline-flex cursor-pointer items-center justify-center"
                        style={{
                          minWidth: 'var(--token-semantic-sizes-control-xs)',
                          minHeight: 'var(--token-semantic-sizes-control-xs)',
                        }}
                      >
                        <AppIcon name={showCurrent ? 'eye-off' : 'eye'} size={16} />
                      </button>
                    }
                  />
                ) : null}

                <div className="space-y-2.5">
                  <Input
                    label="New Password"
                    type={showNew ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                    value={newPassword}
                    disabled={isSubmitting}
                    onChangeText={(val) => {
                      setNewPassword(val);
                      if (submitError) setSubmitError(null);
                    }}
                    onBlur={() => setTouchedNew(true)}
                    error={
                      touchedNew || submitAttempted
                        ? validation.errors.newPassword
                        : undefined
                    }
                    leftIcon={<AppIcon name="lock" size={16} />}
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowNew((s) => !s)}
                        aria-label={showNew ? 'Hide new password' : 'Show new password'}
                        className="inline-flex cursor-pointer items-center justify-center"
                        style={{
                          minWidth: 'var(--token-semantic-sizes-control-xs)',
                          minHeight: 'var(--token-semantic-sizes-control-xs)',
                        }}
                      >
                        <AppIcon name={showNew ? 'eye-off' : 'eye'} size={16} />
                      </button>
                    }
                  />

                  {newPassword ? (
                    <div
                      className="space-y-2.5 border p-3"
                      style={{
                        borderRadius: 'var(--token-semantic-radii-control)',
                        backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                        borderColor: 'var(--token-semantic-colors-border-subtle)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Typography variant="caption" weight="semibold" color="textSecondary">
                          Password strength
                        </Typography>
                        <Badge variant={strengthBadgeVariant} size="sm">
                          {strength.label}
                        </Badge>
                      </div>

                      <div className="flex gap-1.5" aria-hidden="true">
                        {[1, 2, 3, 4].map((idx) => (
                          <div
                            key={idx}
                            className="flex-1 rounded-full transition-colors"
                            style={{
                              height: 'var(--token-primitive-spacing-1)',
                              backgroundColor:
                                idx <= strength.score
                                  ? strengthColor
                                  : 'var(--token-semantic-colors-border-default)',
                            }}
                          />
                        ))}
                      </div>

                      <ul className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
                        {passwordRules.map((rule) => (
                          <li
                            key={rule.text}
                            className="flex items-center gap-1.5 font-medium"
                            style={{
                              color: rule.ok
                                ? 'var(--token-semantic-colors-feedback-success-text)'
                                : 'var(--token-semantic-colors-text-tertiary)',
                            }}
                          >
                            <AppIcon
                              name={rule.ok ? 'check' : 'circle'}
                              size={13}
                            />
                            <span>{rule.text}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>

                <Input
                  label="Confirm New Password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  disabled={isSubmitting}
                  onChangeText={(val) => {
                    setConfirmPassword(val);
                    if (submitError) setSubmitError(null);
                  }}
                  onBlur={() => setTouchedConfirm(true)}
                  success={Boolean(
                    newPassword && confirmPassword && newPassword === confirmPassword,
                  )}
                  error={
                    touchedConfirm || submitAttempted
                      ? validation.errors.confirmPassword
                      : undefined
                  }
                  leftIcon={<AppIcon name="lock" size={16} />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowConfirm((s) => !s)}
                      aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                      className="inline-flex cursor-pointer items-center justify-center"
                      style={{
                        minWidth: 'var(--token-semantic-sizes-control-xs)',
                        minHeight: 'var(--token-semantic-sizes-control-xs)',
                      }}
                    >
                      <AppIcon name={showConfirm ? 'eye-off' : 'eye'} size={16} />
                    </button>
                  }
                />

                <div
                  className="flex items-center justify-between gap-3 border p-3"
                  style={{
                    borderRadius: 'var(--token-semantic-radii-control)',
                    backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
                    borderColor: 'var(--token-semantic-colors-border-subtle)',
                  }}
                >
                  <label htmlFor={signOutSwitchId} className="min-w-0 flex-1 cursor-pointer">
                    <Typography variant="bodySm" weight="semibold" color="textPrimary" className="block">
                      Sign out other devices
                    </Typography>
                    <Typography variant="caption" color="textSecondary" className="block">
                      Revoke active sessions elsewhere after saving.
                    </Typography>
                  </label>
                  <Switch
                    id={signOutSwitchId}
                    checked={signOutOtherDevices}
                    disabled={isSubmitting}
                    onChange={setSignOutOtherDevices}
                    label="Sign out other devices"
                  />
                </div>

                {submitError ? (
                  <div
                    role="alert"
                    aria-live="assertive"
                    className="flex items-center gap-2 border p-3 text-xs font-medium"
                    style={{
                      borderRadius: 'var(--token-semantic-radii-control)',
                      backgroundColor: 'var(--token-semantic-colors-feedback-error-background)',
                      borderColor: 'var(--token-semantic-colors-feedback-error-border)',
                      color: 'var(--token-semantic-colors-feedback-error-text)',
                    }}
                  >
                    <AppIcon name="circle-alert" size={15} className="shrink-0" />
                    <span>{submitError}</span>
                  </div>
                ) : null}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  isLoading={isSubmitting}
                >
                  {isChangeMode ? 'Update Password' : 'Save Password'}
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </div>
    </GlobalBackground>
  );
}

export default PasswordForm;// 'use client';

// import React, { useEffect, useMemo, useState } from 'react';
// import { useAuth } from '@/features/auth/AuthContext';
// import { normalizeApiError } from '@/lib/error';
// import { getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebaseAuth';
// import {
//   evaluatePasswordStrength,
//   MIN_PASSWORD_LENGTH,
//   validatePasswordForm,
// } from '@/lib/passwordStrength';
// import { showToast } from '@/stores/toast.store';
// import { AppIcon } from '@/design-system/components/AppIcon';
// import { Button } from '@/design-system/components/Button';
// import { Card } from '@/design-system/components/Card';
// import { GlobalBackground } from '@/design-system/components/GlobalBackground';
// import { Input } from '@/design-system/components/Input';
// import { Switch } from '@/design-system/components/Primitives';
// import { Typography } from '@/design-system/components/Typography';

// export interface PasswordFormProps {
//   mode: 'set' | 'change';
//   onSuccess: () => void;
//   onBack?: () => void;
//   onSkip?: () => void;
//   subtitle?: string;
// }

// export function PasswordForm({
//   mode,
//   onSuccess,
//   onBack,
//   onSkip,
//   subtitle,
// }: PasswordFormProps) {
//   const { user, setPassword, changePassword, clearError } = useAuth();
//   const isChangeMode = mode === 'change';

//   const [currentPassword, setCurrentPassword] = useState('');
//   const [newPassword, setNewPassword] = useState('');
//   const [confirmPassword, setConfirmPassword] = useState('');

//   const [showCurrent, setShowCurrent] = useState(false);
//   const [showNew, setShowNew] = useState(false);
//   const [showConfirm, setShowConfirm] = useState(false);

//   const [touchedCurrent, setTouchedCurrent] = useState(false);
//   const [touchedNew, setTouchedNew] = useState(false);
//   const [touchedConfirm, setTouchedConfirm] = useState(false);
//   const [submitAttempted, setSubmitAttempted] = useState(false);

//   const [signOutOtherDevices, setSignOutOtherDevices] = useState(true);
//   const [hasRecentSessionAuth, setHasRecentSessionAuth] = useState(false);
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const [submitError, setSubmitError] = useState<string | null>(null);

//   useEffect(() => {
//     let active = true;
//     const checkRecentAuth = async () => {
//       if (isChangeMode || !isFirebaseConfigured()) return;
//       try {
//         const currentUser = getFirebaseAuth().currentUser;
//         if (!currentUser) {
//           if (active) setHasRecentSessionAuth(false);
//           return;
//         }
//         const tokenRes = await currentUser.getIdTokenResult();
//         const authTimeMs = tokenRes?.authTime ? Date.parse(tokenRes.authTime) : 0;
//         const recent =
//           Number.isFinite(authTimeMs) && Date.now() - authTimeMs <= 4 * 60 * 1000;
//         if (active) setHasRecentSessionAuth(recent);
//       } catch {
//         if (active) setHasRecentSessionAuth(false);
//       }
//     };
//     void checkRecentAuth();
//     return () => {
//       active = false;
//     };
//   }, [isChangeMode]);

//   const strength = useMemo(
//     () => evaluatePasswordStrength(newPassword),
//     [newPassword],
//   );

//   const validation = useMemo(
//     () =>
//       validatePasswordForm({
//         mode,
//         currentPassword,
//         newPassword,
//         confirmPassword,
//       }),
//     [mode, currentPassword, newPassword, confirmPassword],
//   );

//   const strengthColor = useMemo(() => {
//     switch (strength.level) {
//       case 'weak':
//         return 'var(--token-semantic-colors-feedback-danger)';
//       case 'fair':
//         return 'var(--token-semantic-colors-feedback-warning)';
//       case 'good':
//         return 'var(--token-semantic-colors-interaction-primary-default)';
//       case 'strong':
//         return 'var(--token-semantic-colors-feedback-success)';
//       default:
//         return 'var(--token-semantic-colors-border-default)';
//     }
//   }, [strength.level]);

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setSubmitAttempted(true);
//     setSubmitError(null);
//     clearError();

//     if (!validation.valid) {
//       return;
//     }

//     setIsSubmitting(true);
//     try {
//       if (isChangeMode) {
//         await changePassword(currentPassword, newPassword, {
//           signOutOtherDevices,
//         });
//         showToast.success(
//           'Password Changed',
//           signOutOtherDevices
//             ? 'Your password was updated and other devices were signed out.'
//             : 'Your password was updated successfully.',
//         );
//       } else {
//         await setPassword(newPassword, { signOutOtherDevices });
//         showToast.success(
//           'Password Set',
//           'You can now sign in with your email and password.',
//         );
//       }
//       onSuccess();
//     } catch (err: unknown) {
//       const normalized = normalizeApiError(err);
//       setSubmitError(normalized.message);
//       showToast.error(
//         isChangeMode ? 'Could Not Change Password' : 'Could Not Set Password',
//         normalized.message,
//       );
//     } finally {
//       setIsSubmitting(false);
//     }
//   };

//   const title = isChangeMode ? 'Change Password' : 'Set Password';
//   const defaultSubtitle = isChangeMode
//     ? 'Confirm your current password and choose a strong new password.'
//     : `Create a password for ${user?.email || 'your account'} so you can sign in anytime.`;

//   return (
//     <GlobalBackground>
//       <div className="min-h-screen flex flex-col">
//         <header
//           className="border-b px-4 py-3 flex items-center justify-between"
//           style={{
//             backgroundColor: 'var(--token-semantic-colors-surface-raised)',
//             borderColor: 'var(--token-semantic-colors-border-subtle)',
//           }}
//         >
//           {onBack ? (
//             <button
//               type="button"
//               onClick={onBack}
//               aria-label="Go back"
//               className="inline-flex items-center justify-center rounded-xl cursor-pointer"
//               style={{
//                 minWidth: 'var(--token-semantic-sizes-touch-target-min)',
//                 minHeight: 'var(--token-semantic-sizes-touch-target-min)',
//                 color: 'var(--token-semantic-colors-text-primary)',
//               }}
//             >
//               <AppIcon name="arrow-left" size={20} />
//             </button>
//           ) : (
//             <span />
//           )}

//           <Typography variant="title" weight="bold">
//             {title}
//           </Typography>

//           {onSkip ? (
//             <button
//               type="button"
//               onClick={onSkip}
//               className="text-xs font-semibold cursor-pointer px-3 py-2"
//               style={{
//                 minHeight: 'var(--token-semantic-sizes-touch-target-min)',
//                 color: 'var(--token-semantic-colors-text-link)',
//               }}
//             >
//               Skip for now
//             </button>
//           ) : (
//             <span />
//           )}
//         </header>

//         <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
//           <div className="w-full max-w-lg space-y-5">
//             <Typography variant="bodySm" color="textSecondary">
//               {subtitle || defaultSubtitle}
//             </Typography>

//             <Card variant="outlined" padding="md">
//               <div className="flex items-start gap-3">
//                 <div
//                   className="inline-flex items-center justify-center rounded-xl shrink-0"
//                   style={{
//                     width: 'var(--token-semantic-sizes-avatar-sm)',
//                     height: 'var(--token-semantic-sizes-avatar-sm)',
//                     backgroundColor: 'var(--token-semantic-colors-interaction-primary-soft)',
//                     color: 'var(--token-semantic-colors-interaction-primary-default)',
//                   }}
//                 >
//                   <AppIcon
//                     name={isChangeMode || hasRecentSessionAuth ? 'shield-check' : 'lock'}
//                     size={18}
//                   />
//                 </div>
//                 <Typography variant="caption" color="textSecondary">
//                   {isChangeMode
//                     ? 'Updating your password verifies your current credentials first and optionally revokes active sessions on other devices.'
//                     : hasRecentSessionAuth
//                       ? 'Your recent sign-in session allows adding an email/password login method right away.'
//                       : 'You may be prompted to confirm your Google account before setting a password.'}
//                 </Typography>
//               </div>
//             </Card>

//             <Card variant="medium" padding="lg">
//               <form onSubmit={handleSubmit} className="space-y-4">
//                 {isChangeMode ? (
//                   <Input
//                     label="Current Password"
//                     type={showCurrent ? 'text' : 'password'}
//                     autoComplete="current-password"
//                     placeholder="Enter current password"
//                     value={currentPassword}
//                     onChangeText={setCurrentPassword}
//                     onBlur={() => setTouchedCurrent(true)}
//                     error={
//                       touchedCurrent || submitAttempted
//                         ? validation.errors.currentPassword
//                         : undefined
//                     }
//                     leftIcon={<AppIcon name="lock" size={17} />}
//                     rightIcon={
//                       <button
//                         type="button"
//                         onClick={() => setShowCurrent((s) => !s)}
//                         aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
//                         className="cursor-pointer inline-flex items-center justify-center"
//                         style={{
//                           minWidth: 'var(--token-semantic-sizes-control-xs)',
//                           minHeight: 'var(--token-semantic-sizes-control-xs)',
//                         }}
//                       >
//                         <AppIcon name={showCurrent ? 'eye-off' : 'eye'} size={17} />
//                       </button>
//                     }
//                   />
//                 ) : null}

//                 <div className="space-y-2">
//                   <Input
//                     label="New Password"
//                     type={showNew ? 'text' : 'password'}
//                     autoComplete="new-password"
//                     placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
//                     value={newPassword}
//                     onChangeText={setNewPassword}
//                     onBlur={() => setTouchedNew(true)}
//                     error={
//                       touchedNew || submitAttempted
//                         ? validation.errors.newPassword
//                         : undefined
//                     }
//                     leftIcon={<AppIcon name="lock" size={17} />}
//                     rightIcon={
//                       <button
//                         type="button"
//                         onClick={() => setShowNew((s) => !s)}
//                         aria-label={showNew ? 'Hide new password' : 'Show new password'}
//                         className="cursor-pointer inline-flex items-center justify-center"
//                         style={{
//                           minWidth: 'var(--token-semantic-sizes-control-xs)',
//                           minHeight: 'var(--token-semantic-sizes-control-xs)',
//                         }}
//                       >
//                         <AppIcon name={showNew ? 'eye-off' : 'eye'} size={17} />
//                       </button>
//                     }
//                   />

//                   {newPassword ? (
//                     <div className="space-y-2">
//                       <div className="flex gap-1.5">
//                         {[1, 2, 3, 4].map((idx) => (
//                           <div
//                             key={idx}
//                             className="flex-1 rounded-full transition-colors"
//                             style={{
//                               height: 'var(--token-primitive-spacing-1)',
//                               backgroundColor:
//                                 idx <= strength.score
//                                   ? strengthColor
//                                   : 'var(--token-semantic-colors-surface-sunken)',
//                             }}
//                           />
//                         ))}
//                       </div>
//                       <Typography variant="caption" style={{ color: strengthColor }}>
//                         Strength: {strength.label}
//                       </Typography>
//                       <div className="grid grid-cols-2 gap-1 text-xs">
//                         {[
//                           { ok: newPassword.length >= MIN_PASSWORD_LENGTH, text: `At least ${MIN_PASSWORD_LENGTH} characters` },
//                           { ok: /[A-Z]/.test(newPassword), text: 'One uppercase letter' },
//                           { ok: /[a-z]/.test(newPassword), text: 'One lowercase letter' },
//                           { ok: /\d/.test(newPassword), text: 'One number' },
//                         ].map((rule) => (
//                           <span
//                             key={rule.text}
//                             style={{
//                               color: rule.ok
//                                 ? 'var(--token-semantic-colors-positive)'
//                                 : 'var(--token-semantic-colors-text-tertiary)',
//                             }}
//                           >
//                             {rule.ok ? '✓' : '○'} {rule.text}
//                           </span>
//                         ))}
//                       </div>
//                     </div>
//                   ) : null}
//                 </div>

//                 <Input
//                   label="Confirm New Password"
//                   type={showConfirm ? 'text' : 'password'}
//                   autoComplete="new-password"
//                   placeholder="Re-enter new password"
//                   value={confirmPassword}
//                   onChangeText={setConfirmPassword}
//                   onBlur={() => setTouchedConfirm(true)}
//                   success={
//                     Boolean(newPassword && confirmPassword && newPassword === confirmPassword)
//                   }
//                   error={
//                     touchedConfirm || submitAttempted
//                       ? validation.errors.confirmPassword
//                       : undefined
//                   }
//                   leftIcon={<AppIcon name="lock" size={17} />}
//                   rightIcon={
//                     <button
//                       type="button"
//                       onClick={() => setShowConfirm((s) => !s)}
//                       aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
//                       className="cursor-pointer inline-flex items-center justify-center"
//                       style={{
//                         minWidth: 'var(--token-semantic-sizes-control-xs)',
//                         minHeight: 'var(--token-semantic-sizes-control-xs)',
//                       }}
//                     >
//                       <AppIcon name={showConfirm ? 'eye-off' : 'eye'} size={17} />
//                     </button>
//                   }
//                 />

//                 <div
//                   className="flex items-center justify-between pt-2 border-t"
//                   style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
//                 >
//                   <div className="pr-3">
//                     <Typography variant="bodySm" weight="semibold">
//                       Sign out other devices
//                     </Typography>
//                     <Typography variant="caption" color="textSecondary">
//                       Revoke active sessions elsewhere after saving.
//                     </Typography>
//                   </div>
//                   <Switch
//                     checked={signOutOtherDevices}
//                     onChange={setSignOutOtherDevices}
//                     label="Sign out other devices"
//                   />
//                 </div>

//                 {submitError ? (
//                   <div
//                     role="alert"
//                     className="p-3 rounded-xl border text-xs flex items-center gap-2 font-medium"
//                     style={{
//                       backgroundColor: 'var(--token-semantic-colors-feedback-error-background)',
//                       borderColor: 'var(--token-semantic-colors-feedback-error-border)',
//                       color: 'var(--token-semantic-colors-feedback-error-text)',
//                     }}
//                   >
//                     <AppIcon name="circle-alert" size={16} />
//                     <span>{submitError}</span>
//                   </div>
//                 ) : null}

//                 <Button
//                   type="submit"
//                   variant="primary"
//                   size="lg"
//                   fullWidth
//                   isLoading={isSubmitting}
//                 >
//                   {isChangeMode ? 'Update Password' : 'Save Password'}
//                 </Button>
//               </form>
//             </Card>
//           </div>
//         </div>
//       </div>
//     </GlobalBackground>
//   );
// }

// export default PasswordForm;
