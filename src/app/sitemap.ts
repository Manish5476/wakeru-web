import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

interface PublicBusinessSummary {
  id?: string;
  _id?: string;
  updatedAt?: string;
}

interface PublicBlueprintSummary {
  slug?: string;
  updatedAt?: string;
}

function getUpstreamBaseUrl(): string {
  return (
    process.env.WAKERU_API_BASE_URL ||
    'https://wakeru.onrender.com/api/v1'
  ).replace(/\/+$/, '');
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/discover`, lastModified: now, changeFrequency: 'daily', priority: 0.95 },
    { url: `${SITE_URL}/explore`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/community`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/compare`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/plans`, lastModified: now, changeFrequency: 'weekly', priority: 0.75 },
    { url: `${SITE_URL}/trips/join`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE_URL}/onboarding`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/login`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/register`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
  ];

  const baseUrl = getUpstreamBaseUrl();
  const [bizRes, blueprintRes] = await Promise.all([
    fetchJsonWithTimeout<{ data?: { businesses?: PublicBusinessSummary[] } | PublicBusinessSummary[] }>(
      `${baseUrl}/discover/businesses/nearby?limit=40`,
    ),
    fetchJsonWithTimeout<{ data?: { plans?: PublicBlueprintSummary[] } | PublicBlueprintSummary[] }>(
      `${baseUrl}/community/plans?limit=40`,
    ),
  ]);

  const bizRaw = Array.isArray(bizRes?.data)
    ? bizRes.data
    : bizRes?.data && 'businesses' in bizRes.data && Array.isArray(bizRes.data.businesses)
      ? bizRes.data.businesses
      : [];

  const businessEntries: MetadataRoute.Sitemap = bizRaw
    .map((b) => {
      const id = b.id || b._id;
      if (!id) return null;
      return {
        url: `${SITE_URL}/discover/business/${encodeURIComponent(id)}`,
        lastModified: b.updatedAt ? new Date(b.updatedAt) : now,
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const bpRaw = Array.isArray(blueprintRes?.data)
    ? blueprintRes.data
    : blueprintRes?.data && 'plans' in blueprintRes.data && Array.isArray(blueprintRes.data.plans)
      ? blueprintRes.data.plans
      : [];

  const blueprintEntries: MetadataRoute.Sitemap = bpRaw
    .map((bp) => {
      if (!bp.slug) return null;
      return {
        url: `${SITE_URL}/community/${encodeURIComponent(bp.slug)}`,
        lastModified: bp.updatedAt ? new Date(bp.updatedAt) : now,
        changeFrequency: 'weekly' as const,
        priority: 0.75,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  return [...staticEntries, ...businessEntries, ...blueprintEntries];
}
