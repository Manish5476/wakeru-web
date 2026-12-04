import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
} from 'firebase/auth';
import { getFirebaseWebConfig, publicEnv } from '@/env/public';

export interface FirebaseSignInResult {
  idToken: string;
  email: string;
  firebaseUid: string;
}

function isAuthConfigAvailable(): boolean {
  return Boolean(
    publicEnv.NEXT_PUBLIC_FIREBASE_API_KEY &&
    publicEnv.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
    publicEnv.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    publicEnv.NEXT_PUBLIC_FIREBASE_APP_ID,
  );
}

let authInstance: Auth | undefined;

export function getFirebaseAuth(): Auth {
  if (typeof window === 'undefined') {
    throw new Error('Firebase Authentication is only available in the browser.');
  }
  if (authInstance) return authInstance;

  const app = getApps().length > 0
    ? getApp()
    : initializeApp(getFirebaseWebConfig());
  authInstance = getAuth(app);
  return authInstance;
}

async function getPersistentAuth(): Promise<Auth> {
  const auth = getFirebaseAuth();
  await setPersistence(auth, browserLocalPersistence);
  return auth;
}

function normalizeFirebaseAuthError(error: unknown, fallback: string): Error {
  const code = error && typeof error === 'object' && 'code' in error
    ? String(error.code)
    : '';
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/user-not-found' ||
    code === 'auth/wrong-password' ||
    code === 'auth/invalid-email'
  ) {
    return new Error('Invalid email or password.');
  }
  if (code === 'auth/user-disabled') {
    return new Error('This account has been disabled.');
  }
  if (code === 'auth/email-already-in-use') {
    return new Error('An account with this email address already exists.');
  }
  if (code === 'auth/weak-password') {
    return new Error('Password must be at least 6 characters.');
  }
  const message = error instanceof Error ? error.message : fallback;
  return new Error(message || fallback);
}

export async function firebaseSignIn(
  email: string,
  password: string,
): Promise<FirebaseSignInResult> {
  try {
    const auth = await getPersistentAuth();
    const credential = await signInWithEmailAndPassword(auth, email, password);
    return {
      idToken: await credential.user.getIdToken(),
      email: credential.user.email || email,
      firebaseUid: credential.user.uid,
    };
  } catch (error) {
    throw normalizeFirebaseAuthError(error, 'Failed to sign in with email and password.');
  }
}

export async function firebaseSignUp(
  email: string,
  password: string,
): Promise<FirebaseSignInResult> {
  try {
    const auth = await getPersistentAuth();
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    return {
      idToken: await credential.user.getIdToken(),
      email: credential.user.email || email,
      firebaseUid: credential.user.uid,
    };
  } catch (error) {
    throw normalizeFirebaseAuthError(error, 'Failed to create account.');
  }
}

export async function firebaseSendPasswordReset(email: string): Promise<void> {
  try {
    const auth = await getPersistentAuth();
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error
      ? String(error.code)
      : '';
    if (code === 'auth/user-not-found') {
      throw new Error('No account found with this email address.');
    }
    throw normalizeFirebaseAuthError(error, 'Failed to send password reset email.');
  }
}

export async function firebaseSignOut(): Promise<void> {
  await signOut(getFirebaseAuth());
}

export function isFirebaseConfigured(): boolean {
  return isAuthConfigAvailable();
}
