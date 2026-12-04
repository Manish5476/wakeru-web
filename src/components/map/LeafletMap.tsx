'use client';

import dynamic from 'next/dynamic';
import React from 'react';
import { Skeleton } from '@/design-system/components/Feedback';
import type {
  LeafletMapProps,
  LeafletMapStyle,
  LeafletMarker,
  LeafletPolyline,
  LeafletRegion,
} from './LeafletMapInner';

export type {
  LeafletMapProps,
  LeafletMapStyle,
  LeafletMarker,
  LeafletPolyline,
  LeafletRegion,
};

const DynamicLeafletMap = dynamic<LeafletMapProps>(() => import('./LeafletMapInner'), {
  ssr: false,
  loading: () => <Skeleton height={360} />,
});

export function LeafletMap(props: LeafletMapProps) {
  return <DynamicLeafletMap {...props} />;
}

export default LeafletMap;
