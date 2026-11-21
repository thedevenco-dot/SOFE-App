import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  RecaptchaVerifier,
  browserLocalPersistence,
  setPersistence,
  type Auth,
  type RecaptchaParameters,
} from 'firebase/auth';

/**
 * SOFE Firebase Web Client Configuration
 *
 * Provides a singleton Firebase App and Auth instance for the SOFE web application.
 * All credentials are read from client-safe NEXT_PUBLIC_* environment variables.
 */

// 1. Environment Variable Validation
interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

function getFirebaseConfig(): FirebaseClientConfig {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;

  const missing: string[] = [];
  if (!apiKey) missing.push('NEXT_PUBLIC_FIREBASE_API_KEY');
  if (!authDomain) missing.push('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN');
  if (!projectId) missing.push('NEXT_PUBLIC_FIREBASE_PROJECT_ID');
  if (!storageBucket) missing.push('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET');
  if (!messagingSenderId) missing.push('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID');
  if (!appId) missing.push('NEXT_PUBLIC_FIREBASE_APP_ID');

  if (missing.length > 0) {
    throw new Error(
      `[Firebase] Missing required Firebase environment variables in apps/web/.env.local: ${missing.join(', ')}`,
    );
  }

  return {
    apiKey: apiKey!,
    authDomain: authDomain!,
    projectId: projectId!,
    storageBucket: storageBucket!,
    messagingSenderId: messagingSenderId!,
    appId: appId!,
  };
}

// 2. Singleton Firebase App Initialization
function initFirebaseApp(): FirebaseApp {
  const existingApps = getApps();
  if (existingApps.length > 0) {
    return getApp();
  }
  const config = getFirebaseConfig();
  return initializeApp(config);
}

export const app: FirebaseApp = initFirebaseApp();
export const auth: Auth = getAuth(app);

// 3. Browser-Only Persistence Setup
if (typeof window !== 'undefined') {
  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.error('[Firebase] Failed to set browser local persistence:', err);
  });
}

// 4. Helper: Google Auth Provider
export function getGoogleAuthProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.addScope('email');
  provider.addScope('profile');
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

// 5. Helper: ReCAPTCHA Verifier for Web Phone Auth
export function createRecaptchaVerifier(
  containerOrId: HTMLElement | string,
  parameters?: RecaptchaParameters,
): RecaptchaVerifier {
  if (typeof window === 'undefined') {
    throw new Error('[Firebase] RecaptchaVerifier can only be initialized in the browser.');
  }

  return new RecaptchaVerifier(auth, containerOrId, {
    size: 'invisible',
    ...parameters,
  });
}

// Re-export core auth primitives for convenience across web auth flows
export { GoogleAuthProvider, RecaptchaVerifier, browserLocalPersistence, setPersistence };
