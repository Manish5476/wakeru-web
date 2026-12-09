'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useThemeStore } from '@/stores/theme.store';
import { AppIcon } from '@/design-system/components/AppIcon';

export type LeafletMapStyle = 'voyager' | 'satellite' | 'dark' | 'positron';

export interface LeafletMarker {
  id: string;
  latitude: number;
  longitude: number;
  title?: string;
  name?: string;
  subtitle?: string;
  emoji?: string;
  type?: 'stop' | 'expense' | 'user' | 'custom' | 'venue';
  color?: string;
  amount?: number;
  category?: string;
  paidByName?: string;
  timestamp?: string;
  isHighlighted?: boolean;
  address?: string;
}

export interface LeafletPolyline {
  latitude: number;
  longitude: number;
}

export interface LeafletRegion {
  latitude: number;
  longitude: number;
  latitudeDelta?: number;
  longitudeDelta?: number;
}

export interface LeafletMapProps {
  markers?: LeafletMarker[];
  polylines?: LeafletPolyline[];
  initialRegion?: LeafletRegion;
  zoom?: number;
  interactive?: boolean;
  onMapPress?: (coordinate: { latitude: number; longitude: number }) => void;
  onMarkerPress?: (markerId: string) => void;
  mapStyle?: LeafletMapStyle;
  height?: number;
  autoFitOnUpdate?: boolean;
  showLayerToggle?: boolean;
  className?: string;
}

const TILE_URLS: Record<LeafletMapStyle, { url: string; attribution: string; label: string }> = {
  voyager: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    label: 'Light',
  },
  positron: {
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    label: 'Light',
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    label: 'Dark',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    label: 'Satellite',
  },
};

function createPinIcon(marker: LeafletMarker): L.DivIcon {
  const emoji = marker.emoji || (marker.type === 'expense' ? '💳' : '📍');
  const titleText = marker.name || marker.title || '';
  const escapedTitle = titleText
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const borderColor = marker.color || 'var(--token-semantic-colors-interaction-primary-default)';

  return L.divIcon({
    className: 'wakeru-leaflet-pin',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:9999px;background:var(--token-semantic-colors-surface-fixed-dark);color:var(--token-semantic-colors-text-on-fixed-dark);border:2px solid ${borderColor};box-shadow:var(--token-semantic-shadows-raised);font-size:12px;font-weight:700;white-space:nowrap;">
      <span>${emoji}</span>${escapedTitle ? `<span style="max-width:110px;overflow:hidden;text-overflow:ellipsis;">${escapedTitle}</span>` : ''}
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [16, 16],
  });
}

function MapBoundsController({
  markers,
  autoFitOnUpdate,
}: {
  markers: LeafletMarker[];
  autoFitOnUpdate: boolean;
}) {
  const map = useMap();
  const fittedRef = useRef(false);

  useEffect(() => {
    if ((!fittedRef.current || autoFitOnUpdate) && markers.length > 1) {
      const bounds = L.latLngBounds(
        markers.map((m) => [m.latitude, m.longitude] as [number, number]),
      );
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
        fittedRef.current = true;
      }
    }
  }, [autoFitOnUpdate, map, markers]);

  return null;
}

function MapClickHandler({
  onMapPress,
}: {
  onMapPress?: (coord: { latitude: number; longitude: number }) => void;
}) {
  useMapEvents({
    click: (e) => {
      onMapPress?.({ latitude: e.latlng.lat, longitude: e.latlng.lng });
    },
  });
  return null;
}

export default function LeafletMapInner({
  markers = [],
  polylines = [],
  initialRegion,
  zoom = 13,
  interactive = true,
  onMapPress,
  onMarkerPress,
  mapStyle,
  height = 360,
  autoFitOnUpdate = true,
  showLayerToggle = true,
  className = '',
}: LeafletMapProps) {
  const isDark = useThemeStore((s) => s.isDark);
  const [manualStyle, setManualStyle] = useState<LeafletMapStyle | null>(null);

  const effectiveStyle = manualStyle || mapStyle || (isDark ? 'dark' : 'voyager');
  const tile = TILE_URLS[effectiveStyle] || TILE_URLS.voyager;

  const center = useMemo<[number, number]>(() => {
    if (initialRegion) {
      return [initialRegion.latitude, initialRegion.longitude];
    }
    if (markers.length > 0) {
      return [markers[0].latitude, markers[0].longitude];
    }
    return [15.2993, 74.124];
  }, [initialRegion, markers]);

  const routePositions = useMemo<[number, number][]>(() => {
    if (polylines.length > 0) {
      return polylines.map((p) => [p.latitude, p.longitude]);
    }
    return markers
      .filter((m) => m.type === 'stop')
      .map((m) => [m.latitude, m.longitude]);
  }, [markers, polylines]);

  return (
    <div
      className={`relative w-full overflow-hidden border ${className}`}
      style={{
        height: `${height}px`,
        borderRadius: 'var(--token-semantic-radii-card)',
        borderColor: 'var(--token-semantic-colors-border-default)',
        backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
      }}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={interactive}
        dragging={interactive}
        zoomControl={interactive}
        className="h-full w-full"
        style={{ zIndex: 1 }}
      >
        <TileLayer url={tile.url} attribution={tile.attribution} />
        <MapBoundsController markers={markers} autoFitOnUpdate={autoFitOnUpdate} />
        {onMapPress ? <MapClickHandler onMapPress={onMapPress} /> : null}

        {routePositions.length > 1 ? (
          <Polyline
            positions={routePositions}
            pathOptions={{ dashArray: '6 8', weight: 3, opacity: 0.85 }}
          />
        ) : null}

        {markers.map((marker) => (
          <Marker
            key={marker.id}
            position={[marker.latitude, marker.longitude]}
            icon={createPinIcon(marker)}
            eventHandlers={{
              click: () => onMarkerPress?.(marker.id),
            }}
          >
            {marker.name || marker.title || marker.subtitle ? (
              <Popup>
                <div className="space-y-1 text-xs">
                  <p className="font-bold">
                    {marker.emoji ? `${marker.emoji} ` : ''}
                    {marker.name || marker.title}
                  </p>
                  {marker.subtitle || marker.address ? (
                    <p>{marker.subtitle || marker.address}</p>
                  ) : null}
                </div>
              </Popup>
            ) : null}
          </Marker>
        ))}
      </MapContainer>

      {showLayerToggle ? (
        <div
          role="group"
          aria-label="Map style"
          className="absolute top-3 right-3 flex items-center gap-1 rounded-full p-1"
          style={{
            zIndex: 'var(--token-semantic-z-index-raised)',
            backgroundColor: 'var(--token-semantic-colors-surface-fixed-dark)',
            color: 'var(--token-semantic-colors-text-on-fixed-dark)',
            boxShadow: 'var(--token-semantic-shadows-raised)',
          }}
        >
          {(['positron', 'voyager', 'dark', 'satellite'] as const).map((styleKey) => {
            const selected = effectiveStyle === styleKey;
            const iconName =
              styleKey === 'dark'
                ? 'moon'
                : styleKey === 'satellite'
                  ? 'layers'
                  : styleKey === 'positron'
                    ? 'map-pin'
                    : 'globe';
            return (
              <button
                key={styleKey}
                type="button"
                onClick={() => setManualStyle(styleKey)}
                aria-pressed={selected}
                aria-label={`${TILE_URLS[styleKey].label} map`}
                title={`${TILE_URLS[styleKey].label} map`}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: selected
                    ? 'var(--token-semantic-colors-interaction-primary-default)'
                    : 'transparent',
                  color: selected
                    ? 'var(--token-semantic-colors-interaction-on-primary)'
                    : 'var(--token-semantic-colors-text-on-fixed-dark)',
                }}
              >
                <span
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: selected
                      ? 'color-mix(in srgb, var(--token-semantic-colors-interaction-on-primary) 18%, transparent)'
                      : 'transparent',
                  }}
                >
                  <AppIcon name={iconName} size={13} />
                </span>
                {TILE_URLS[styleKey].label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
