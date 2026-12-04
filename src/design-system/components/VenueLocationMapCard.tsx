'use client';

import React, { useMemo, useState } from 'react';
import { LeafletMap, type LeafletMarker } from '@/components/map/LeafletMap';
import { Card, CardContent, CardHeader, CardTitle } from './Card';
import { Badge } from './Badge';
import { Button } from './Button';
import { Modal } from './Modal';
import { AppIcon } from './AppIcon';
import { Typography } from './Typography';

export interface VenueLocationMapCardProps {
  venueName: string;
  category?: string;
  address?: string;
  city?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  googleMapsUrl?: string;
  phone?: string;
  cardTitle?: string;
  isConfirmedBooking?: boolean;
  bookingRef?: string;
  rating?: number;
  reviewCount?: number;
}

export function VenueLocationMapCard({
  venueName,
  category = 'venue',
  address,
  city,
  country,
  latitude,
  longitude,
  googleMapsUrl,
  phone,
  cardTitle = 'Location & Arrival Map',
  isConfirmedBooking = false,
  bookingRef,
  rating,
  reviewCount,
}: VenueLocationMapCardProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const hasCoords =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    !Number.isNaN(latitude) &&
    !Number.isNaN(longitude) &&
    (latitude !== 0 || longitude !== 0);

  const lat = hasCoords ? latitude! : 15.2993;
  const lng = hasCoords ? longitude! : 74.124;

  const formattedLocation = useMemo(() => {
    if (address && address.trim()) return address.trim();
    const parts = [city, country].filter(Boolean);
    return parts.length > 0
      ? parts.join(', ')
      : 'Location details available upon booking confirmation';
  }, [address, city, country]);

  const marker = useMemo<LeafletMarker>(
    () => ({
      id: 'venue-pin',
      latitude: lat,
      longitude: lng,
      name: venueName,
      emoji: category.toLowerCase().includes('stay')
        ? '🏨'
        : category.toLowerCase().includes('food') || category.toLowerCase().includes('dine')
          ? '🍽️'
          : category.toLowerCase().includes('rent') || category.toLowerCase().includes('car')
            ? '🚗'
            : '📍',
      type: 'venue',
      subtitle: formattedLocation,
    }),
    [category, formattedLocation, lat, lng, venueName],
  );

  const directionsUrl = useMemo(() => {
    if (googleMapsUrl) return googleMapsUrl;
    if (hasCoords) {
      return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${venueName}, ${formattedLocation}`,
    )}`;
  }, [formattedLocation, googleMapsUrl, hasCoords, lat, lng, venueName]);

  const handleCopy = (value: string, key: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 2000);
    }
  };

  return (
    <>
      <Card variant="outlined" padding="none">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <AppIcon
              name="map-pin"
              size={18}
              color="var(--token-semantic-colors-interaction-primary-default)"
            />
            <CardTitle className="truncate">{cardTitle}</CardTitle>
          </div>
          {isConfirmedBooking ? (
            <Badge variant="verified" size="sm">
              Confirmed {bookingRef ? `#${bookingRef}` : ''}
            </Badge>
          ) : null}
        </CardHeader>

        <CardContent className="space-y-4">
          <LeafletMap
            markers={[marker]}
            initialRegion={{ latitude: lat, longitude: lng }}
            zoom={15}
            height={240}
            showLayerToggle={false}
          />

          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <Typography variant="title" color="textPrimary" truncate>
                {venueName}
              </Typography>
              {rating ? (
                <Badge variant="gold" size="sm">
                  ★ {rating.toFixed(1)} {reviewCount ? `(${reviewCount})` : ''}
                </Badge>
              ) : null}
            </div>
            <Typography variant="bodySm" color="textSecondary">
              {formattedLocation}
            </Typography>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold"
              style={{
                minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                backgroundColor: 'var(--token-semantic-colors-interaction-primary-default)',
                color: 'var(--token-semantic-colors-interaction-on-primary)',
              }}
            >
              <AppIcon name="navigation" size={14} />
              <span>Directions</span>
            </a>

            <Button
              variant="outline"
              size="sm"
              leftIcon={<AppIcon name={copied === 'address' ? 'check' : 'copy'} size={14} />}
              onClick={() => handleCopy(formattedLocation, 'address')}
            >
              {copied === 'address' ? 'Copied' : 'Copy Address'}
            </Button>

            {phone ? (
              <a
                href={`tel:${phone}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border"
                style={{
                  minHeight: 'var(--token-semantic-sizes-touch-target-min)',
                  borderColor: 'var(--token-semantic-colors-border-strong)',
                  color: 'var(--token-semantic-colors-text-primary)',
                }}
              >
                <AppIcon name="phone" size={14} />
                <span>Call Host</span>
              </a>
            ) : null}

            <Button
              variant="ghost"
              size="sm"
              leftIcon={<AppIcon name="external-link" size={14} />}
              onClick={() => setIsFullscreen(true)}
            >
              Expand Map
            </Button>
          </div>
        </CardContent>
      </Card>

      <Modal
        isOpen={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        title={venueName}
        description={formattedLocation}
        maxWidth="3xl"
      >
        <LeafletMap
          markers={[marker]}
          initialRegion={{ latitude: lat, longitude: lng }}
          zoom={15}
          height={460}
        />
      </Modal>
    </>
  );
}

export default VenueLocationMapCard;
