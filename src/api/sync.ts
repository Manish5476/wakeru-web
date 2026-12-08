import apiClient, { type ApiResponse } from './client';

export interface SyncPushOperation {
  clientOperationId: string;
  entityType: 'trip' | 'expense' | 'settlement';
  entityId: string;
  operationType: 'CREATE' | 'UPDATE' | 'DELETE';
  payload?: Record<string, unknown>;
  clientTimestamp?: string;
}

export interface SyncPushResultItem {
  clientOperationId: string;
  status: string;
  serverId?: string;
  serverRecord?: unknown;
  error?: string;
}

export interface SyncStatusResponse {
  status: 'online' | string;
  serverTime: string;
  userId: string;
}

export interface SyncPullResponse {
  trips?: unknown[];
  expenses?: unknown[];
  settlements?: unknown[];
  serverTimestamp?: string;
}

export const syncApi = {
  getStatus: async (): Promise<ApiResponse<SyncStatusResponse>> => {
    return apiClient.get('/sync/status');
  },

  pull: async (payload?: {
    sinceTimestamp?: string;
    tripId?: string;
  }): Promise<ApiResponse<SyncPullResponse>> => {
    return apiClient.post('/sync/pull', payload ?? {});
  },

  push: async (
    operations: SyncPushOperation[],
  ): Promise<
    ApiResponse<{ results: SyncPushResultItem[]; processedAt: string }>
  > => {
    return apiClient.post('/sync/push', { operations });
  },
};
