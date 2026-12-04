import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { CommunityBlueprintDetailClient } from './CommunityBlueprintDetailClient';
import { RouteLoadingView } from '@/components/common/RouteBoundaries';

export const metadata: Metadata = {
  title: 'Blueprint Details | TripSplit',
  description: 'Inspect itinerary stops, budget estimates, and clone to your trips.',
};

export default async function CommunityBlueprintDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <Suspense fallback={<RouteLoadingView />}>
      <CommunityBlueprintDetailClient slug={slug} />
    </Suspense>
  );
}
