import React from 'react';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import BusinessDetailClientPage from './client-page';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const baseUrl = (
    process.env.WAKERU_API_BASE_URL ||
    'https://wakeru.onrender.com/api/v1'
  ).replace(/\/+$/, '');

  let title = 'Verified Stay & Local Venue Booking';
  let description =
    'View verified stay details, transparent host rates, amenities, and authentic traveler reviews on Wakeru Local.';
  let imageUrl: string | undefined;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${baseUrl}/discover/businesses/${encodeURIComponent(id)}`, {
      signal: controller.signal,
      next: { revalidate: 1800 },
    });
    clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as {
        data?: {
          business?: {
            businessName?: string;
            name?: string;
            city?: string;
            category?: string;
            description?: string;
            coverImageUrl?: string;
            media?: Array<{ url?: string }>;
          };
          businessName?: string;
          name?: string;
          city?: string;
          description?: string;
          coverImageUrl?: string;
          media?: Array<{ url?: string }>;
        };
      };
      const b = json?.data?.business || json?.data;
      const venueName = b?.businessName || b?.name;
      if (venueName) {
        title = b?.city ? `${venueName} (${b.city}) — Book Direct` : `${venueName} — Book Direct`;
        description =
          b?.description?.slice(0, 155) ||
          `Book ${venueName}${b?.city ? ` in ${b.city}` : ''} directly with verified local host pricing and zero OTA fees on Wakeru.`;
        imageUrl = b?.coverImageUrl || b?.media?.[0]?.url;
      }
    }
  } catch {
    // Use fallback metadata if upstream is unreachable during SSR/build
  }

  return buildPageMetadata({
    title,
    description,
    path: `/discover/business/${encodeURIComponent(id)}`,
    imageUrl,
    keywords: [
      title,
      'hotel booking',
      'villa booking',
      'direct stay booking',
      'Wakeru Local',
    ],
  });
}

export default function BusinessDetailPage() {
  return <BusinessDetailClientPage />;
}// import React from 'react';
// import type { Metadata } from 'next';
// import { buildPageMetadata } from '@/lib/seo';
// import BusinessDetailClientPage from './client-page';

// export async function generateMetadata({
//   params,
// }: {
//   params: Promise<{ id: string }>;
// }): Promise<Metadata> {
//   const { id } = await params;
//   const baseUrl = (
//     process.env.WAKERU_API_BASE_URL ||
//     'https://wakeru.onrender.com/api/v1'
//   ).replace(/\/+$/, '');

//   let title = 'Verified Stay & Local Venue Booking';
//   let description =
//     'View verified stay details, transparent host rates, amenities, and authentic traveler reviews on Wakeru Local.';
//   let imageUrl: string | undefined;

//   try {
//     const controller = new AbortController();
//     const timer = setTimeout(() => controller.abort(), 2500);
//     const res = await fetch(`${baseUrl}/discover/businesses/${encodeURIComponent(id)}`, {
//       signal: controller.signal,
//       next: { revalidate: 1800 },
//     });
//     clearTimeout(timer);
//     if (res.ok) {
//       const json = (await res.json()) as {
//         data?: {
//           business?: {
//             name?: string;
//             city?: string;
//             category?: string;
//             description?: string;
//             coverImageUrl?: string;
//           };
//           name?: string;
//           city?: string;
//           description?: string;
//           coverImageUrl?: string;
//         };
//       };
//       const b = json?.data?.business || json?.data;
//       if (b?.name) {
//         title = b.city ? `${b.name} (${b.city}) — Book Direct` : `${b.name} — Book Direct`;
//         description =
//           b.description?.slice(0, 155) ||
//           `Book ${b.name}${b.city ? ` in ${b.city}` : ''} directly with verified local host pricing and zero OTA fees on Wakeru.`;
//         imageUrl = b.coverImageUrl;
//       }
//     }
//   } catch {
//     // Use fallback metadata if upstream is unreachable during SSR/build
//   }

//   return buildPageMetadata({
//     title,
//     description,
//     path: `/discover/business/${encodeURIComponent(id)}`,
//     imageUrl,
//     keywords: [
//       title,
//       'hotel booking',
//       'villa booking',
//       'direct stay booking',
//       'Wakeru Local',
//     ],
//   });
// }

// export default function BusinessDetailPage() {
//   return <BusinessDetailClientPage />;
// }
