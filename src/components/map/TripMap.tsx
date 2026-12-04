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
  const markers = useMemo<LeafletMarker[]>(() => {
    return stops
      .filter(
        (stop) =>
          typeof stop.location?.lat === 'number' &&
          typeof stop.location?.lng === 'number' &&
          !Number.isNaN(stop.location.lat) &&
          !Number.isNaN(stop.location.lng),
      )
      .map((stop, idx) => {
        const stopId = stop._id || stop.id || `stop-${idx}`;
        const spent = stop.totalSpentBase ?? 0;
        return {
          id: stopId,
          latitude: stop.location!.lat,
          longitude: stop.location!.lng,
          name: stop.name,
          emoji: stop.emoji || '📍',
          type: 'stop' as const,
          subtitle: `${stop.location?.formattedAddress || ''}${spent > 0 ? ` • ${formatCurrency(spent, baseCurrency)}` : ''}`.trim(),
        };
      });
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
    <div className={`relative ${className}`}>
      <div
        className="absolute top-3 left-3 flex items-center gap-2 rounded-full px-3 py-1.5 border"
        style={{
          zIndex: 'var(--token-semantic-z-index-raised)',
          backgroundColor: 'var(--token-semantic-colors-surface-fixed-dark)',
          color: 'var(--token-semantic-colors-text-on-fixed-dark)',
          borderColor: 'var(--token-semantic-colors-border-subtle)',
        }}
      >
        <AppIcon name="map" size={14} />
        <span className="text-xs font-bold">
          {markers.length} {markers.length === 1 ? 'Stop' : 'Stops'} Mapped
        </span>
      </div>

      <LeafletMap
        markers={markers}
        height={height}
        autoFitOnUpdate
        onMarkerPress={(id) => onStopPress?.(id)}
      />
    </div>
  );
}

export default TripMap;
