import React from 'react';
import type { Metadata } from 'next';
import { PlansClient } from './PlansClient';

export const metadata: Metadata = {
  title: 'Membership Plans | TripSplit',
  description: 'Compare subscription tiers and manage billing.',
};

export default function PlansPage() {
  return <PlansClient />;
}
