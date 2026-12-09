import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import { LoginClient } from './LoginClient';

export function generateMetadata(): Metadata {
  return {
    title: 'Log In | Wakeru',
    description:
      'Sign in to your Wakeru account to track shared travel expenses, live multi-currency splits, and instant settlements.',
  };
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginClient />
    </Suspense>
  );
}
