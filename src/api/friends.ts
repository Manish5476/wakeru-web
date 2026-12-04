import apiClient, { ApiResponse } from './client';
import { IUser } from '@/types/user.types';

export interface FriendItem {
  _id: string;
  user?: IUser;
  friend?: IUser;
  displayName?: string;
  name?: string;
  email?: string;
  photoURL?: string;
  avatar?: string;
  netBalance?: number;
  createdAt?: string;
}

export interface FriendRequestItem {
  _id: string;
  id?: string;
  fromUser?: IUser;
  toUser?: IUser;
  fromUserId?: string;
  toUserId?: string;
  message?: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export const friendsApi = {
  sendRequest: (
    toUserId: string,
    message?: string,
  ): Promise<ApiResponse<{ request: FriendRequestItem }>> => {
    if (!toUserId || toUserId === 'undefined') {
      throw new Error('toUserId is required');
    }
    return apiClient.post('/friends/request', { toUserId, message });
  },

  acceptRequest: (requestId: string): Promise<ApiResponse<Record<string, unknown>>> => {
    if (!requestId || requestId === 'undefined') {
      throw new Error('requestId is required');
    }
    return apiClient.post(`/friends/request/${requestId}/accept`);
  },

  declineRequest: (requestId: string): Promise<ApiResponse<Record<string, unknown>>> => {
    if (!requestId || requestId === 'undefined') {
      throw new Error('requestId is required');
    }
    return apiClient.post(`/friends/request/${requestId}/decline`);
  },

  removeFriend: (friendUserId: string): Promise<ApiResponse<void>> => {
    if (!friendUserId || friendUserId === 'undefined') {
      throw new Error('friendUserId is required');
    }
    return apiClient.delete(`/friends/${friendUserId}`);
  },

  getFriends: (
    search?: string,
  ): Promise<ApiResponse<{ friends: FriendItem[] }>> =>
    apiClient.get('/friends', { params: { search } }),

  getPendingRequests: (): Promise<
    ApiResponse<{ requests: FriendRequestItem[]; sentRequests?: FriendRequestItem[] }>
  > => apiClient.get('/friends/requests'),

  searchUsers: (
    query: string,
  ): Promise<ApiResponse<{ users: IUser[] }>> =>
    apiClient.get('/friends/search', { params: { query } }),

  getSuggestions: (): Promise<ApiResponse<{ suggestions: IUser[] }>> =>
    apiClient.get('/friends/suggestions'),

  checkFriendship: (
    friendUserId: string,
  ): Promise<ApiResponse<{ isFriend: boolean; status?: string }>> => {
    if (!friendUserId || friendUserId === 'undefined') {
      throw new Error('friendUserId is required');
    }
    return apiClient.get(`/friends/check/${friendUserId}`);
  },

  getFriendDetails: (
    friendUserId: string,
  ): Promise<ApiResponse<Record<string, unknown>>> => {
    if (!friendUserId || friendUserId === 'undefined') {
      throw new Error('friendUserId is required');
    }
    return apiClient.get(`/friends/${friendUserId}/details`);
  },

  blockFriend: (friendUserId: string): Promise<ApiResponse<void>> => {
    if (!friendUserId || friendUserId === 'undefined') {
      throw new Error('friendUserId is required');
    }
    return apiClient.post(`/friends/${friendUserId}/block`);
  },

  muteFriend: (friendUserId: string): Promise<ApiResponse<void>> => {
    if (!friendUserId || friendUserId === 'undefined') {
      throw new Error('friendUserId is required');
    }
    return apiClient.post(`/friends/${friendUserId}/mute`);
  },

  sendTripInvite: (data: {
    friendUserId: string;
    tripId: string;
    message?: string;
  }): Promise<ApiResponse<Record<string, unknown>>> => {
    if (!data?.friendUserId || data.friendUserId === 'undefined') {
      throw new Error('friendUserId is required');
    }
    if (!data?.tripId || data.tripId === 'undefined') {
      throw new Error('tripId is required');
    }
    return apiClient.post('/friends/trip-invite', data);
  },

  respondToTripInvite: (data: {
    inviteId: string;
    status: 'going' | 'interested' | 'maybe' | 'declined';
  }): Promise<ApiResponse<Record<string, unknown>>> => {
    if (!data?.inviteId || data.inviteId === 'undefined') {
      throw new Error('inviteId is required');
    }
    return apiClient.post('/friends/trip-invite/respond', data);
  },

  getMyTripInvites: (): Promise<ApiResponse<Array<Record<string, unknown>>>> =>
    apiClient.get('/friends/trip-invites'),
};
