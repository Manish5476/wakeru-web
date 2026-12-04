import React from 'react';
import type { Metadata } from 'next';
import { RemindersClient } from './RemindersClient';

export const metadata: Metadata = {
  title: 'Reminders | TripSplit',
  description: 'Manage active settlement, budget, and travel reminders.',
};

export default function RemindersPage() {
  return <RemindersClient />;
}
