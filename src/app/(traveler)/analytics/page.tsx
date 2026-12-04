import React from 'react';
import type { Metadata } from 'next';
import { AnalyticsClient } from './AnalyticsClient';

export const metadata: Metadata = {
  title: 'Analytics | TripSplit',
  description: 'Explore detailed personal and trip spending analytics.',
};

export default function AnalyticsPage() {
  return <AnalyticsClient />;
}
