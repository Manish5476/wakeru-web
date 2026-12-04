import type { Metadata } from 'next';
import React from 'react';
import { NotificationsClient } from './NotificationsClient';

export function generateMetadata(): Metadata {
  return {
    title: 'Notifications | TripSplit',
    description:
      'Review actionable invitations, join requests, settlement updates, and friend requests.',
  };
}

export default function NotificationsPage() {
  return <NotificationsClient />;
}
