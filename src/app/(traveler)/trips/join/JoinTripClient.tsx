'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { tripsApi } from '@/api/trips';
import { useJoinTrip } from '@/hooks/useTrips';
import { formatDateRange } from '@/lib/formatters';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Typography } from '@/design-system/components/Typography';

export function JoinTripClient({ initialCode = '' }: { initialCode?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramCode = (
    initialCode ||
    searchParams.get('code') ||
    searchParams.get('inviteCode') ||
    ''
  )
    .toUpperCase()
    .slice(0, 8);

  const [inviteCode, setInviteCode] = useState(paramCode);
  const cleanCode = inviteCode.trim().toUpperCase();

  const { mutate: joinTrip, isPending } = useJoinTrip();

  const previewQuery = useQuery({
    queryKey: ['trips', 'join-preview', cleanCode],
    queryFn: async () => {
      const res = await tripsApi.getTripPreview(cleanCode);
      return res.data?.trip ?? null;
    },
    enabled: cleanCode.length === 8,
    retry: false,
  });

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (cleanCode.length !== 8) {
      showToast.warning(
        'Invalid Code',
        'Please enter a valid 8-character trip invite code.',
      );
      return;
    }

    joinTrip(cleanCode, {
      onSuccess: (res) => {
        const tripId = res?.trip?._id || res?.trip?.id;
        router.replace(tripId ? `/trips/${tripId}` : '/trips');
      },
      onError: (err) => {
        showToast.fromError(err, 'Unable to Join Trip');
      },
    });
  };

  return (
    <div className="max-w-lg mx-auto py-6 space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.back()}
        leftIcon={<AppIcon name="arrow-left" size={18} />}
      >
        Back
      </Button>

      <GlassCard padding="xl" className="space-y-6">
        <div className="text-center space-y-2">
          <div
            className="mx-auto inline-flex items-center justify-center rounded-full"
            style={{
              width: 'var(--token-semantic-sizes-avatar-xl)',
              height: 'var(--token-semantic-sizes-avatar-xl)',
              backgroundColor:
                'var(--token-semantic-colors-interaction-primary-soft)',
              color: 'var(--token-semantic-colors-interaction-primary-default)',
            }}
          >
            <AppIcon name="user-plus" size={28} />
          </div>
          <Typography variant="h2" weight="bold" color="textPrimary" align="center">
            Join a Group Trip
          </Typography>
          <Typography variant="bodySm" color="textSecondary" align="center">
            Enter the 8-character invite code shared by your trip organizer.
          </Typography>
        </div>

        <form onSubmit={handleJoin} className="space-y-4">
          <Input
            label="Invite Code"
            placeholder="ABCD1234"
            maxLength={8}
            value={inviteCode}
            onChangeText={(val) =>
              setInviteCode(val.toUpperCase().replace(/[^A-Z0-9]/g, ''))
            }
            required
          />

          {cleanCode.length === 8 && previewQuery.isLoading ? (
            <Skeleton height={88} />
          ) : null}

          {cleanCode.length === 8 && previewQuery.data ? (
            <Card variant="outlined" padding="md" className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Typography variant="subtitle" weight="bold" color="textPrimary">
                  {previewQuery.data.title || 'Trip Preview'}
                </Typography>
                <Badge variant="verified" label="Found" />
              </div>
              <Typography variant="caption" color="textSecondary">
                {formatDateRange(
                  previewQuery.data.startDate,
                  previewQuery.data.endDate,
                )}
              </Typography>
            </Card>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={isPending}
            disabled={isPending || cleanCode.length !== 8}
          >
            Request to Join Trip
          </Button>
        </form>
      </GlassCard>
    </div>
  );
}
