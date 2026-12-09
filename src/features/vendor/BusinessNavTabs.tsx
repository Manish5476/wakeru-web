'use client';

import React from 'react';
import Link from 'next/link';
import { AppIcon, type AppIconName } from '@/design-system/components/AppIcon';

export type BusinessTabKey =
  | 'overview'
  | 'details'
  | 'verification'
  | 'preview'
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
  | 'analytics'
  | 'team';

interface BusinessNavTabsProps {
  businessId: string;
  activeTab: BusinessTabKey;
}

const TABS: {
  key: BusinessTabKey;
  label: string;
  href: (id: string) => string;
  icon: AppIconName;
}[] = [
  { key: 'details', label: 'Details', href: (id) => `/vendor/businesses/${id}`, icon: 'building' },
  { key: 'verification', label: 'KYC & Docs', href: (id) => `/vendor/businesses/${id}/verification`, icon: 'shield-check' },
  { key: 'preview', label: 'Preview', href: (id) => `/vendor/businesses/${id}/preview`, icon: 'eye' },
  { key: 'overview', label: 'Overview', href: (id) => `/vendor/businesses/${id}/overview`, icon: 'bar-chart-2' },
  { key: 'services', label: 'Services', href: (id) => `/vendor/businesses/${id}/services`, icon: 'tag' },
  { key: 'availability', label: 'Availability', href: (id) => `/vendor/businesses/${id}/availability`, icon: 'calendar' },
  { key: 'media', label: 'Media', href: (id) => `/vendor/businesses/${id}/media`, icon: 'image' },
  { key: 'offers', label: 'Offers', href: (id) => `/vendor/businesses/${id}/offers`, icon: 'gift' },
  { key: 'bookings', label: 'Bookings', href: (id) => `/vendor/businesses/${id}/bookings`, icon: 'inbox' },
  { key: 'reservations', label: 'Reservations', href: (id) => `/vendor/businesses/${id}/reservations`, icon: 'ticket' },
  { key: 'leads', label: 'Leads', href: (id) => `/vendor/businesses/${id}/leads`, icon: 'users' },
  { key: 'inbox', label: 'Inbox', href: (id) => `/vendor/businesses/${id}/inbox`, icon: 'mail' },
  { key: 'reviews', label: 'Reviews', href: (id) => `/vendor/businesses/${id}/reviews`, icon: 'star' },
  { key: 'campaigns', label: 'Campaigns', href: (id) => `/vendor/businesses/${id}/campaigns`, icon: 'trending-up' },
  { key: 'analytics', label: 'Analytics', href: (id) => `/vendor/businesses/${id}/analytics`, icon: 'pie-chart' },
  { key: 'team', label: 'Team & Roles', href: (id) => `/vendor/businesses/${id}/team`, icon: 'users' },
];

export function BusinessNavTabs({ businessId, activeTab }: BusinessNavTabsProps) {
  return (
    <div
      className="border-b pb-2"
      style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
    >
      <nav aria-label="Business sections" className="chip-scroll-strip">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Link
              key={tab.key}
              href={tab.href(businessId)}
              aria-current={isActive ? 'page' : undefined}
              className="shrink-0 snap-start inline-flex items-center whitespace-nowrap font-semibold transition-colors"
              style={{
                minHeight: 'var(--token-semantic-sizes-control-md)',
                paddingInline: 'var(--token-primitive-spacing-3)',
                gap: 'var(--token-primitive-spacing-1-5)',
                borderRadius: 'var(--token-semantic-radii-pill)',
                fontSize: 'var(--token-semantic-typography-caption-size)',
                backgroundColor: isActive
                  ? 'var(--token-semantic-colors-interaction-primary-default)'
                  : 'var(--token-semantic-colors-surface-sunken)',
                color: isActive
                  ? 'var(--token-semantic-colors-interaction-on-primary)'
                  : 'var(--token-semantic-colors-text-secondary)',
              }}
            >
              <AppIcon name={tab.icon} size={14} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
