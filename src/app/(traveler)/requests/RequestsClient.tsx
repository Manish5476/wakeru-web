'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { joinRequestsApi } from '@/api/joinRequests';
import {
  useAcceptInvitation,
  useCancelInvitation,
  useDeclineInvitation,
  usePendingInvitations,
  useSentInvitations,
} from '@/hooks/useInvitations';
import { useAdminJoinRequests } from '@/hooks/useJoinRequests';
import { getInitials } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type RequestTab = 'incoming' | 'join_requests' | 'sent';

interface InvitationItem {
  _id: string;
  tripTitle?: string;
  fromName?: string;
  toEmail?: string;
  toName?: string;
  message?: string;
  status?: string;
  tripId?: { _id: string; title: string };
  fromUser?: { displayName?: string };
}

interface JoinRequestItem {
  _id: string;
  tripId: string | { _id: string; title?: string };
  tripTitle?: string;
  userName?: string;
  fromName?: string;
  message?: string;
  user?: { displayName?: string };
}

export function RequestsClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<RequestTab>('incoming');

  const { data: incomingData, isLoading: incomingLoading } = usePendingInvitations();
  const { data: sentData, isLoading: sentLoading } = useSentInvitations();
  const { data: joinReqData, isLoading: joinLoading } = useAdminJoinRequests();

  const { mutate: acceptInvite, isPending: isAccepting } = useAcceptInvitation();
  const { mutate: declineInvite, isPending: isDeclining } = useDeclineInvitation();
  const { mutate: cancelInvite, isPending: isCancelling } = useCancelInvitation();

  const { mutate: approveJoin, isPending: isApproving } = useMutation({
    mutationFn: ({ tripId, requestId }: { tripId: string; requestId: string }) =>
      joinRequestsApi.approve(tripId, requestId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-join-requests'] });
      void queryClient.invalidateQueries({ queryKey: ['trips'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      showToast.success('Approved', 'Traveler added to trip members.');
    },
  });

  const { mutate: rejectJoin, isPending: isRejecting } = useMutation({
    mutationFn: ({ tripId, requestId }: { tripId: string; requestId: string }) =>
      joinRequestsApi.reject(tripId, requestId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-join-requests'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      showToast.info('Rejected', 'Join request declined.');
    },
  });

  const incoming = (Array.isArray(incomingData) ? incomingData : []) as InvitationItem[];
  const sent = (Array.isArray(sentData) ? sentData : []) as InvitationItem[];
  const joinRequests = (Array.isArray(joinReqData) ? joinReqData : []) as JoinRequestItem[];

  const handleAcceptInvite = (invitationId: string) => {
    acceptInvite(invitationId, {
      onSuccess: () => showToast.success('Joined Trip', 'Invitation accepted.'),
      onError: (err: unknown) =>
        showToast.error('Error', err instanceof Error ? err.message : 'Unable to accept invite.'),
    });
  };

  const handleDeclineInvite = (invitationId: string) => {
    showConfirmDialog({
      title: 'Decline Invitation?',
      message: 'Are you sure you want to decline this trip invitation?',
      confirmLabel: 'Decline',
      destructive: true,
      onConfirm: () => {
        declineInvite(invitationId, {
          onSuccess: () => showToast.info('Declined', 'Invitation declined.'),
        });
      },
    });
  };

  const handleCancelSent = (invitationId: string) => {
    showConfirmDialog({
      title: 'Cancel Invitation?',
      message: 'This will revoke the pending trip invite.',
      confirmLabel: 'Revoke Invite',
      destructive: true,
      onConfirm: () => {
        cancelInvite(invitationId, {
          onSuccess: () => showToast.info('Cancelled', 'Sent invitation revoked.'),
        });
      },
    });
  };

  const handleApproveJoin = (req: JoinRequestItem) => {
    const tripId = typeof req.tripId === 'string' ? req.tripId : req.tripId?._id || '';
    approveJoin({ tripId, requestId: req._id });
  };

  const handleRejectJoin = (req: JoinRequestItem) => {
    const tripId = typeof req.tripId === 'string' ? req.tripId : req.tripId?._id || '';
    showConfirmDialog({
      title: 'Reject Join Request?',
      message: 'Are you sure you want to decline this join request?',
      confirmLabel: 'Reject',
      destructive: true,
      onConfirm: () => {
        rejectJoin({ tripId, requestId: req._id });
      },
    });
  };

  const isLoading =
    (activeTab === 'incoming' && incomingLoading && incoming.length === 0) ||
    (activeTab === 'join_requests' && joinLoading && joinRequests.length === 0) ||
    (activeTab === 'sent' && sentLoading && sent.length === 0);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
              Invites & Join Requests
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Manage incoming trip invitations, pending sent invites, and join requests.
            </Typography>
          </div>
        </div>
      </div>

      <SegmentedTabs<RequestTab>
        tabs={[
          { key: 'incoming', label: `Invites (${incoming.length})` },
          { key: 'join_requests', label: `Join Requests (${joinRequests.length})` },
          { key: 'sent', label: `Sent (${sent.length})` },
        ]}
        activeKey={activeTab}
        onChange={setActiveTab}
      />

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton height={110} />
          <Skeleton height={110} />
        </div>
      ) : activeTab === 'incoming' ? (
        incoming.length === 0 ? (
          <Card variant="outlined" padding="lg">
            <EmptyState
              icon="mail"
              title="No Pending Invitations"
              description="Trip invitations sent to your account will appear here."
            />
          </Card>
        ) : (
          <div className="space-y-3">
            {incoming.map((inv) => {
              const inviter = inv.fromUser?.displayName || inv.fromName || 'Trip Organizer';
              const tripName = inv.tripTitle || inv.tripId?.title || 'Untitled Trip';
              return (
                <Card key={inv._id} variant="outlined" padding="md" className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold"
                        style={{
                          backgroundColor: 'var(--token-semantic-colors-accent-soft)',
                          color: 'var(--token-semantic-colors-accent)',
                        }}
                      >
                        {getInitials(inviter)}
                      </span>
                      <div>
                        <Badge variant="info" size="sm">
                          TRIP INVITE
                        </Badge>
                        <Typography variant="body" weight="bold" color="textPrimary" className="mt-1">
                          {tripName}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          Invited by {inviter}
                        </Typography>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={isDeclining}
                        onClick={() => handleDeclineInvite(inv._id)}
                      >
                        Decline
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        isLoading={isAccepting}
                        onClick={() => handleAcceptInvite(inv._id)}
                      >
                        Accept
                      </Button>
                    </div>
                  </div>
                  {inv.message && (
                    <Typography variant="caption" color="textSecondary">
                      &ldquo;{inv.message}&rdquo;
                    </Typography>
                  )}
                </Card>
              );
            })}
          </div>
        )
      ) : activeTab === 'join_requests' ? (
        joinRequests.length === 0 ? (
          <Card variant="outlined" padding="lg">
            <EmptyState
              icon="users"
              title="No Join Requests"
              description="Pending traveler requests to join your administered trips appear here."
            />
          </Card>
        ) : (
          <div className="space-y-3">
            {joinRequests.map((req) => {
              const requester =
                req.user?.displayName || req.userName || req.fromName || 'Traveler';
              const tripName =
                req.tripTitle ||
                (typeof req.tripId === 'object' ? req.tripId.title : '') ||
                'Trip';
              return (
                <Card key={req._id} variant="outlined" padding="md" className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold"
                        style={{
                          backgroundColor: 'var(--token-semantic-colors-accent-soft)',
                          color: 'var(--token-semantic-colors-accent)',
                        }}
                      >
                        {getInitials(requester)}
                      </span>
                      <div>
                        <Badge variant="success" size="sm">
                          JOIN REQUEST
                        </Badge>
                        <Typography variant="body" weight="bold" color="textPrimary" className="mt-1">
                          {tripName}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          Requested by {requester}
                        </Typography>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="danger"
                        size="sm"
                        isLoading={isRejecting}
                        onClick={() => handleRejectJoin(req)}
                      >
                        Reject
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        isLoading={isApproving}
                        onClick={() => handleApproveJoin(req)}
                      >
                        Approve
                      </Button>
                    </div>
                  </div>
                  {req.message && (
                    <Typography variant="caption" color="textSecondary">
                      &ldquo;{req.message}&rdquo;
                    </Typography>
                  )}
                </Card>
              );
            })}
          </div>
        )
      ) : sent.length === 0 ? (
        <Card variant="outlined" padding="lg">
          <EmptyState
            icon="send"
            title="No Sent Invitations"
            description="Pending invitations you send to friends will appear here."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {sent.map((inv) => {
            const tripName = inv.tripTitle || inv.tripId?.title || 'Trip';
            const recipient = inv.toName || inv.toEmail || 'Pending Guest';
            return (
              <Card key={inv._id} variant="outlined" padding="md">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Typography variant="body" weight="bold" color="textPrimary">
                      {tripName}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Sent to {recipient} · Status: {(inv.status || 'pending').toUpperCase()}
                    </Typography>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={isCancelling}
                    onClick={() => handleCancelSent(inv._id)}
                  >
                    Revoke
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
