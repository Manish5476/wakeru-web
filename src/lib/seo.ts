import type { Metadata } from 'next';
import { publicEnv } from '@/env/public';

export const SITE_URL = publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '');
export const SITE_NAME = 'TripSplit × Wakeru';
export const DEFAULT_DESCRIPTION =
  'TripSplit by Wakeru: plan wanderlust itineraries, book boutique hotels and villas directly with zero middleman fees, scan receipts with AI OCR, split group expenses fairly, and settle balances effortlessly.';

export const SEO_KEYWORDS: string[] = [
  'TripSplit',
  'Wakeru',
  'Wakeru split',
  'TripSplit expense splitter',
  'group travel expense tracker',
  'split travel bills',
  'bill split app for trips',
  'travel budget planner',
  'min cash flow debt settlement',
  'UPI settlement split',
  'hotel booking',
  'direct hotel booking zero commission',
  'boutique villa booking',
  'wanderlust travel planner',
  'wanderlust itinerary',
  'group trip itinerary planner',
  'AI receipt scanner OCR',
  'community travel blueprints',
  'multi-currency travel expenses',
  'Goa villa and stay booking',
];

export interface BuildMetadataOptions {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noIndex?: boolean;
  ogType?: 'website' | 'article';
  imageUrl?: string;
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords = [],
  noIndex = false,
  ogType = 'website',
  imageUrl,
}: BuildMetadataOptions): Metadata {
  const canonicalPath = path.startsWith('/') ? path : `/${path}`;
  const ogImages = imageUrl
    ? [{ url: imageUrl, alt: title }]
    : [{ url: '/opengraph-image', width: 1200, height: 630, alt: title }];

  return {
    title,
    description,
    keywords: Array.from(new Set([...keywords, ...SEO_KEYWORDS])),
    alternates: {
      canonical: canonicalPath,
    },
    robots: noIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-snippet': -1,
            'max-image-preview': 'large',
            'max-video-preview': -1,
          },
        },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}${canonicalPath}`,
      siteName: SITE_NAME,
      type: ogType,
      locale: 'en_IN',
      images: ogImages,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ogImages.map((img) => img.url),
    },
  };
}

export function buildLandingStructuredData(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'Wakeru',
        alternateName: 'TripSplit × Wakeru',
        url: SITE_URL,
        logo: `${SITE_URL}/icons/icon-512.png`,
        description:
          'Wakeru builds TripSplit — combining wanderlust itinerary planning, group expense splitting, and commission-free direct hotel, villa, and local experience booking.',
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: SITE_NAME,
        url: SITE_URL,
        publisher: { '@id': `${SITE_URL}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_URL}/discover?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE_URL}/#software`,
        name: 'TripSplit by Wakeru',
        applicationCategory: 'TravelApplication',
        applicationSubCategory: 'Expense Splitting & Direct Hotel Booking',
        operatingSystem: 'Web, Android, iOS',
        url: SITE_URL,
        description: DEFAULT_DESCRIPTION,
        featureList: [
          'Equal, percentage, shares, and line-item group expense splitting in minor units',
          'Min-cash-flow debt simplification and instant UPI settlement links',
          '4-stage AI Receipt OCR scanner',
          'Direct commission-free boutique hotel, villa, adventure, and dining bookings',
          'Wanderlust community trip blueprints and day-by-day itinerary schedules',
        ],
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'INR',
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}/#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: 'How does TripSplit handle group travel expense splitting and settlements?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'TripSplit calculates splits in exact minor units across equal, percentage, share, and line-item modes, then runs a min-cash-flow algorithm to reduce group settlements into the fewest transfers.',
            },
          },
          {
            '@type': 'Question',
            name: 'Can I book hotels, villas, and local stays directly through Wakeru without OTA commissions?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. Wakeru Local connects travelers directly with verified boutique villas, hotels, dive schools, guides, and dining venues with transparent host pricing and digital check-in passes.',
            },
          },
          {
            '@type': 'Question',
            name: 'How do wanderlust community itineraries work in TripSplit?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Browse community blueprints for curated destinations, inspect estimated budgets and day-by-day stops, and clone any itinerary into an active group trip in one click.',
            },
          },
        ],
      },
    ],
  };
}
