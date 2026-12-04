'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  useAcceptInvitation,
  useDeclineInvitation,
  usePendingInvitations,
} from '@/hooks/useInvitations';
import { formatDateRange } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Button } from '@/design-system/components/Button';
import {
  EmptyState,
  RetryErrorState,
  Skeleton,
} from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Avatar } from '@/design-system/components/Primitives';
import { Typography } from '@/design-system/components/Typography';

export function InvitationsClient() {
  const router = useRouter();
  const {
    data: invitations = [],
    isLoading,
    isError,
    error,
    isFetching,
    refetch,
  } = usePendingInvitations();
  const { mutate: acceptInv, isPending: isAccepting } = useAcceptInvitation();
  const { mutate: declineInv, isPending: isDeclining } = useDeclineInvitation();
  const isResponding = isAccepting || isDeclining;

  const pendingInvites = invitations.filter((i) => i.status === 'pending');

  const handleAction = (
    invitationId: string,
    action: 'accept' | 'decline',
    tripId?: string,
  ) => {
    const run = () => {
      if (action === 'accept') {
        acceptInv(invitationId, {
          onSuccess: () => {
            showToast.success(
              'Trip Joined Successfully',
              'You are now part of this expedition.',
            );
            if (tripId) {
              router.push(`/trips/${tripId}`);
            }
          },
          onError: (err) => {
            showToast.fromError(err, 'Failed to accept invitation');
          },
        });
      } else {
        declineInv(invitationId, {
          onSuccess: () => {
            showToast.info('Invitation Declined', 'Removed from pending list.');
          },
          onError: (err) => {
            showToast.fromError(err, 'Failed to decline invitation');
          },
        });
      }
    };

    if (action === 'decline') {
      showConfirmDialog({
        title: 'Decline Invitation',
        message: 'Are you sure you want to decline this trip invitation?',
        confirmLabel: 'Decline',
        destructive: true,
        onConfirm: run,
      });
      return;
    }

    run();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            leftIcon={<AppIcon name="arrow-left" size={18} />}
          >
            Back
          </Button>
          <div>
            <Typography variant="h1" weight="bold" color="textPrimary">
              Trip Invitations
            </Typography>
            <Typography variant="bodySm" color="textSecondary">
              Pending group invites sent to your account.
            </Typography>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          loading={isFetching}
          onClick={() => void refetch()}
          leftIcon={<AppIcon name="refresh-cw" size={16} />}
        >
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton height={116} />
          <Skeleton height={116} />
        </div>
      ) : isError ? (
        <RetryErrorState
          title="Unable to load invitations"
          message={
            error instanceof Error
              ? error.message
              : 'Please try again in a moment.'
          }
          onRetry={() => void refetch()}
        />
      ) : pendingInvites.length === 0 ? (
        <EmptyState
          icon="mail"
          title="No pending invitations"
          description="When a friend invites you to collaborate on a trip, it will show up here."
          actionLabel="Join with Invite Code"
          onAction={() => router.push('/trips/join')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pendingInvites.map((inv) => {
            const tripRef =
              typeof inv.tripId === 'object' && inv.tripId !== null
                ? inv.tripId
                : undefined;
            const tripId =
              typeof inv.tripId === 'string'
                ? inv.tripId
                : tripRef?._id;
            const inviterName =
              inv.fromUser?.displayName ||
              inv.fromUser?.name ||
              'Travel Organizer';
            const inviterPhoto = inv.fromUser?.photoURL;
            const tripTitle = tripRef?.name || 'Group Trip';

            return (
              <GlassCard key={inv._id} padding="lg" className="space-y-4">
                <div className="flex items-start gap-3">
                  <Avatar
                    url={inviterPhoto}
                    fallback={inviterName.charAt(0).toUpperCase()}
                    size="md"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <Typography variant="subtitle" weight="bold" color="textPrimary">
                      {tripTitle}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Invited by {inviterName}
                    </Typography>
                    {tripRef?.destination ? (
                      <Typography variant="caption" color="textTertiary">
                        {tripRef.destination}
                      </Typography>
                    ) : null}
                    {inv.createdAt ? (
                      <Typography variant="caption" color="textTertiary">
                        Sent {formatDateRange(inv.createdAt, inv.expiresAt)}
                      </Typography>
                    ) : null}
                    {inv.message ? (
                      <Typography variant="caption" color="textPrimary">
                        &ldquo;{inv.message}&rdquo;
                      </Typography>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={isResponding}
                    loading={isAccepting}
                    onClick={() => handleAction(inv._id, 'accept', tripId)}
                    leftIcon={<AppIcon name="check" size={16} />}
                  >
                    Accept &amp; Join
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isResponding}
                    onClick={() => handleAction(inv._id, 'decline', tripId)}
                  >
                    Decline
                  </Button>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
