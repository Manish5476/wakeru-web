'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { IUser } from '@/types/user.types';
import { authApi } from '@/api/auth';
import { vendorApi } from '@/api/vendor';
import {
  clearStoredAuthTokens,
  fetchClient,
  getApiBaseUrl,
  getRegionCode,
  getStoredAccessToken,
  getStoredRefreshToken,
  getStoredVendorToken,
  setRegionCode as setClientRegionCode,
  setStoredAccessToken,
  setStoredRefreshToken,
  setStoredVendorToken,
  type RegionCode,
} from '@/api/client';
import { firebaseSignIn, firebaseSignUp, firebaseSendPasswordReset } from '@/lib/firebaseAuth';

export interface LoginStepResult {
  requires2FA?: boolean;
  pending2faToken?: string;
}

interface AuthContextValue {
  user: IUser | null;
  vendor: any | null;
  hasVendorAccount: boolean;
  role: string | null;
  regionCode: RegionCode;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password?: string) => Promise<LoginStepResult | void>;
  verifyTwoFactor: (pending2faToken: string, code: string, isBackupCode?: boolean) => Promise<void>;
  register: (email: string, password: string, name: string, phone?: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  switchToVendorSession: (phone?: string) => Promise<void>;
  setRegionCode: (region: RegionCode) => Promise<void>;
  switchRole: (newRole: 'user' | 'admin' | 'business') => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<IUser | null>(null);
  const [vendor, setVendor] = useState<any | null>(null);
  const [hasVendorAccount, setHasVendorAccount] = useState<boolean>(false);
  const [regionCode, setRegionState] = useState<RegionCode>(() => getRegionCode());
  const [loading, setLoading] = useState<boolean>(true);

  const initAuth = useCallback(async () => {
    try {
      const accessToken = getStoredAccessToken();
      const vendorToken = getStoredVendorToken();

      if (!accessToken && !vendorToken && !getApiBaseUrl().startsWith('/')) {
        setUser(null);
        setVendor(null);
        setHasVendorAccount(false);
        return;
      }

      if (accessToken || getApiBaseUrl().startsWith('/')) {
        const meRes = await authApi.getProfile();
        const payload = (meRes as any)?.data || meRes;
        const resolvedUser = payload?.user || null;

        if (!resolvedUser) {
          clearStoredAuthTokens();
          setUser(null);
          setVendor(null);
          setHasVendorAccount(false);
          return;
        }

        setUser(resolvedUser);

        if (payload?.vendor !== undefined || payload?.hasVendorAccount !== undefined) {
          setVendor(payload?.vendor || null);
          setHasVendorAccount(Boolean(payload?.hasVendorAccount || payload?.vendor));
        } else {
          const vsRes = await vendorApi.getSession().catch(() => null);
          const vsData = vsRes?.data || vsRes;
          if (vsData?.token) {
            setStoredVendorToken(String(vsData.token));
          }
          const hasVendor = Boolean(vsData?.hasVendorAccount || vsData?.vendor || vsData?.token);
          setVendor(vsData?.vendor || null);
          setHasVendorAccount(hasVendor);
        }

        if (payload?.regionCode) {
          setRegionState(payload.regionCode);
        }
        return;
      }

      if (vendorToken) {
        const vendorRes = await vendorApi.getMe();
        const v = vendorRes?.data || vendorRes;
        if (v) {
          setUser({
            _id: v.mongoUserId || v.id,
            id: v.id,
            email: v.email,
            name: v.name,
            displayName: v.name,
            role: 'business',
          } as IUser);
          setVendor(v);
          setHasVendorAccount(true);
        }
      }
    } catch {
      clearStoredAuthTokens();
      setUser(null);
      setVendor(null);
      setHasVendorAccount(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  const applyAuthenticatedPayload = async (payload: any) => {
    const accessToken = payload?.tokens?.accessToken || payload?.accessToken;
    const refreshToken = payload?.tokens?.refreshToken || payload?.refreshToken;
    const resolvedUser = payload?.user || null;

    if (!getApiBaseUrl().startsWith('/') && !accessToken) {
      throw new Error('Authentication failed: missing access token.');
    }
    if (accessToken) {
      setStoredAccessToken(String(accessToken));
    }
    if (refreshToken) {
      setStoredRefreshToken(String(refreshToken));
    }

    setUser(resolvedUser);

    if (payload?.vendor !== undefined || payload?.hasVendorAccount !== undefined) {
      setVendor(payload?.vendor || null);
      setHasVendorAccount(Boolean(payload?.hasVendorAccount || payload?.vendor));
    } else {
      const vsRes = await vendorApi.getSession().catch(() => null);
      const vsData = vsRes?.data || vsRes;
      if (vsData?.token) {
        setStoredVendorToken(String(vsData.token));
      }
      setVendor(vsData?.vendor || null);
      setHasVendorAccount(Boolean(vsData?.hasVendorAccount || vsData?.vendor || vsData?.token));
    }
  };

  const login = async (email: string, password?: string): Promise<LoginStepResult | void> => {
    if (!email || !password) {
      throw new Error('Email and password are required to sign in.');
    }

    setLoading(true);
    try {
      let idToken: string | undefined;
      try {
        const fbResult = await firebaseSignIn(email, password);
        idToken = fbResult.idToken;
      } catch {
        // Fallback allows vendor-only email/password accounts registered on wakeru
        idToken = undefined;
      }

      if (idToken) {
        const res = await authApi.login(idToken);
        const payload = (res as any)?.data || res;
        if (payload?.requires2FA && payload?.pending2faToken) {
          return {
            requires2FA: true,
            pending2faToken: String(payload.pending2faToken),
          };
        }
        await applyAuthenticatedPayload(payload);
        return;
      }

      const vendorRes = await fetchClient<any>('/vendor/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      const payload = vendorRes?.data || vendorRes;
      const vendorToken = payload?.token;
      const v = payload?.vendor || null;

      if (!vendorToken) {
        throw new Error(vendorRes?.error?.message || vendorRes?.message || 'Invalid credentials');
      }

      setStoredVendorToken(String(vendorToken));
      setVendor(v);
      setHasVendorAccount(true);
      setUser(
        v
          ? ({
              _id: v.mongoUserId || v.id,
              id: v.id,
              email: v.email,
              name: v.name,
              displayName: v.name,
              role: 'business',
            } as IUser)
          : null,
      );
    } finally {
      setLoading(false);
    }
  };

  const verifyTwoFactor = async (
    pending2faToken: string,
    code: string,
    isBackupCode = false,
  ) => {
    setLoading(true);
    try {
      const res = await authApi.verify2FALogin({
        pending2faToken,
        code: code.trim(),
        isBackupCode,
      });
      const payload = (res as any)?.data || res;
      await applyAuthenticatedPayload(payload);
    } finally {
      setLoading(false);
    }
  };

  const register = async (email: string, password: string, name: string, phone?: string) => {
    setLoading(true);
    try {
      const fbResult = await firebaseSignUp(email, password);
      await authApi.register(fbResult.idToken, { name, displayName: name, phone });
      await login(email, password);
    } finally {
      setLoading(false);
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      await authApi.forgotPassword(email);
    } catch {
      await firebaseSendPasswordReset(email);
    }
  };

  const logout = async () => {
    const accessToken = getStoredAccessToken();
    const refreshToken = getStoredRefreshToken();
    if (accessToken || getApiBaseUrl().startsWith('/')) {
      await authApi.logout(refreshToken || undefined).catch(() => null);
    }
    clearStoredAuthTokens();
    setUser(null);
    setVendor(null);
    setHasVendorAccount(false);
  };

  const refreshUser = async () => {
    await initAuth();
  };

  const switchToVendorSession = async (phone?: string) => {
    const res = await vendorApi.switchSession(phone);
    const payload = res?.data || res;
    if (payload?.token) {
      setStoredVendorToken(String(payload.token));
    }
    setVendor(payload?.vendor || null);
    setHasVendorAccount(true);
    await initAuth();
  };

  const setRegionCode = async (region: RegionCode) => {
    await setClientRegionCode(region);
    setRegionState(region);
  };

  const switchRole = async (newRole: 'user' | 'admin' | 'business') => {
    if (newRole === 'business') {
      await switchToVendorSession();
    } else {
      await refreshUser();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        vendor,
        hasVendorAccount,
        role: user?.role || null,
        regionCode,
        isAuthenticated: Boolean(user),
        loading,
        login,
        verifyTwoFactor,
        register,
        forgotPassword,
        logout,
        refreshUser,
        switchToVendorSession,
        setRegionCode,
        switchRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
