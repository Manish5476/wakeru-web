import type { Metadata } from 'next';
import React from 'react';
import { ForgotPasswordClient } from './ForgotPasswordClient';

export function generateMetadata(): Metadata {
  return {
    title: 'Forgot Password | TripSplit',
    description:
      'Reset your TripSplit password securely with a verification link sent to your email address.',
  };
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordClient />;
}
