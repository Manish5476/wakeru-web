'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDebounce } from '@/hooks/useDebounce';
import {
  useAcceptFriendRequest,
  useBlockFriend,
  useCheckFriendship,
  useDeclineFriendRequest,
  useFriendDetails,
  useFriendSuggestions,
  useFriends,
  useMuteFriend,
  useMyTripInvites,
  usePendingRequests,
  useRemoveFriend,
  useRespondToTripInvite,
  useSearchFriendUsers,
  useSendFriendRequest,
  useSendTripInvite,
} from '@/hooks/useFriends';
import { useMyTrips } from '@/hooks/useTrips';
import { showToast } from '@/stores/toast.store';
import { usePersonProfile } from '@/hooks/usePerson';
import { formatCurrency, getInitials } from '@/lib/formatters';
import { showConfirmDialog } from '@/stores/dialog.store';
import { AppIcon } from '@/design-system/components/AppIcon';
import { Badge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState, Skeleton } from '@/design-system/components/Feedback';
import { GlassCard } from '@/design-system/components/GlassCard';
import { Input } from '@/design-system/components/Input';
import { Modal } from '@/design-system/components/Modal';
import { SegmentedTabs } from '@/design-system/components/SegmentedControl';
import { Typography } from '@/design-system/components/Typography';

type FriendsTab = 'friends' | 'requests' | 'trip_invites' | 'discover';

interface FriendEntry {
  _id?: string;
  userId?: string;
  displayName?: string;
  name?: string;
  email?: string;
  username?: string;
  netBalance?: number;
}

interface SearchUserEntry {
  _id?: string;
  userId?: string;
  displayName?: string;
  name?: string;
  email?: string;
  username?: string;
}

export function FriendsClient() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<FriendsTab>('friends');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [requestTarget, setRequestTarget] = useState<{ userId: string; name: string } | null>(
    null,
  );
  const [requestMessage, setRequestMessage] = useState<string>('');
  const [mutedIds, setMutedIds] = useState<Record<string, boolean>>({});
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteTripId, setInviteTripId] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');

  const debouncedSearch = useDebounce(searchQuery, 350);

  const { data: friendsRaw, isLoading: friendsLoading } = useFriends(
    activeTab === 'friends' && debouncedSearch ? debouncedSearch : undefined,
  );
  const { data: requestsRaw, isLoading: requestsLoading } = usePendingRequests();
  const { data: tripInvites = [], isLoading: tripInvitesLoading } = useMyTripInvites();
  const { data: tripsPages } = useMyTrips();
  const myTrips = useMemo(
    () => tripsPages?.pages.flatMap((p) => p?.trips ?? []) ?? [],
    [tripsPages],
  );
  const { data: suggestionsRaw } = useFriendSuggestions({
    enabled: activeTab === 'discover',
  });
  const { data: searchResultsRaw, isLoading: searchLoading } = useSearchFriendUsers(
    activeTab === 'discover' ? debouncedSearch : '',
  );

  const sendRequest = useSendFriendRequest();
  const acceptRequest = useAcceptFriendRequest();
  const declineRequest = useDeclineFriendRequest();
  const removeFriend = useRemoveFriend();
  const blockFriend = useBlockFriend();
  const muteFriend = useMuteFriend();
  const sendTripInvite = useSendTripInvite();
  const respondToTripInvite = useRespondToTripInvite();

  const friends = useMemo<FriendEntry[]>(
    () => (Array.isArray(friendsRaw) ? (friendsRaw as FriendEntry[]) : []),
    [friendsRaw],
  );
  const requests = requestsRaw || [];
  const suggestions = useMemo<SearchUserEntry[]>(
    () => (Array.isArray(suggestionsRaw) ? (suggestionsRaw as SearchUserEntry[]) : []),
    [suggestionsRaw],
  );
  const searchResults = useMemo<SearchUserEntry[]>(
    () => (Array.isArray(searchResultsRaw) ? (searchResultsRaw as SearchUserEntry[]) : []),
    [searchResultsRaw],
  );

  const effectiveSelectedId =
    selectedUserId || friends[0]?.userId || friends[0]?._id || '';

  const { data: selectedPersonRaw } = usePersonProfile(effectiveSelectedId);
  const { data: friendshipCheck } = useCheckFriendship(effectiveSelectedId);
  const { data: friendDetailsRaw } = useFriendDetails(effectiveSelectedId);
  const friendDetails = friendDetailsRaw as
    | { recentSharedTrips?: Array<{ _id?: string; title?: string }>; isMuted?: boolean }
    | null
    | undefined;
  const isMuted = mutedIds[effectiveSelectedId] ?? Boolean(friendDetails?.isMuted);
  const selectedPerson = selectedPersonRaw as
    | {
        user?: { displayName?: string; email?: string; bio?: string };
        stats?: { netBalance?: number; sharedTripsCount?: number; sharedExpensesCount?: number };
      }
    | undefined;

  const handleSendRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTarget) return;
    sendRequest.mutate(
      { toUserId: requestTarget.userId, message: requestMessage.trim() || undefined },
      {
        onSuccess: () => {
          setRequestTarget(null);
          setRequestMessage('');
        },
      },
    );
  };

  const handleRemoveFriend = (friendId: string, name: string) => {
    showConfirmDialog({
      title: 'Remove Friend?',
      message: `Remove ${name} from your companion network?`,
      confirmLabel: 'Remove',
      destructive: true,
      onConfirm: () => {
        removeFriend.mutate(friendId, {
          onSuccess: () => {
            if (selectedUserId === friendId) setSelectedUserId('');
          },
        });
      },
    });
  };

  const handleBlockFriend = (friendId: string, name: string) => {
    showConfirmDialog({
      title: `Block ${name}?`,
      message: `Block ${name} from sending requests or invitations to you?`,
      confirmLabel: 'Block User',
      destructive: true,
      onConfirm: () => {
        blockFriend.mutate(friendId, {
          onSuccess: () => {
            if (selectedUserId === friendId) setSelectedUserId('');
          },
        });
      },
    });
  };

  const handleToggleMute = (friendId: string) => {
    const nextMute = !isMuted;
    muteFriend.mutate(
      { friendUserId: friendId, mute: nextMute },
      {
        onSuccess: () => {
          setMutedIds((prev) => ({ ...prev, [friendId]: nextMute }));
        },
      },
    );
  };

  const handleSendTripInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveSelectedId || !inviteTripId) {
      showToast.warning('Select Trip', 'Choose a trip to invite your friend into.');
      return;
    }
    sendTripInvite.mutate(
      {
        tripId: inviteTripId,
        friendUids: [effectiveSelectedId],
        message: inviteMessage.trim() || undefined,
      },
      {
        onSuccess: () => {
          setInviteModalOpen(false);
          setInviteTripId('');
          setInviteMessage('');
        },
      },
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography variant="h1" weight="bold" color="textPrimary">
            Travel Companions & Friends
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Connect with co-travelers, view shared ledgers, and manage requests.
          </Typography>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push('/requests')}
          leftIcon={<AppIcon name="mail" size={16} />}
        >
          Trip Invites
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Rail */}
        <div className="space-y-4 lg:col-span-5">
          <SegmentedTabs<FriendsTab>
            tabs={[
              { key: 'friends', label: `Friends (${friends.length})` },
              { key: 'requests', label: `Requests (${requests.length})` },
              { key: 'trip_invites', label: `Trip Invites (${tripInvites.length})` },
              { key: 'discover', label: 'Find People' },
            ]}
            activeKey={activeTab}
            onChange={setActiveTab}
          />

          <Input
            placeholder={
              activeTab === 'discover'
                ? 'Search users by name, username, or email...'
                : 'Filter friends...'
            }
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          {activeTab === 'friends' && (
            friendsLoading && friends.length === 0 ? (
              <div className="space-y-2">
                <Skeleton height={76} />
                <Skeleton height={76} />
              </div>
            ) : friends.length === 0 ? (
              <Card variant="outlined" padding="lg">
                <EmptyState
                  icon="users"
                  title="No Friends Added"
                  description="Find companions you travel with to track shared expenses effortlessly."
                  actionLabel="Find People"
                  onAction={() => setActiveTab('discover')}
                />
              </Card>
            ) : (
              <div className="space-y-2.5">
                {friends.map((friend) => {
                  const id = friend.userId || friend._id || '';
                  const name = friend.displayName || friend.name || 'Traveler';
                  const active = id === effectiveSelectedId;
                  return (
                    <Card key={id} variant="outlined" padding="sm">
                      <button
                        type="button"
                        onClick={() => setSelectedUserId(id)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl p-2 text-left"
                        style={{
                          backgroundColor: active
                            ? 'var(--token-semantic-colors-accent-soft)'
                            : 'transparent',
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold"
                            style={{
                              backgroundColor: 'var(--token-semantic-colors-surface-muted)',
                              color: 'var(--token-semantic-colors-text-primary)',
                            }}
                          >
                            {getInitials(name)}
                          </span>
                          <div>
                            <Typography variant="body" weight="semibold" color="textPrimary">
                              {name}
                            </Typography>
                            {friend.email && (
                              <Typography variant="caption" color="textSecondary">
                                {friend.email}
                              </Typography>
                            )}
                          </div>
                        </div>

                        <AppIcon
                          name="chevron-right"
                          size={16}
                          color="var(--token-semantic-colors-text-tertiary)"
                        />
                      </button>
                    </Card>
                  );
                })}
              </div>
            )
          )}

          {activeTab === 'requests' && (
            requestsLoading && requests.length === 0 ? (
              <Skeleton height={120} />
            ) : requests.length === 0 ? (
              <Card variant="outlined" padding="lg">
                <EmptyState
                  icon="user-plus"
                  title="No Pending Requests"
                  description="Incoming companion requests will appear here."
                />
              </Card>
            ) : (
              <div className="space-y-2.5">
                {requests.map((req) => (
                  <Card key={req._id} variant="outlined" padding="md" className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <Typography variant="body" weight="bold" color="textPrimary">
                          {req.fromName || 'Traveler'}
                        </Typography>
                        {req.message && (
                          <Typography variant="caption" color="textSecondary">
                            &ldquo;{req.message}&rdquo;
                          </Typography>
                        )}
                      </div>
                      <Badge variant="info" size="sm">
                        Pending
                      </Badge>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => declineRequest.mutate(req._id)}
                      >
                        Decline
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => acceptRequest.mutate(req._id)}
                      >
                        Accept
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )
          )}

          {activeTab === 'trip_invites' && (
            tripInvitesLoading && tripInvites.length === 0 ? (
              <Skeleton height={120} />
            ) : tripInvites.length === 0 ? (
              <Card variant="outlined" padding="lg">
                <EmptyState
                  icon="mail"
                  title="No Trip Invites"
                  description="Direct trip invitations from your friends will appear here."
                />
              </Card>
            ) : (
              <div className="space-y-2.5">
                {tripInvites.map((inv, idx) => {
                  const invTripId = String(inv.tripId || '');
                  const inviterUid = String(inv.inviterUid || inv.fromUserId || '');
                  const tripTitle = String(inv.tripTitle || inv.title || 'Trip Invitation');
                  const inviterName = String(inv.inviterName || inv.fromName || 'Friend');
                  return (
                    <Card
                      key={`${invTripId}-${inviterUid}-${idx}`}
                      variant="outlined"
                      padding="md"
                      className="space-y-2.5"
                    >
                      <div>
                        <Typography variant="body" weight="bold" color="textPrimary">
                          {tripTitle}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          Invited by {inviterName}
                        </Typography>
                        {typeof inv.message === 'string' && inv.message ? (
                          <Typography variant="caption" color="textSecondary">
                            &ldquo;{inv.message}&rdquo;
                          </Typography>
                        ) : null}
                      </div>
                      {invTripId && inviterUid ? (
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              respondToTripInvite.mutate({
                                tripId: invTripId,
                                inviterUid,
                                response: 'declined',
                              })
                            }
                          >
                            Decline
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              respondToTripInvite.mutate({
                                tripId: invTripId,
                                inviterUid,
                                response: 'maybe',
                              })
                            }
                          >
                            Maybe
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() =>
                              respondToTripInvite.mutate({
                                tripId: invTripId,
                                inviterUid,
                                response: 'going',
                              })
                            }
                          >
                            Going
                          </Button>
                        </div>
                      ) : null}
                    </Card>
                  );
                })}
              </div>
            )
          )}

          {activeTab === 'discover' && (
            <div className="space-y-3">
              {searchLoading && debouncedSearch.length >= 2 && <Skeleton height={88} />}

              {(debouncedSearch.length >= 2 ? searchResults : suggestions).map((candidate, idx) => {
                const cid = candidate.userId || candidate._id || String(idx);
                const cname = candidate.displayName || candidate.name || 'Traveler';
                return (
                  <Card key={cid} variant="outlined" padding="md">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <Typography variant="body" weight="semibold" color="textPrimary">
                          {cname}
                        </Typography>
                        {candidate.email && (
                          <Typography variant="caption" color="textSecondary">
                            {candidate.email}
                          </Typography>
                        )}
                      </div>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setRequestTarget({ userId: cid, name: cname })}
                      >
                        Add Friend
                      </Button>
                    </div>
                  </Card>
                );
              })}

              {!searchLoading &&
                (debouncedSearch.length >= 2 ? searchResults : suggestions).length === 0 && (
                  <Card variant="outlined" padding="lg">
                    <EmptyState
                      icon="search"
                      title="Search Travelers"
                      description="Type at least 2 characters to search users, or explore suggested companions."
                    />
                  </Card>
                )}
            </div>
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-7">
          {!effectiveSelectedId ? (
            <Card variant="outlined" padding="lg">
              <EmptyState
                icon="users"
                title="Select a Companion"
                description="Choose any friend from the list to inspect shared expenses, trips, and settlement options."
              />
            </Card>
          ) : (
            <GlassCard variant="prominent" padding="lg">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold"
                      style={{
                        backgroundColor: 'var(--token-semantic-colors-accent-soft)',
                        color: 'var(--token-semantic-colors-accent)',
                      }}
                    >
                      {getInitials(selectedPerson?.user?.displayName || 'Companion')}
                    </span>
                    <div>
                      <Typography variant="h2" weight="bold" color="textPrimary">
                        {selectedPerson?.user?.displayName || 'Loading companion...'}
                      </Typography>
                      {selectedPerson?.user?.email && (
                        <Typography variant="caption" color="textSecondary">
                          {selectedPerson.user.email}
                        </Typography>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => router.push(`/person/${effectiveSelectedId}`)}
                    >
                      Open Full Ledger
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setInviteModalOpen(true)}
                    >
                      Invite to Trip
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={muteFriend.isPending}
                      onClick={() => handleToggleMute(effectiveSelectedId)}
                    >
                      {isMuted ? 'Unmute' : 'Mute'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={blockFriend.isPending}
                      onClick={() =>
                        handleBlockFriend(
                          effectiveSelectedId,
                          selectedPerson?.user?.displayName || 'Companion',
                        )
                      }
                    >
                      Block
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() =>
                        handleRemoveFriend(
                          effectiveSelectedId,
                          selectedPerson?.user?.displayName || 'Companion',
                        )
                      }
                    >
                      Remove
                    </Button>
                  </div>
                </div>

                {(friendshipCheck?.areFriends || friendshipCheck?.isFriend) && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="success" size="sm">
                      Verified Friend
                    </Badge>
                    {isMuted && (
                      <Badge variant="warning" size="sm">
                        Muted
                      </Badge>
                    )}
                    {Array.isArray(friendDetails?.recentSharedTrips) &&
                      friendDetails.recentSharedTrips.length > 0 && (
                        <Badge variant="neutral" size="sm">
                          {friendDetails.recentSharedTrips.length} recent trip(s)
                        </Badge>
                      )}
                  </div>
                )}

                {selectedPerson?.stats && (
                  <div className="grid grid-cols-3 gap-3 tabular-nums">
                    <Card variant="outlined" padding="sm">
                      <Typography variant="caption" color="textSecondary">
                        NET BALANCE
                      </Typography>
                      <p
                        className="mt-1 text-lg font-bold"
                        style={{
                          color:
                            (selectedPerson.stats.netBalance ?? 0) >= 0
                              ? 'var(--token-semantic-colors-positive)'
                              : 'var(--token-semantic-colors-negative)',
                        }}
                      >
                        {formatCurrency(selectedPerson.stats.netBalance ?? 0, 'INR')}
                      </p>
                    </Card>
                    <Card variant="outlined" padding="sm">
                      <Typography variant="caption" color="textSecondary">
                        SHARED TRIPS
                      </Typography>
                      <Typography variant="h3" weight="bold" color="textPrimary" className="mt-1">
                        {selectedPerson.stats.sharedTripsCount ?? 0}
                      </Typography>
                    </Card>
                    <Card variant="outlined" padding="sm">
                      <Typography variant="caption" color="textSecondary">
                        SHARED EXPENSES
                      </Typography>
                      <Typography variant="h3" weight="bold" color="textPrimary" className="mt-1">
                        {selectedPerson.stats.sharedExpensesCount ?? 0}
                      </Typography>
                    </Card>
                  </div>
                )}
              </div>
            </GlassCard>
          )}
        </div>
      </div>

      {/* Send Request Modal */}
      <Modal
        isOpen={Boolean(requestTarget)}
        onClose={() => setRequestTarget(null)}
        title={`Add ${requestTarget?.name || 'Companion'}`}
        description="Optionally include a short note with your friend request."
      >
        <form onSubmit={handleSendRequest} className="space-y-4">
          <Input
            label="Note (Optional)"
            placeholder="Hey! Adding you from our Goa trip."
            value={requestMessage}
            onChangeText={setRequestMessage}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRequestTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={sendRequest.isPending}>
              Send Request
            </Button>
          </div>
        </form>
      </Modal>
      {/* Send Trip Invite Modal */}
      <Modal
        isOpen={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        title={`Invite ${selectedPerson?.user?.displayName || 'Friend'} to Trip`}
        description="Send an instant trip RSVP invite to your friend."
      >
        <form onSubmit={handleSendTripInvite} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-text-secondary">
              Select Trip *
            </label>
            <select
              value={inviteTripId}
              onChange={(e) => setInviteTripId(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
              style={{
                borderColor: 'var(--token-semantic-colors-border-default)',
                backgroundColor: 'var(--token-semantic-colors-surface-base)',
                color: 'var(--token-semantic-colors-text-primary)',
              }}
            >
              <option value="">Choose a trip...</option>
              {myTrips.map((tr) => (
                <option key={tr._id || tr.id} value={tr._id || tr.id}>
                  {tr.title}
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Message (Optional)"
            placeholder="Join us for this weekend getaway!"
            value={inviteMessage}
            onChangeText={setInviteMessage}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setInviteModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={sendTripInvite.isPending}>
              Send Trip Invite
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
