'use client';

import React, { useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PasswordForm } from '@/components/security/PasswordForm';
import { useAuth } from '@/features/auth/AuthContext';

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/dashboard';
  }
  return rawNext;
}

export function SetPasswordClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const nextPath = useMemo(
    () => getSafeNextPath(searchParams.get('next')),
    [searchParams],
  );

  const handleSkip = () => {
    const userKey = user?._id || user?.firebaseUid;
    if (userKey && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(`skipped_password_${userKey}`, 'true');
      } catch {
        // Ignore storage failure
      }
    }
    router.replace(nextPath);
  };

  return (
    <PasswordForm
      mode="set"
      subtitle="Adding a password lets you sign in with your email or verify sensitive account changes."
      onSuccess={() => router.replace(nextPath)}
      onSkip={handleSkip}
    />
  );
}
