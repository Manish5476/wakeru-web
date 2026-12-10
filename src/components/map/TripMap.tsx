'use client';

import React, { useMemo } from 'react';
import { formatCurrency } from '@/lib/formatters';
import { AppIcon } from '@/design-system/components/AppIcon';
import { EmptyState } from '@/design-system/components/Feedback';
import { LeafletMap, type LeafletMarker } from './LeafletMap';

export interface TripMapStop {
  _id?: string;
  id?: string;
  name: string;
  emoji?: string;
  location?: { lat: number; lng: number; formattedAddress?: string };
  totalSpentBase?: number;
  currency?: string;
  expenseCount?: number;
}

export interface TripMapProps {
  stops: TripMapStop[];
  baseCurrency?: string;
  onStopPress?: (stopId: string) => void;
  height?: number;
  className?: string;
}

export function TripMap({
  stops,
  baseCurrency = 'INR',
  onStopPress,
  height = 400,
  className = '',
}: TripMapProps) {
  const { markers, totalMappedSpend } = useMemo(() => {
    const validStops = stops.filter(
      (stop) =>
        typeof stop.location?.lat === 'number' &&
        typeof stop.location?.lng === 'number' &&
        Number.isFinite(stop.location.lat) &&
        Number.isFinite(stop.location.lng),
    );

    const spendSum = validStops.reduce(
      (sum, stop) => sum + (stop.totalSpentBase ?? 0),
      0,
    );

    const mapped: LeafletMarker[] = validStops.map((stop, idx) => {
      const stopId = stop._id || stop.id || `stop-${idx}`;
      const spent = stop.totalSpentBase ?? 0;
      const details = [
        stop.location?.formattedAddress?.trim() || null,
        spent > 0 ? formatCurrency(spent, baseCurrency) : null,
        stop.expenseCount && stop.expenseCount > 0
          ? `${stop.expenseCount} expense${stop.expenseCount === 1 ? '' : 's'}`
          : null,
      ]
        .filter(Boolean)
        .join(' · ');

      return {
        id: stopId,
        latitude: stop.location!.lat,
        longitude: stop.location!.lng,
        name: `${idx + 1}. ${stop.name}`,
        emoji: stop.emoji || '📍',
        type: 'stop' as const,
        subtitle: details || undefined,
      };
    });

    return { markers: mapped, totalMappedSpend: spendSum };
  }, [baseCurrency, stops]);

  if (markers.length === 0) {
    return (
      <EmptyState
        icon="map-pin"
        title="No mapped stops yet"
        description="Add coordinates or addresses to trip stops to visualize your itinerary route on the map."
      />
    );
  }

  return (
    <div className={`relative isolate ${className}`}>
      <LeafletMap
        markers={markers}
        height={height}
        autoFitOnUpdate
        onMarkerPress={(id) => onStopPress?.(id)}
      />

      {/* Bottom-left summary pill (avoids overlapping Leaflet's top-left zoom buttons) */}
      <div
        className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2 rounded-full border px-3 py-1.5"
        style={{
          zIndex: 450,
          backgroundColor: 'var(--token-semantic-colors-surface-raised)',
          color: 'var(--token-semantic-colors-text-primary)',
          borderColor: 'var(--token-semantic-colors-border-default)',
          boxShadow: 'var(--token-semantic-shadows-raised)',
        }}
      >
        <AppIcon
          name="map"
          size={14}
          color="var(--token-semantic-colors-interaction-primary-default)"
        />
        <span className="text-xs font-bold">
          {markers.length} {markers.length === 1 ? 'Stop' : 'Stops'} Mapped
        </span>
        {totalMappedSpend > 0 ? (
          <span
            className="border-l pl-2 text-xs font-semibold tabular-nums"
            style={{
              borderColor: 'var(--token-semantic-colors-border-subtle)',
              color: 'var(--token-semantic-colors-text-secondary)',
              fontFamily: 'var(--token-semantic-typography-numeric-family)',
              fontVariantNumeric: 'var(--token-semantic-typography-currency-variant)',
            }}
          >
            {formatCurrency(totalMappedSpend, baseCurrency)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export default TripMap;// 'use client';

// import React, { useMemo } from 'react';
// import { formatCurrency } from '@/lib/formatters';
// import { AppIcon } from '@/design-system/components/AppIcon';
// import { EmptyState } from '@/design-system/components/Feedback';
// import { LeafletMap, type LeafletMarker } from './LeafletMap';

// export interface TripMapStop {
//   _id?: string;
//   id?: string;
//   name: string;
//   emoji?: string;
//   location?: { lat: number; lng: number; formattedAddress?: string };
//   totalSpentBase?: number;
//   currency?: string;
//   expenseCount?: number;
// }

// export interface TripMapProps {
//   stops: TripMapStop[];
//   baseCurrency?: string;
//   onStopPress?: (stopId: string) => void;
//   height?: number;
//   className?: string;
// }

// export function TripMap({
//   stops,
//   baseCurrency = 'INR',
//   onStopPress,
//   height = 400,
//   className = '',
// }: TripMapProps) {
//   const markers = useMemo<LeafletMarker[]>(() => {
//     return stops
//       .filter(
//         (stop) =>
//           typeof stop.location?.lat === 'number' &&
//           typeof stop.location?.lng === 'number' &&
//           !Number.isNaN(stop.location.lat) &&
//           !Number.isNaN(stop.location.lng),
//       )
//       .map((stop, idx) => {
//         const stopId = stop._id || stop.id || `stop-${idx}`;
//         const spent = stop.totalSpentBase ?? 0;
//         return {
//           id: stopId,
//           latitude: stop.location!.lat,
//           longitude: stop.location!.lng,
//           name: stop.name,
//           emoji: stop.emoji || '📍',
//           type: 'stop' as const,
//           subtitle: `${stop.location?.formattedAddress || ''}${spent > 0 ? ` • ${formatCurrency(spent, baseCurrency)}` : ''}`.trim(),
//         };
//       });
//   }, [baseCurrency, stops]);

//   if (markers.length === 0) {
//     return (
//       <EmptyState
//         icon="map-pin"
//         title="No mapped stops yet"
//         description="Add coordinates or addresses to trip stops to visualize your itinerary route on the map."
//       />
//     );
//   }

//   return (
//     <div className={`relative ${className}`}>
//       <div
//         className="absolute top-3 left-3 flex items-center gap-2 rounded-full px-3 py-1.5 border"
//         style={{
//           zIndex: 'var(--token-semantic-z-index-raised)',
//           backgroundColor: 'var(--token-semantic-colors-surface-fixed-dark)',
//           color: 'var(--token-semantic-colors-text-on-fixed-dark)',
//           borderColor: 'var(--token-semantic-colors-border-subtle)',
//         }}
//       >
//         <AppIcon name="map" size={14} />
//         <span className="text-xs font-bold">
//           {markers.length} {markers.length === 1 ? 'Stop' : 'Stops'} Mapped
//         </span>
//       </div>

//       <LeafletMap
//         markers={markers}
//         height={height}
//         autoFitOnUpdate
//         onMarkerPress={(id) => onStopPress?.(id)}
//       />
//     </div>
//   );
// }

// export default TripMap;
