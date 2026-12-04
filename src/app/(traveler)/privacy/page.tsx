import React from 'react';
import type { Metadata } from 'next';
import { PrivacyClient } from './PrivacyClient';

export const metadata: Metadata = {
  title: 'Privacy & Security | TripSplit',
  description: 'Control security credentials, active sessions, and privacy settings.',
};

export default function PrivacyPage() {
  return <PrivacyClient />;
}
