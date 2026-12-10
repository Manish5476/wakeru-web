'use client';

import dynamic from 'next/dynamic';
import React from 'react';
import { AppIcon } from '@/design-system/components/AppIcon';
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

function MapLoadingFallback() {
  return (
    <div
      role="status"
      aria-label="Loading map"
      className="flex h-full w-full flex-col items-center justify-center gap-2 border animate-pulse"
      style={{
        borderRadius: 'var(--token-semantic-radii-card)',
        borderColor: 'var(--token-semantic-colors-border-default)',
        backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
        color: 'var(--token-semantic-colors-text-tertiary)',
      }}
    >
      <AppIcon name="map" size={22} />
      <span
        className="font-medium"
        style={{ fontSize: 'var(--token-semantic-typography-caption-size)' }}
      >
        Loading map…
      </span>
    </div>
  );
}

const DynamicLeafletMap = dynamic<LeafletMapProps>(() => import('./LeafletMapInner'), {
  ssr: false,
  loading: () => <MapLoadingFallback />,
});

export function LeafletMap(props: LeafletMapProps) {
  const height = props.height ?? 360;

  return (
    <div
      className={`relative w-full ${props.className ?? ''}`}
      style={{ height: `${height}px` }}
    >
      <DynamicLeafletMap {...props} className="" />
    </div>
  );
}

export default LeafletMap;// 'use client';

// import dynamic from 'next/dynamic';
// import React from 'react';
// import { Skeleton } from '@/design-system/components/Feedback';
// import type {
//   LeafletMapProps,
//   LeafletMapStyle,
//   LeafletMarker,
//   LeafletPolyline,
//   LeafletRegion,
// } from './LeafletMapInner';

// export type {
//   LeafletMapProps,
//   LeafletMapStyle,
//   LeafletMarker,
//   LeafletPolyline,
//   LeafletRegion,
// };

// const DynamicLeafletMap = dynamic<LeafletMapProps>(() => import('./LeafletMapInner'), {
//   ssr: false,
//   loading: () => <Skeleton height={360} />,
// });

// export function LeafletMap(props: LeafletMapProps) {
//   return <DynamicLeafletMap {...props} />;
// }

// export default LeafletMap;
