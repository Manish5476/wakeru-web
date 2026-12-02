'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { IUser } from '@/types/user.types';
import { authApi } from '@/api/auth';
import {
  getRegionCode,
  setRegionCode as setClientRegionCode,
  type RegionCode,
} from '@/api/client';
import { firebaseSignIn, firebaseSignUp, firebaseSendPasswordReset } from '@/lib/firebaseAuth';

interface AuthContextValue {
  user: IUser | null;
  vendor: any | null;
  hasVendorAccount: boolean;
  role: string | null;
  regionCode: RegionCode;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password?: string) => Promise<void>;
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
      const res = await fetch('/api/v1/auth/me', {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'application/json', 'X-Region-Code': getRegionCode() },
        cache: 'no-store',
      });

      if (!res.ok) {
        setUser(null);
        setVendor(null);
        setHasVendorAccount(false);
        return;
      }

      const json = (await res.json()) as any;
      const payload = json?.data || json;
      setUser(payload?.user || null);
      setVendor(payload?.vendor || null);
      setHasVendorAccount(Boolean(payload?.hasVendorAccount || payload?.vendor));
      if (payload?.regionCode) {
        setRegionState(payload.regionCode);
      }
    } catch {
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

  const login = async (email: string, password?: string) => {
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

      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Region-Code': regionCode,
        },
        body: JSON.stringify(
          idToken ? { idToken, regionCode } : { email, password, regionCode },
        ),
      });

      const json = (await res.json().catch(() => null)) as any;
      if (!res.ok || !json?.success) {
        throw new Error(json?.error?.message || json?.message || 'Invalid credentials');
      }

      const payload = json.data || json;
      setUser(payload.user || null);
      setVendor(payload.vendor || null);
      setHasVendorAccount(Boolean(payload.hasVendorAccount || payload.vendor));
      if (payload.regionCode) {
        setRegionState(payload.regionCode);
      }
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
    await fetch('/api/v1/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    }).catch(() => null);
    setUser(null);
    setVendor(null);
    setHasVendorAccount(false);
  };

  const refreshUser = async () => {
    await initAuth();
  };

  const switchToVendorSession = async (phone?: string) => {
    const res = await fetch('/api/v1/vendor/session', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Region-Code': regionCode,
      },
      body: JSON.stringify(phone ? { phone } : {}),
    });
    const json = (await res.json().catch(() => null)) as any;
    if (!res.ok || !json?.success) {
      throw new Error(json?.error?.message || json?.message || 'Could not activate vendor session');
    }
    const payload = json.data || json;
    setVendor(payload.vendor || null);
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
