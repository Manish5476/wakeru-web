import React from 'react';
import type { Metadata } from 'next';
import DiscoverClientPage from '../discover/client-page';

export const metadata: Metadata = {
  title: 'Explore Local | TripSplit',
  description: 'Explore curated stays, restaurants, tours, and experiences.',
};

export default function ExploreAliasPage() {
  return <DiscoverClientPage />;
}
