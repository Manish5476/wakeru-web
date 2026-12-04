import React from 'react';
import type { Metadata } from 'next';
import { FriendsClient } from './FriendsClient';

export const metadata: Metadata = {
  title: 'Friends | TripSplit',
  description: 'Manage your travel companions, requests, and shared ledgers.',
};

export default function FriendsPage() {
  return <FriendsClient />;
}
