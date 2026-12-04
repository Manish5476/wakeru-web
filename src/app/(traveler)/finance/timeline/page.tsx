import React from 'react';
import type { Metadata } from 'next';
import { FinanceTimelineClient } from './FinanceTimelineClient';

export const metadata: Metadata = {
  title: 'Finance Timeline | TripSplit',
  description: 'Chronological record of your personal expenses and income.',
};

export default function FinanceTimelinePage() {
  return <FinanceTimelineClient />;
}
