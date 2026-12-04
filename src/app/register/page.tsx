import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import { RegisterClient } from './RegisterClient';

export function generateMetadata(): Metadata {
  return {
    title: 'Create Account | TripSplit',
    description:
      'Create a TripSplit account to plan collaborative group trips, track shared expenses, and settle balances effortlessly.',
  };
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterClient />
    </Suspense>
  );
}
