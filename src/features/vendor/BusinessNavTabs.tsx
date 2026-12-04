"use client";

import React from 'react';
import Link from 'next/link';

export type BusinessTabKey =
  | 'overview'
  | 'details'
  | 'services'
  | 'availability'
  | 'media'
  | 'offers'
  | 'bookings'
  | 'reservations'
  | 'leads'
  | 'inbox'
  | 'reviews'
  | 'campaigns'
  | 'analytics';

interface BusinessNavTabsProps {
  businessId: string;
  activeTab: BusinessTabKey;
}

const TABS: { key: BusinessTabKey; label: string; href: (id: string) => string; icon: string }[] = [
  { key: 'details', label: 'Details & KYC', href: (id) => `/vendor/businesses/${id}`, icon: '🏢' },
  { key: 'overview', label: 'Overview', href: (id) => `/vendor/businesses/${id}/overview`, icon: '📊' },
  { key: 'services', label: 'Services & Pricing', href: (id) => `/vendor/businesses/${id}/services`, icon: '🏷️' },
  { key: 'availability', label: 'Availability & Slots', href: (id) => `/vendor/businesses/${id}/availability`, icon: '📆' },
  { key: 'media', label: 'Photos & Media', href: (id) => `/vendor/businesses/${id}/media`, icon: '📸' },
  { key: 'offers', label: 'Special Offers', href: (id) => `/vendor/businesses/${id}/offers`, icon: '🎁' },
  { key: 'bookings', label: 'Booking Requests', href: (id) => `/vendor/businesses/${id}/bookings`, icon: '📅' },
  { key: 'reservations', label: 'Reservations', href: (id) => `/vendor/businesses/${id}/reservations`, icon: '🎫' },
  { key: 'leads', label: 'Leads', href: (id) => `/vendor/businesses/${id}/leads`, icon: '📞' },
  { key: 'inbox', label: 'Inbox', href: (id) => `/vendor/businesses/${id}/inbox`, icon: '💬' },
  { key: 'reviews', label: 'Reviews', href: (id) => `/vendor/businesses/${id}/reviews`, icon: '⭐' },
  { key: 'campaigns', label: 'Ads & Campaigns', href: (id) => `/vendor/businesses/${id}/campaigns`, icon: '🚀' },
  { key: 'analytics', label: 'Analytics', href: (id) => `/vendor/businesses/${id}/analytics`, icon: '📈' },
];

export function BusinessNavTabs({ businessId, activeTab }: BusinessNavTabsProps) {
  return (
    <div
      className="overflow-x-auto border-b scrollbar-none"
      style={{ borderColor: 'var(--token-semantic-colors-border-light)' }}
    >
      <nav className="flex min-w-max space-x-1 pb-2">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Link
              key={tab.key}
              href={tab.href(businessId)}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
              style={{
                backgroundColor: isActive
                  ? 'var(--token-semantic-colors-accent)'
                  : 'transparent',
                color: isActive
                  ? 'var(--token-semantic-colors-accent-on)'
                  : 'var(--token-semantic-colors-text-secondary)',
              }}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
