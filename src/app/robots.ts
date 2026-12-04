import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/discover',
          '/discover/business/',
          '/discover/org/',
          '/explore',
          '/community',
          '/community/',
          '/compare',
          '/plans',
          '/trips/join',
          '/onboarding',
        ],
        disallow: [
          '/api/',
          '/admin/',
          '/vendor/',
          '/dev/',
          '/dashboard',
          '/trips/',
          '/expenses/',
          '/finance/',
          '/settlements/',
          '/receipts/',
          '/profile/',
          '/notifications',
          '/reminders',
          '/requests',
          '/invitations',
          '/friends',
          '/person/',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
