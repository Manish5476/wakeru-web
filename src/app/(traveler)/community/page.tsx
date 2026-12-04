import React from 'react';
import type { Metadata } from 'next';
import { CommunityPlansClient } from './CommunityPlansClient';

export const metadata: Metadata = {
  title: 'Community Blueprints | TripSplit',
  description: 'Explore and clone community-created travel itineraries and budgets.',
};

export default function CommunityPlansPage() {
  return <CommunityPlansClient />;
}
