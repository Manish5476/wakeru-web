import type { IUser, IUserPreferences } from './user.types';

export type UserPreferences = IUserPreferences;

export interface Session {
  token: string;
  device: string;
  ip: string;
  lastActive: string;
  current?: boolean;
}

export interface AuthResult {
  user?: IUser;
  isNewUser?: boolean;
  requires2FA?: boolean;
  pending2faToken?: string;
  usedBackupCode?: boolean;
  backupCodesRemaining?: number;
}

export interface TwoFactorStatusResult {
  enabled: boolean;
  enabledAt: string | null;
  backupCodesRemaining: number;
}

export interface TwoFactorSetupResult {
  otpauthUri: string;
  manualKey: string;
  issuer: string;
  accountEmail: string;
  qrCodeDataUrl: string;
}

export interface TwoFactorConfirmResult {
  user: IUser;
  backupCodes: string[];
}

export interface PasswordUpdateResult {
  user: IUser;
}

export interface AuthState {
  user: IUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized?: boolean;
}
