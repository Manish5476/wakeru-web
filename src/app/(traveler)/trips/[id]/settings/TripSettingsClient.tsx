'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { usePublishTripBlueprint } from '@/hooks/useCommunity';
import {
  useArchiveTrip,
  useDeleteTripPermanent,
  useGenerateInvite,
  useRemoveMember,
  useRevokeInvite,
  useTrip,
  useTripMembers,
  useUnarchiveTrip,
  useUpdateMemberRole,
  useUpdateTrip,
} from '@/hooks/useTrips';
import { isUserTripAdmin } from '@/lib/tripPermissions';
import { showConfirmDialog } from '@/stores/dialog.store';
import { showToast } from '@/stores/toast.store';
import type { ITrip, SplitMethod } from '@/types/trip.types';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { Avatar, Switch } from '@/design-system/components/Primitives';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

export function TripSettingsClient({ tripId }: { tripId: string }) {
  const { data: trip, isLoading } = useTrip(tripId);

  if (isLoading && !trip) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Skeleton height={48} />
        <Skeleton height={340} />
      </div>
    );
  }

  if (!trip) {
    return (
      <Card variant="outlined" padding="lg">
        <Typography variant="bodySm" color="textSecondary">
          Trip not found.
        </Typography>
      </Card>
    );
  }

  return (
    <TripSettingsInner
      key={`${trip._id}-${trip.updatedAt || trip.title}`}
      tripId={tripId}
      trip={trip}
    />
  );
}

function TripSettingsInner({
  tripId,
  trip,
}: {
  tripId: string;
  trip: ITrip;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = useMemo(() => isUserTripAdmin(trip, user), [trip, user]);

  const [title, setTitle] = useState(trip.title || '');
  const [description, setDescription] = useState(trip.description || '');
  const [startDate, setStartDate] = useState(
    trip.startDate ? trip.startDate.split('T')[0] : '',
  );
  const [endDate, setEndDate] = useState(
    trip.endDate ? trip.endDate.split('T')[0] : '',
  );
  const [totalBudget, setTotalBudget] = useState(
    trip.totalBudget ? String(trip.totalBudget) : '',
  );
  const [defaultSplitMethod, setDefaultSplitMethod] = useState<SplitMethod>(
    trip.defaultSplitMethod || 'equal',
  );
  const [allowAnyPayer, setAllowAnyPayer] = useState<boolean>(
    trip.allowAnyPayer ?? true,
  );

  const { data: membersPayload } = useTripMembers(tripId);
  const membersList = useMemo(
    () => (membersPayload?.members?.length ? membersPayload.members : (trip.members ?? [])),
    [membersPayload, trip],
  );
  const inviteCodeStr =
    typeof trip.inviteCode === 'string'
      ? trip.inviteCode
      : trip.inviteCode?.code || '';

  const updateTripMutation = useUpdateTrip();
  const generateInviteMutation = useGenerateInvite();
  const revokeInviteMutation = useRevokeInvite();
  const archiveMutation = useArchiveTrip();
  const unarchiveMutation = useUnarchiveTrip();
  const deleteMutation = useDeleteTripPermanent();
  const updateRoleMutation = useUpdateMemberRole();
  const removeMemberMutation = useRemoveMember();
  const publishBlueprintMutation = usePublishTripBlueprint(tripId);

  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [bpTitle, setBpTitle] = useState(trip.title || '');
  const [bpSummary, setBpSummary] = useState(trip.description || '');
  const [bpVisibility, setBpVisibility] = useState<'PUBLIC_COMMUNITY' | 'PRIVATE_LINK'>(
    'PUBLIC_COMMUNITY',
  );
  const [bpTagsRaw, setBpTagsRaw] = useState('');

  const handlePublishBlueprint = async (e: React.FormEvent) => {
    e.preventDefault();
    const tags = bpTagsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
    try {
      const bp = await publishBlueprintMutation.mutateAsync({
        title: bpTitle.trim() || undefined,
        summary: bpSummary.trim() || undefined,
        visibility: bpVisibility,
        tags: tags.length > 0 ? tags : undefined,
      });
      setPublishModalOpen(false);
      showToast.success('Blueprint Published', 'Your trip itinerary is live in Community Blueprints.');
      if (bp?.slug) {
        router.push(`/community/${bp.slug}`);
      } else {
        router.push('/community');
      }
    } catch (err) {
      showToast.fromError(err, 'Publish Failed');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast.warning('Required', 'Trip title cannot be empty.');
      return;
    }
    const numericBudget = totalBudget.trim() ? Number(totalBudget) : undefined;
    try {
      await updateTripMutation.mutateAsync({
        tripId,
        data: {
          title: title.trim(),
          description: description.trim() || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          totalBudget:
            numericBudget && Number.isFinite(numericBudget) && numericBudget > 0
              ? numericBudget
              : undefined,
          defaultSplitMethod,
          allowAnyPayer,
        },
      });
      router.push(`/trips/${tripId}`);
    } catch (err) {
      showToast.fromError(err, 'Failed to Save Trip Settings');
    }
  };

  const handlePermanentDelete = () => {
    showConfirmDialog({
      title: 'Delete Trip Permanently',
      message:
        'This action cannot be undone. All stops, expenses, and settlements in this trip will be erased.',
      confirmLabel: 'Delete Permanently',
      destructive: true,
      onConfirm: () => {
        void deleteMutation
          .mutateAsync(tripId)
          .then(() => router.replace('/trips'));
      },
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(`/trips/${tripId}`)}
          leftIcon={<AppIcon name="arrow-left" size={18} />}
        >
          Back to Trip
        </Button>
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Trip Settings
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Configure group preferences, crew permissions, and archive controls.
          </Typography>
        </div>
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="space-y-5">
        <GlassCard padding="lg" className="space-y-4">
          <Input
            label="Trip Title"
            value={title}
            onChangeText={setTitle}
            required
          />
          <Input
            label="Description"
            value={description}
            onChangeText={setDescription}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Start Date"
              type="date"
              value={startDate}
              onChangeText={setStartDate}
            />
            <Input
              label="End Date"
              type="date"
              value={endDate}
              onChangeText={setEndDate}
            />
          </div>
          <Input
            label={`Group Budget (${trip.baseCurrency || 'INR'})`}
            type="number"
            min="0"
            value={totalBudget}
            onChangeText={setTotalBudget}
          />
          <div className="space-y-2">
            <Typography variant="caption" weight="semibold" color="textSecondary">
              Default Split Method
            </Typography>
            <SegmentedTabs<SplitMethod>
              tabs={[
                { key: 'equal', label: 'Equal' },
                { key: 'percentage', label: 'Percent' },
                { key: 'shares', label: 'Shares' },
                { key: 'exact', label: 'Exact' },
              ]}
              activeKey={defaultSplitMethod}
              onChange={setDefaultSplitMethod}
              size="sm"
            />
          </div>
          <div className="flex items-center justify-between gap-4 pt-2">
            <div>
              <Typography variant="bodySm" weight="semibold" color="textPrimary">
                Allow any member to log payments
              </Typography>
              <Typography variant="caption" color="textSecondary">
                All members can add bills they paid upfront.
              </Typography>
            </div>
            <Switch
              checked={allowAnyPayer}
              onChange={setAllowAnyPayer}
              label="Allow any payer"
            />
          </div>
          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              loading={updateTripMutation.isPending}
            >
              Save Changes
            </Button>
          </div>
        </GlassCard>
      </form>

      <GlassCard padding="lg" className="space-y-4">
        <Typography variant="subtitle" weight="bold" color="textPrimary">
          Member Permissions ({membersList.length})
        </Typography>
        <div className="space-y-2.5">
          {membersList.map((member) => {
            const name = member.displayName || member.name || 'Member';
            const isCreator = member.role === 'owner' || member.role === 'organizer';
            return (
              <Card
                key={member.userId || member.id}
                variant="outlined"
                padding="sm"
                className="flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    url={member.photoURL || member.avatar}
                    fallback={name.charAt(0)}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <Typography variant="bodySm" weight="semibold" color="textPrimary" truncate>
                      {name}
                    </Typography>
                    <Badge variant="neutral" label={member.role} />
                  </div>
                </div>

                {isAdmin && !isCreator ? (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void updateRoleMutation.mutateAsync({
                          tripId,
                          userId: member.userId,
                          role: member.role === 'admin' ? 'member' : 'admin',
                        })
                      }
                    >
                      {member.role === 'admin' ? 'Make Member' : 'Make Admin'}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() =>
                        showConfirmDialog({
                          title: 'Remove Member',
                          message: `Remove ${name} from this trip?`,
                          confirmLabel: 'Remove',
                          destructive: true,
                          onConfirm: () => {
                            void removeMemberMutation.mutateAsync({
                              tripId,
                              userId: member.userId,
                            });
                          },
                        })
                      }
                    >
                      Remove
                    </Button>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      </GlassCard>

      {isAdmin ? (
        <GlassCard padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Invite Link &amp; Code
              </Typography>
              <Typography variant="caption" color="textSecondary">
                {inviteCodeStr
                  ? `Active code: ${inviteCodeStr}`
                  : 'No active invite code. Generate one to allow travelers to request access.'}
              </Typography>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                loading={generateInviteMutation.isPending}
                onClick={() => void generateInviteMutation.mutateAsync({ tripId })}
              >
                {inviteCodeStr ? 'Regenerate' : 'Generate Code'}
              </Button>
              {inviteCodeStr ? (
                <Button
                  variant="danger"
                  size="sm"
                  loading={revokeInviteMutation.isPending}
                  onClick={() =>
                    showConfirmDialog({
                      title: 'Revoke Invite Code?',
                      message: 'New travelers will no longer be able to join using this code.',
                      confirmLabel: 'Revoke',
                      destructive: true,
                      onConfirm: () => {
                        void revokeInviteMutation.mutateAsync(tripId);
                      },
                    })
                  }
                >
                  Revoke Invite
                </Button>
              ) : null}
            </div>
          </div>
        </GlassCard>
      ) : null}

      {isAdmin ? (
        <GlassCard padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Typography variant="subtitle" weight="bold" color="textPrimary">
                Share as Community Blueprint
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Turn this trip into a sanitized, cloneable itinerary template for friends or the community.
              </Typography>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setBpTitle(trip.title || '');
                setBpSummary(trip.description || '');
                setPublishModalOpen(true);
              }}
              leftIcon={<AppIcon name="share-2" size={15} />}
            >
              Publish Blueprint
            </Button>
          </div>
        </GlassCard>
      ) : null}

      <GlassCard padding="lg" className="space-y-4">
        <Typography variant="subtitle" weight="bold" color="danger">
          Danger Zone
        </Typography>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            onClick={() =>
              trip.isArchived
                ? void unarchiveMutation.mutateAsync(tripId)
                : void archiveMutation.mutateAsync(tripId)
            }
          >
            {trip.isArchived ? 'Unarchive Trip' : 'Archive Trip'}
          </Button>
          {isAdmin ? (
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={handlePermanentDelete}
            >
              Delete Permanently
            </Button>
          ) : null}
        </div>
      </GlassCard>

      <Modal
        isOpen={publishModalOpen}
        onClose={() => setPublishModalOpen(false)}
        title="Publish Trip as Blueprint"
        description="Personal receipts and private chats are automatically stripped before sharing."
      >
        <form onSubmit={(e) => void handlePublishBlueprint(e)} className="space-y-4">
          <Input
            label="Blueprint Title"
            value={bpTitle}
            onChangeText={setBpTitle}
            placeholder="e.g. 4-Day Meghalaya Waterfall Loop"
          />
          <Input
            label="Summary"
            value={bpSummary}
            onChangeText={setBpSummary}
            placeholder="Highlights, pace, and best season"
          />
          <div className="space-y-1.5">
            <Typography variant="caption" weight="semibold" color="textSecondary">
              Visibility
            </Typography>
            <SegmentedTabs<'PUBLIC_COMMUNITY' | 'PRIVATE_LINK'>
              tabs={[
                { key: 'PUBLIC_COMMUNITY', label: 'Public Community' },
                { key: 'PRIVATE_LINK', label: 'Private Link' },
              ]}
              activeKey={bpVisibility}
              onChange={setBpVisibility}
              size="sm"
            />
          </div>
          <Input
            label="Tags (Comma-separated)"
            value={bpTagsRaw}
            onChangeText={setBpTagsRaw}
            placeholder="weekend, hills, budget"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPublishModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={publishBlueprintMutation.isPending}
            >
              Publish Blueprint
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
