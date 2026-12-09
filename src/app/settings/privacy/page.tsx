import type { Metadata } from 'next';
import React from 'react';
import { ConsentSettingsClient } from '@/components/privacy/ConsentSettingsClient';

export const metadata: Metadata = {
  title: 'Privacy & Consent Settings | Wakeru',
  description:
    'Manage granular DPDP Act consent preferences, request a copy of your personal data, or delete your Wakeru account.',
};

export default function PrivacySettingsPage() {
  return <ConsentSettingsClient />;
}
