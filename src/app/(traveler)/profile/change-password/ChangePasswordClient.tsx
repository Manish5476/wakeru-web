'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { PasswordForm } from '@/components/security/PasswordForm';
import { useAuth } from '@/features/auth/AuthContext';

export function ChangePasswordClient() {
  const router = useRouter();
  const { user } = useAuth();
  const mode = user?.hasPassword === false ? 'set' : 'change';

  return (
    <PasswordForm
      mode={mode}
      onSuccess={() => router.back()}
      onBack={() => router.back()}
    />
  );
}
