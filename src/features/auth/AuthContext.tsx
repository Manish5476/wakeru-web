'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type { IUser } from '@/types/user.types';
import { authApi } from '@/api/auth';
import { apiClient, APIError, setRegionCode as setClientRegionCode, getRegionCode, type RegionCode } from '@/api/client';
import {
  firebaseSignIn,
  firebaseSignOut,
  firebaseSignUp,
  getFirebaseAuth,
  isFirebaseConfigured,
} from '@/lib/firebaseAuth';

export interface LoginStepResult {
  requires2FA?: boolean;
  pending2faToken?: string;
}

interface VendorContextData extends Record<string, unknown> {
  name?: string;
  email?: string;
  status?: string;
}

interface AuthContextValue {
  user: IUser | null;
  vendor: VendorContextData | null;
  hasVendorAccount: boolean;
  role: string | null;
  regionCode: RegionCode;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function normalizeBackendUser(value: unknown, firebaseUid?: string): IUser {
  if (!isRecord(value)) {
    throw new Error('Authentication response did not contain a backend user.');
  }

  const backendId = typeof value._id === 'string' && value._id
    ? value._id
    : typeof value.id === 'string' && value.id
      ? value.id
      : undefined;
  if (!backendId || typeof value.email !== 'string') {
    throw new Error('Authentication response did not contain a valid backend user identity.');
  }

  const displayName = typeof value.displayName === 'string'
    ? value.displayName
    : typeof value.name === 'string'
      ? value.name
      : value.email;
  const role = value.role === 'premium' || value.role === 'business' || value.role === 'admin'
    ? value.role
    : 'user';
  const returnedFirebaseUid = typeof value.firebaseUid === 'string'
    ? value.firebaseUid
    : firebaseUid;

  return {
    ...value,
    _id: backendId,
    id: typeof value.id === 'string' ? value.id : undefined,
    displayName,
    email: value.email,
    role,
    ...(returnedFirebaseUid ? { firebaseUid: returnedFirebaseUid } : {}),
  } as IUser;
}

function getPayload(response: unknown): Record<string, unknown> {
  if (!isRecord(response)) return {};
  const payload = isRecord(response.data) ? response.data : response;
  return payload;
}

function normalizeVendor(value: unknown): VendorContextData | null {
  if (!isRecord(value)) return null;
  return {
    ...value,
    name: typeof value.name === 'string' ? value.name : undefined,
    email: typeof value.email === 'string' ? value.email : undefined,
    status: typeof value.status === 'string' ? value.status : undefined,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<IUser | null>(null);
  const [vendor, setVendor] = useState<VendorContextData | null>(null);
  const [hasVendorAccount, setHasVendorAccount] = useState(false);
  const [regionCode, setRegionState] = useState<RegionCode>(() => getRegionCode());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingFirebaseUid, setPendingFirebaseUid] = useState<string | undefined>();

  const applyAuthenticatedPayload = useCallback((
    payload: Record<string, unknown>,
    firebaseUid?: string,
  ) => {
    const resolvedUser = normalizeBackendUser(payload.user, firebaseUid);
    setUser(resolvedUser);
    setVendor(normalizeVendor(payload.vendor));
    setHasVendorAccount(Boolean(payload.hasVendorAccount || payload.vendor));
    if (typeof payload.regionCode === 'string') {
      const code = payload.regionCode.toUpperCase();
      if (code === 'IN' || code === 'US' || code === 'EU' || code === 'SEA') {
        setRegionState(code);
      }
    }
    setError(null);
  }, []);

  const loadAuthPayload = useCallback(async () => (
    getPayload(await authApi.getProfile())
  ), []);

  const initAuth = useCallback(async (isActive: () => boolean = () => true) => {
    try {
      const payload = await loadAuthPayload();
      if (!isActive()) return;

      if (!payload.user) {
        setUser(null);
        setVendor(null);
        setHasVendorAccount(false);
        return;
      }

      applyAuthenticatedPayload(payload);
    } catch (authError) {
      if (!isActive()) return;
      if (authError instanceof APIError && authError.status === 401) {
        setUser(null);
        setVendor(null);
        setHasVendorAccount(false);
        return;
      }
      setError(authError instanceof Error ? authError.message : 'Unable to load the current session.');
    } finally {
      if (isActive()) setLoading(false);
    }
  }, [applyAuthenticatedPayload, loadAuthPayload]);

  useEffect(() => {
    let cancelled = false;
    const initializeSession = async () => {
      try {
        const payload = await loadAuthPayload();
        if (cancelled) return;
        if (!payload.user) {
          setUser(null);
          setVendor(null);
          setHasVendorAccount(false);
          return;
        }
        applyAuthenticatedPayload(payload);
      } catch (authError) {
        if (cancelled) return;
        if (authError instanceof APIError && authError.status === 401) {
          setUser(null);
          setVendor(null);
          setHasVendorAccount(false);
          return;
        }
        setError(authError instanceof Error ? authError.message : 'Unable to load the current session.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void initializeSession();
    return () => {
      cancelled = true;
    };
  }, [applyAuthenticatedPayload, loadAuthPayload]);

  useEffect(() => {
    if (!isFirebaseConfigured()) return;
    return onAuthStateChanged(getFirebaseAuth(), (firebaseUser) => {
      setUser((current) => current
        ? { ...current, firebaseUid: firebaseUser?.uid }
        : current);
    });
  }, []);

  const completeFirebaseLogin = async (
    idToken: string,
    firebaseUid: string,
  ): Promise<LoginStepResult | void> => {
    const response = await authApi.login(idToken);
    const payload = getPayload(response);
    if (payload.requires2FA && typeof payload.pending2faToken === 'string') {
      setPendingFirebaseUid(firebaseUid);
      return {
        requires2FA: true,
        pending2faToken: payload.pending2faToken,
      };
    }
    applyAuthenticatedPayload(payload, firebaseUid);
  };

  const login = async (email: string, password?: string): Promise<LoginStepResult | void> => {
    if (!email || !password) {
      throw new Error('Email and password are required to sign in.');
    }

    setLoading(true);
    setError(null);
    try {
      let firebaseResult: Awaited<ReturnType<typeof firebaseSignIn>>;
      try {
        firebaseResult = await firebaseSignIn(email, password);
      } catch (firebaseError) {
        if (!isFirebaseConfigured()) throw firebaseError;
        const vendorResponse = await apiClient.post<unknown>('/auth/login', {
          email: email.trim(),
          password,
        });
        const payload = getPayload(vendorResponse);
        applyAuthenticatedPayload(payload);
        return;
      }
      return await completeFirebaseLogin(firebaseResult.idToken, firebaseResult.firebaseUid);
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
    setError(null);
    try {
      const response = await authApi.verify2FALogin({
        pending2faToken,
        code: code.trim(),
        isBackupCode,
      });
      applyAuthenticatedPayload(getPayload(response), pendingFirebaseUid);
      setPendingFirebaseUid(undefined);
    } finally {
      setLoading(false);
    }
  };

  const register = async (
    email: string,
    password: string,
    name: string,
    phone?: string,
  ) => {
    setLoading(true);
    setError(null);
    try {
      const firebaseResult = await firebaseSignUp(email, password);
      await authApi.register(firebaseResult.idToken, {
        name,
        displayName: name,
        phone,
      });
      await completeFirebaseLogin(firebaseResult.idToken, firebaseResult.firebaseUid);
    } finally {
      setLoading(false);
    }
  };

  const forgotPassword = async (email: string) => {
    await authApi.forgotPassword(email);
  };

  const logout = async () => {
    let logoutError: unknown;
    try {
      await authApi.logout();
    } catch (caughtError) {
      logoutError = caughtError;
    }

    if (isFirebaseConfigured()) {
      try {
        await firebaseSignOut();
      } catch (caughtError) {
        logoutError ||= caughtError;
      }
    }

    setUser(null);
    setVendor(null);
    setHasVendorAccount(false);
    setPendingFirebaseUid(undefined);
    if (logoutError) throw logoutError;
  };

  const refreshUser = async () => {
    setLoading(true);
    await initAuth();
  };

  const switchToVendorSession = async (phone?: string) => {
    await apiClient.post('/vendor/session', phone ? { phone } : {});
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
        error,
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
