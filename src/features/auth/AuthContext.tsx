'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { onAuthStateChanged } from 'firebase/auth';
import type { IUser, UserActiveMode } from '@/types/user.types';
import { authApi } from '@/api/auth';
import { usersApi } from '@/api/users';
import {
  apiClient,
  APIError,
  getRegionCode,
  setLogoutInFlight,
  setRegionCode as setClientRegionCode,
  subscribeSessionExpired,
  type RegionCode,
} from '@/api/client';
import {
  firebaseGetFreshIdToken,
  firebaseReauthenticateWithGoogle,
  firebaseReauthenticateWithPassword,
  firebaseReloadCurrentUser,
  firebaseSendVerificationEmailCurrent,
  firebaseSignIn,
  firebaseSignInWithGoogle,
  firebaseSignOut,
  firebaseSignUp,
  getFirebaseAuth,
  isFirebaseConfigured,
} from '@/lib/firebaseAuth';
import {
  clearPersistedActiveMode,
  readPersistedActiveMode,
  resolveStartupActiveMode,
  writePersistedActiveMode,
} from '@/lib/roleHelpers';
import { clearClientSessionData } from '@/lib/sessionCleanup';
import { useThemeStore, cancelThemePreferenceSync, type ThemeMode } from '@/stores/theme.store';
import { useRegionStore } from '@/stores/region.store';
import { useWishlistStore } from '@/stores/wishlist.store';

export interface PendingTwoFactorState {
  token: string;
  email?: string;
  method?: string;
}

export interface TwoFactorVerifyOutcome {
  user?: IUser;
  usedBackupCode?: boolean;
  backupCodesRemaining?: number;
}

export interface LoginStepResult {
  user?: IUser;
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
  pending2fa: PendingTwoFactorState | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  loading: boolean;
  error: string | null;
  setUser: (user: IUser | null) => void;
  clearError: () => void;
  login: (email: string, password?: string) => Promise<LoginStepResult | void>;
  loginWithGoogle: () => Promise<LoginStepResult | void>;
  registerWithGoogle: () => Promise<LoginStepResult | void>;
  verifyTwoFactor: (
    pending2faToken: string,
    code: string,
    isBackupCode?: boolean,
  ) => Promise<TwoFactorVerifyOutcome | void>;
  cancelPendingTwoFactor: () => void;
  register: (
    email: string,
    password: string,
    name: string,
    phone?: string,
  ) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
    options?: { signOutOtherDevices?: boolean },
  ) => Promise<void>;
  setPassword: (
    password: string,
    options?: { signOutOtherDevices?: boolean; forceReauth?: boolean },
  ) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateProfile: (data: Partial<IUser>) => Promise<IUser | null>;
  switchActiveMode: (mode: UserActiveMode) => Promise<IUser | null>;
  setUpiId: (upiId: string) => Promise<IUser | null>;
  verifyUpi: () => Promise<boolean>;
  resendVerificationEmail: (email?: string) => Promise<void>;
  reloadFirebaseUser: () => Promise<void>;
  reauthenticateForSensitiveAction: (password?: string) => Promise<string>;
  switchToVendorSession: (phone?: string) => Promise<void>;
  setRegionCode: (region: RegionCode) => Promise<void>;
  switchRole: (newRole: 'user' | 'admin' | 'business') => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hydrateUserMode(user: IUser): IUser {
  const persisted = readPersistedActiveMode();
  const resolved = resolveStartupActiveMode(user, persisted);
  if (resolved !== user.activeMode) {
    return { ...user, activeMode: resolved };
  }
  return user;
}

function normalizeBackendUser(value: unknown, firebaseUid?: string): IUser {
  if (!isRecord(value)) {
    throw new Error('Authentication response did not contain a backend user.');
  }

  const backendId =
    typeof value._id === 'string' && value._id
      ? value._id
      : typeof value.id === 'string' && value.id
        ? value.id
        : typeof value.userId === 'string' && value.userId
          ? value.userId
          : typeof value.mongoUserId === 'string' && value.mongoUserId
            ? value.mongoUserId
            : undefined;
  if (!backendId || typeof value.email !== 'string') {
    throw new Error(
      'Authentication response did not contain a valid backend user identity.',
    );
  }

  const displayName =
    typeof value.displayName === 'string'
      ? value.displayName
      : typeof value.name === 'string'
        ? value.name
        : value.email;
  const role =
    value.role === 'premium' ||
    value.role === 'business' ||
    value.role === 'admin'
      ? value.role
      : 'user';
  const returnedFirebaseUid =
    typeof value.firebaseUid === 'string' ? value.firebaseUid : firebaseUid;

  const baseUser: IUser = {
    ...(value as unknown as Partial<IUser>),
    _id: backendId,
    id: typeof value.id === 'string' ? value.id : undefined,
    displayName,
    email: value.email,
    role,
    ...(returnedFirebaseUid ? { firebaseUid: returnedFirebaseUid } : {}),
  } as IUser;

  return hydrateUserMode(baseUser);
}

function getPayload(response: unknown): Record<string, unknown> {
  if (!isRecord(response)) return {};
  return isRecord(response.data) ? response.data : response;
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

function syncPreferencesFromBackend() {
  void usersApi
    .getPreferences()
    .then((res) => {
      const payload = getPayload(res);
      const prefs = isRecord(payload.preferences) ? payload.preferences : payload;
      const appearance = isRecord(prefs.appearance) ? prefs.appearance : undefined;
      const themeMode =
        prefs.theme === 'light' ||
        prefs.theme === 'dark' ||
        prefs.theme === 'system'
          ? (prefs.theme as ThemeMode)
          : undefined;
      if (appearance || themeMode) {
        useThemeStore.getState().hydrateFromBackend(appearance, themeMode);
      }
      useRegionStore.getState().syncFromPreferences({
        currency:
          typeof prefs.defaultCurrency === 'string'
            ? prefs.defaultCurrency
            : typeof prefs.currency === 'string'
              ? prefs.currency
              : undefined,
        language: typeof prefs.language === 'string' ? prefs.language : undefined,
        timezone: typeof prefs.timezone === 'string' ? prefs.timezone : undefined,
        regionCode:
          typeof prefs.regionCode === 'string' ? prefs.regionCode : undefined,
      });
    })
    .catch(() => {
      // Keep local preferences when offline or unauthenticated
    });
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const authEpochRef = useRef(0);
  const lastUserIdRef = useRef<string | null>(null);
  const [user, setUserState] = useState<IUser | null>(null);
  const [vendor, setVendor] = useState<VendorContextData | null>(null);
  const [hasVendorAccount, setHasVendorAccount] = useState(false);
  const [regionCode, setRegionState] = useState<RegionCode>(() =>
    getRegionCode(),
  );
  const [loading, setLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingFirebaseUid, setPendingFirebaseUid] = useState<
    string | undefined
  >();
  const [pending2fa, setPending2fa] = useState<PendingTwoFactorState | null>(
    null,
  );

  const setUser = useCallback((nextUser: IUser | null) => {
    setUserState(nextUser);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const teardownLocalSession = useCallback(() => {
    authEpochRef.current += 1;
    lastUserIdRef.current = null;
    setUserState(null);
    setVendor(null);
    setHasVendorAccount(false);
    setPendingFirebaseUid(undefined);
    setPending2fa(null);
    cancelThemePreferenceSync();
    useWishlistStore.getState().clearFavorites();
    clearClientSessionData();
    void queryClient.cancelQueries();
    queryClient.clear();
  }, [queryClient]);

  const applyAuthenticatedPayload = useCallback(
    (payload: Record<string, unknown>, firebaseUid?: string) => {
      const resolvedUser = normalizeBackendUser(payload.user, firebaseUid);
      if (lastUserIdRef.current && lastUserIdRef.current !== resolvedUser._id) {
        cancelThemePreferenceSync();
        useWishlistStore.getState().clearFavorites();
        clearClientSessionData();
        void queryClient.cancelQueries();
        queryClient.clear();
      }
      lastUserIdRef.current = resolvedUser._id;
      setUserState(resolvedUser);
      setVendor(normalizeVendor(payload.vendor));
      setHasVendorAccount(Boolean(payload.hasVendorAccount || payload.vendor));
      if (resolvedUser.preferences) {
        useRegionStore.getState().syncFromPreferences({
          currency: resolvedUser.preferences.defaultCurrency,
          language: resolvedUser.preferences.language,
          timezone: resolvedUser.preferences.timezone,
          regionCode:
            typeof payload.regionCode === 'string'
              ? payload.regionCode
              : undefined,
        });
      }
      if (typeof payload.regionCode === 'string') {
        const code = payload.regionCode.toUpperCase();
        if (code === 'IN' || code === 'US' || code === 'EU' || code === 'SEA') {
          setRegionState(code);
        }
      }
      setError(null);
      syncPreferencesFromBackend();
      return resolvedUser;
    },
    [queryClient],
  );

  const loadAuthPayload = useCallback(async () => {
    return getPayload(await authApi.getProfile());
  }, []);

  const initAuth = useCallback(
    async (isActive: () => boolean = () => true) => {
      const startEpoch = authEpochRef.current;
      try {
        const payload = await loadAuthPayload();
        if (!isActive() || startEpoch !== authEpochRef.current) return;

        if (!payload.user) {
          teardownLocalSession();
          return;
        }

        applyAuthenticatedPayload(payload);
      } catch (authError) {
        if (!isActive() || startEpoch !== authEpochRef.current) return;
        if (authError instanceof APIError && authError.status === 401) {
          teardownLocalSession();
          return;
        }
        setError(
          authError instanceof Error
            ? authError.message
            : 'Unable to load the current session.',
        );
      } finally {
        if (isActive() && startEpoch === authEpochRef.current) {
          setLoading(false);
          setIsInitialized(true);
        }
      }
    },
    [applyAuthenticatedPayload, loadAuthPayload, teardownLocalSession],
  );

  useEffect(() => {
    return subscribeSessionExpired(() => {
      teardownLocalSession();
      setLoading(false);
      setIsInitialized(true);
      void authApi.logout().catch(() => {});
    });
  }, [teardownLocalSession]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => initAuth(() => !cancelled));
    return () => {
      cancelled = true;
    };
  }, [initAuth]);

  useEffect(() => {
    if (!isFirebaseConfigured()) return;
    return onAuthStateChanged(getFirebaseAuth(), (firebaseUser) => {
      setUserState((current) =>
        current ? { ...current, firebaseUid: firebaseUser?.uid } : current,
      );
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
      setPending2fa({
        token: payload.pending2faToken,
        email:
          typeof payload.email === 'string'
            ? payload.email
            : undefined,
        method:
          typeof payload.method === 'string'
            ? payload.method
            : 'totp',
      });
      return {
        requires2FA: true,
        pending2faToken: payload.pending2faToken,
      };
    }
    const resolvedUser = applyAuthenticatedPayload(payload, firebaseUid);
    return {
      user: resolvedUser ?? undefined,
      requires2FA: false,
    };
  };

  const registerGoogleAccount = async (
    firebaseResult: Awaited<ReturnType<typeof firebaseSignInWithGoogle>>,
  ) => {
    const name =
      firebaseResult.displayName?.trim() ||
      firebaseResult.email.split('@')[0] ||
      'Google user';
    await authApi.register(firebaseResult.idToken, {
      name,
      displayName: name,
    });
    return completeFirebaseLogin(
      firebaseResult.idToken,
      firebaseResult.firebaseUid,
    );
  };

  const login = async (
    email: string,
    password?: string,
  ): Promise<LoginStepResult | void> => {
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
        applyAuthenticatedPayload(getPayload(vendorResponse));
        return;
      }
      return await completeFirebaseLogin(
        firebaseResult.idToken,
        firebaseResult.firebaseUid,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async (): Promise<LoginStepResult | void> => {
    setLoading(true);
    setError(null);
    try {
      const firebaseResult = await firebaseSignInWithGoogle();
      try {
        return await completeFirebaseLogin(
          firebaseResult.idToken,
          firebaseResult.firebaseUid,
        );
      } catch (loginError) {
        if (!(loginError instanceof APIError) || loginError.status !== 404) {
          throw loginError;
        }
        return await registerGoogleAccount(firebaseResult);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const registerWithGoogle = async (): Promise<LoginStepResult | void> => {
    setLoading(true);
    setError(null);
    try {
      const firebaseResult = await firebaseSignInWithGoogle();
      return await registerGoogleAccount(firebaseResult);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google registration failed.';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const cancelPendingTwoFactor = useCallback(() => {
    setPending2fa(null);
    setPendingFirebaseUid(undefined);
  }, []);

  const verifyTwoFactor = async (
    pending2faToken: string,
    code: string,
    isBackupCode = false,
  ): Promise<TwoFactorVerifyOutcome | void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await authApi.verify2FALogin({
        pending2faToken,
        code: code.trim(),
        isBackupCode,
      });
      const payload = getPayload(response);
      const resolvedUser = applyAuthenticatedPayload(payload, pendingFirebaseUid);
      setPendingFirebaseUid(undefined);
      setPending2fa(null);
      return {
        user: resolvedUser ?? undefined,
        usedBackupCode: Boolean(payload.usedBackupCode),
        backupCodesRemaining:
          typeof payload.backupCodesRemaining === 'number'
            ? payload.backupCodesRemaining
            : undefined,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '2FA verification failed.';
      setError(msg);
      throw err;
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
      await completeFirebaseLogin(
        firebaseResult.idToken,
        firebaseResult.firebaseUid,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const forgotPassword = async (email: string) => {
    await authApi.forgotPassword(email);
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string,
    options?: { signOutOtherDevices?: boolean },
  ) => {
    setLoading(true);
    setError(null);
    try {
      const targetEmail = user?.email;
      if (!targetEmail) {
        throw new Error('No email address found for your account.');
      }
      if (currentPassword === newPassword) {
        throw new Error(
          'New password must be different from your current password.',
        );
      }
      const idToken = await firebaseReauthenticateWithPassword(
        targetEmail,
        currentPassword,
      );
      const response = await authApi.changePassword({
        idToken,
        newPassword,
        signOutOtherDevices: options?.signOutOtherDevices !== false,
      });
      if (!response.success || !response.data?.user) {
        throw new Error(response.message || 'Failed to update password.');
      }
      setUserState(
        hydrateUserMode({ ...response.data.user, hasPassword: true }),
      );
      await firebaseReloadCurrentUser().catch(() => {});
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to change password.';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const setPassword = async (
    password: string,
    options?: { signOutOtherDevices?: boolean; forceReauth?: boolean },
  ) => {
    setLoading(true);
    setError(null);
    try {
      const idToken = await firebaseGetFreshIdToken(
        Boolean(options?.forceReauth),
      );
      const response = await authApi.setPassword({
        idToken,
        newPassword: password,
        signOutOtherDevices: options?.signOutOtherDevices !== false,
      });
      if (!response.success || !response.data?.user) {
        throw new Error(response.message || 'Failed to set password.');
      }
      setUserState(
        hydrateUserMode({ ...response.data.user, hasPassword: true }),
      );
      await firebaseReloadCurrentUser().catch(() => {});
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to set password.';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const reauthenticateForSensitiveAction = async (password?: string) => {
    const targetEmail = user?.email;
    if (password && password.trim()) {
      if (!targetEmail) {
        throw new Error('No email address found for your account.');
      }
      return firebaseReauthenticateWithPassword(targetEmail, password);
    }
    return firebaseReauthenticateWithGoogle();
  };

  const logout = async () => {
    let logoutError: unknown;
    setLogoutInFlight(true);
    teardownLocalSession();
    try {
      try {
        await authApi.logout();
      } catch (caughtError) {
        logoutError = caughtError;
      }
      clearPersistedActiveMode();
      if (isFirebaseConfigured()) {
        try {
          await firebaseSignOut();
        } catch (caughtError) {
          logoutError ||= caughtError;
        }
      }
    } finally {
      teardownLocalSession();
      setLogoutInFlight(false);
    }
    if (logoutError) throw logoutError;
  };

  const logoutAll = async () => {
    setLogoutInFlight(true);
    teardownLocalSession();
    try {
      await Promise.allSettled([authApi.logoutAll(), firebaseSignOut()]);
    } finally {
      teardownLocalSession();
      setLogoutInFlight(false);
    }
  };

  const refreshUser = async () => {
    setLoading(true);
    setError(null);
    await initAuth();
  };

  const updateProfile = async (data: Partial<IUser>) => {
    const response = await authApi.updateProfile(data);
    if (response.success && response.data?.user) {
      const updated = hydrateUserMode(response.data.user);
      setUserState(updated);
      return updated;
    }
    return null;
  };

  const switchActiveMode = async (mode: UserActiveMode) => {
    const prev = user;
    if (prev) {
      writePersistedActiveMode(mode);
      setUserState({ ...prev, activeMode: mode });
    }
    try {
      const shouldWarmVendor = mode === 'vendor' && !vendor;
      const [modeResult, vendorResult] = await Promise.all([
        authApi.switchActiveMode(mode),
        shouldWarmVendor
          ? apiClient.post('/vendor/session', {}).catch(() => null)
          : Promise.resolve(null),
      ]);

      if (vendorResult) {
        const vsPayload = getPayload(vendorResult);
        if (vsPayload.hasVendorAccount === true || vsPayload.vendor) {
          setVendor(normalizeVendor(vsPayload.vendor));
          setHasVendorAccount(true);
        }
      }

      if (!modeResult.success || !modeResult.data?.user) {
        throw new Error(
          modeResult.error?.message ||
            modeResult.message ||
            'Could not change workspace mode. Please try again.',
        );
      }

      const updated = {
        ...(prev ?? {}),
        ...modeResult.data.user,
        activeMode: mode,
      };
      writePersistedActiveMode(mode);
      setUserState(updated);
      return updated;
    } catch (err) {
      writePersistedActiveMode(prev?.activeMode || 'customer');
      if (prev) {
        setUserState(prev);
      }
      throw err;
    }
  };

  const setUpiId = async (upiId: string) => {
    const response = await authApi.setUpiId(upiId);
    if (response.success && response.data?.user) {
      const updated = hydrateUserMode(response.data.user);
      setUserState(updated);
      return updated;
    }
    return null;
  };

  const verifyUpi = async () => {
    const response = await authApi.verifyUpi();
    if (response.success) {
      await initAuth();
      return Boolean(response.data?.upiVerified);
    }
    return false;
  };

  const resendVerificationEmail = async (email?: string) => {
    const targetEmail = email || user?.email;
    if (!targetEmail) {
      throw new Error(
        'No active user account or email found to send verification link.',
      );
    }
    try {
      await authApi.sendVerificationEmail(targetEmail);
    } catch (backendErr) {
      if (isFirebaseConfigured()) {
        await firebaseSendVerificationEmailCurrent();
      } else {
        throw backendErr;
      }
    }
  };

  const reloadFirebaseUser = async () => {
    await firebaseReloadCurrentUser();
  };

  const switchToVendorSession = async (phone?: string) => {
    const res = await apiClient.post('/vendor/session', phone ? { phone } : {});
    const payload = getPayload(res);
    setVendor(normalizeVendor(payload.vendor));
    setHasVendorAccount(true);
    writePersistedActiveMode('vendor');
    setUserState((current) =>
      current ? { ...current, activeMode: 'vendor' } : current,
    );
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
        pending2fa,
        isAuthenticated: Boolean(user),
        isInitialized,
        loading,
        error,
        setUser,
        clearError,
        login,
        loginWithGoogle,
        registerWithGoogle,
        verifyTwoFactor,
        cancelPendingTwoFactor,
        register,
        forgotPassword,
        changePassword,
        setPassword,
        logout,
        logoutAll,
        refreshUser,
        updateProfile,
        switchActiveMode,
        setUpiId,
        verifyUpi,
        resendVerificationEmail,
        reloadFirebaseUser,
        reauthenticateForSensitiveAction,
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
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
