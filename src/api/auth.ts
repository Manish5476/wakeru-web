import apiClient, { ApiResponse } from './client';
import { IUser } from '@/types/user.types';
import {
  AuthResult,
  PasswordUpdateResult,
  Session,
  TwoFactorConfirmResult,
  TwoFactorSetupResult,
  TwoFactorStatusResult,
  UserPreferences,
} from '@/types/auth.types';

export const authApi = {
  register: async (
    idToken: string,
    metadata?: Record<string, unknown>,
  ): Promise<ApiResponse<AuthResult>> => {
    return apiClient.post('/auth/register', { idToken, metadata });
  },

  login: async (idToken: string): Promise<ApiResponse<AuthResult>> => {
    return apiClient.post('/auth/login', { idToken });
  },

  forgotPassword: async (email: string): Promise<ApiResponse<void>> => {
    return apiClient.post(
      '/auth/send-password-reset',
      { email },
      { signal: AbortSignal.timeout(26_000) },
    );
  },

  sendVerificationEmail: async (email: string): Promise<ApiResponse<void>> => {
    return apiClient.post(
      '/auth/send-verification-email',
      { email },
      { signal: AbortSignal.timeout(26_000) },
    );
  },

  refreshToken: async (
    refreshToken?: string,
  ): Promise<ApiResponse<{ refreshed?: boolean }>> => {
    return apiClient.post('/auth/refresh-token', refreshToken ? { refreshToken } : {});
  },

  logout: async (refreshToken?: string): Promise<ApiResponse<void>> => {
    return apiClient.post('/auth/logout', refreshToken ? { refreshToken } : {});
  },

  logoutAll: async (): Promise<ApiResponse<void>> => {
    return apiClient.post('/auth/logout-all');
  },

  getSessions: async (): Promise<ApiResponse<{ sessions: Session[] }>> => {
    return apiClient.get('/auth/sessions');
  },

  getProfile: async (): Promise<ApiResponse<{ user: IUser; vendor?: Record<string, unknown> | null; hasVendorAccount?: boolean; regionCode?: string }>> => {
    return apiClient.get('/auth/me', {
      signal: AbortSignal.timeout(24_000),
      skipRetry: true,
    });
  },

  updateProfile: async (
    data: Partial<IUser>,
  ): Promise<ApiResponse<{ user: IUser }>> => {
    return apiClient.patch('/auth/me', data);
  },

  switchActiveMode: async (
    activeMode: 'customer' | 'vendor',
  ): Promise<
    ApiResponse<{
      user: IUser;
      activeMode: 'customer' | 'vendor';
      roles: ('customer' | 'vendor' | 'admin')[];
    }>
  > => {
    return apiClient.put('/auth/me/active-mode', { activeMode });
  },

  setPassword: async (payload: {
    idToken: string;
    newPassword: string;
    signOutOtherDevices?: boolean;
  }): Promise<ApiResponse<PasswordUpdateResult>> => {
    return apiClient.post('/auth/me/password/set', payload);
  },

  changePassword: async (payload: {
    idToken: string;
    newPassword: string;
    signOutOtherDevices?: boolean;
  }): Promise<ApiResponse<PasswordUpdateResult>> => {
    return apiClient.post('/auth/me/password/change', payload);
  },

  verify2FALogin: async (payload: {
    pending2faToken: string;
    code: string;
    isBackupCode?: boolean;
  }): Promise<ApiResponse<AuthResult>> => {
    return apiClient.post('/auth/2fa/verify-login', payload);
  },

  get2FAStatus: async (): Promise<ApiResponse<TwoFactorStatusResult>> => {
    return apiClient.get('/auth/me/2fa/status');
  },

  setup2FA: async (): Promise<ApiResponse<TwoFactorSetupResult>> => {
    return apiClient.post('/auth/me/2fa/setup');
  },

  confirm2FA: async (payload: {
    code: string;
  }): Promise<ApiResponse<TwoFactorConfirmResult>> => {
    return apiClient.post('/auth/me/2fa/confirm', payload);
  },

  disable2FA: async (payload: {
    idToken: string;
    code: string;
    isBackupCode?: boolean;
  }): Promise<ApiResponse<{ user: IUser }>> => {
    return apiClient.post('/auth/me/2fa/disable', payload);
  },

  regenerate2FABackupCodes: async (payload: {
    idToken: string;
    code: string;
  }): Promise<ApiResponse<TwoFactorConfirmResult>> => {
    return apiClient.post('/auth/me/2fa/backup-codes/regenerate', payload);
  },

  getPreferences: async (): Promise<
    ApiResponse<{ preferences: UserPreferences }>
  > => {
    return apiClient.get('/users/preferences');
  },

  updatePreferences: async (
    preferences: Record<string, unknown>,
  ): Promise<ApiResponse<{ user: IUser }>> => {
    return apiClient.put('/users/preferences', preferences);
  },

  setUpiId: async (upiId: string): Promise<ApiResponse<{ user: IUser }>> => {
    return apiClient.put('/auth/me/upi', { upiId });
  },

  verifyUpi: async (): Promise<ApiResponse<{ upiVerified: boolean }>> => {
    return apiClient.post('/auth/me/upi/verify');
  },

  updateFcmToken: async (fcmToken: string): Promise<ApiResponse<void>> => {
    return apiClient.put('/auth/me/fcm-token', { fcmToken });
  },

  deleteAccount: async (): Promise<ApiResponse<void>> => {
    return apiClient.delete('/auth/me');
  },
};
