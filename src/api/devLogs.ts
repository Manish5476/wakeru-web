import apiClient, { ApiResponse } from './client';

export interface BackendDevLogEntry {
  id?: string;
  _id?: string;
  level?: string;
  message?: string;
  method?: string;
  path?: string;
  statusCode?: number;
  durationMs?: number;
  timestamp?: string;
  createdAt?: string;
  meta?: Record<string, unknown>;
}

export const devLogsApi = {
  getLogs: (params?: { level?: string; limit?: number }): Promise<
    ApiResponse<{ logs?: BackendDevLogEntry[]; items?: BackendDevLogEntry[] } | BackendDevLogEntry[]>
  > => apiClient.get('/dev/logs', params ? { params } : undefined),

  clearLogs: (): Promise<ApiResponse<void>> => apiClient.delete('/dev/logs'),
};
