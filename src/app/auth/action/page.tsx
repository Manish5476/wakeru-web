import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import { AuthActionClient } from './AuthActionClient';

export function generateMetadata(): Metadata {
  return {
    title: 'Account Action | Wakeru',
    description: 'Complete your email verification or password reset securely.',
  };
}

export default function AuthActionPage() {
  return (
    <Suspense fallback={null}>
      <AuthActionClient />
    </Suspense>
  );
}
