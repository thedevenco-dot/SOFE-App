'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  signOut as firebaseSignOut,
  type User,
  type ConfirmationResult,
} from 'firebase/auth';
import { auth, getGoogleAuthProvider } from './firebase';
import { apiClient, ApiClientError, type BackendUser } from './api-client';

export type BackendSessionStatus = 'idle' | 'initializing' | 'authenticated' | 'error';

export interface AuthContextType {
  user: User | null;
  sofeUser: BackendUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  sessionStatus: BackendSessionStatus;
  error: string | null;

  // Phone OTP Flow
  verificationPhone: string | null;
  confirmationResult: ConfirmationResult | null;
  sendPhoneOtp: (phoneNumber: string, recaptchaContainer: string | HTMLElement) => Promise<boolean>;
  verifyPhoneOtp: (otpCode: string) => Promise<boolean>;
  resendPhoneOtp: (recaptchaContainer: string | HTMLElement) => Promise<boolean>;
  clearPhoneAuth: () => void;

  // Google OAuth Flow
  signInWithGoogle: () => Promise<void>;

  // Session Management
  retrySession: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [sofeUser, setSofeUser] = useState<BackendUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [sessionStatus, setSessionStatus] = useState<BackendSessionStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  // Phone OTP state
  const [verificationPhone, setVerificationPhone] = useState<string | null>(null);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  const isMountedRef = useRef<boolean>(true);
  const isSigningInRef = useRef<boolean>(false);
  const isPhoneBusyRef = useRef<boolean>(false);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const sessionInProgressUidRef = useRef<string | null>(null);
  const sessionCompletedUidRef = useRef<string | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (recaptchaVerifierRef.current) {
        try {
          recaptchaVerifierRef.current.clear();
        } catch {}
        recaptchaVerifierRef.current = null;
      }
    };
  }, []);

  /**
   * Synchronize the authenticated Firebase user with the SOFE NestJS backend
   * via POST /api/v1/auth/session with Authorization: Bearer <Firebase ID token>
   */
  const syncBackendSession = useCallback(async (firebaseUser: User): Promise<void> => {
    if (sessionInProgressUidRef.current === firebaseUser.uid) {
      return;
    }

    sessionInProgressUidRef.current = firebaseUser.uid;
    if (isMountedRef.current) {
      setSessionStatus('initializing');
      setLoading(true);
      setError(null);
    }

    try {
      const idToken = await firebaseUser.getIdToken();
      const response = await apiClient.createSession(idToken);

      if (!isMountedRef.current) return;

      sessionCompletedUidRef.current = firebaseUser.uid;
      setSofeUser(response.data.user);
      setSessionStatus('authenticated');
      setError(null);
    } catch (err: unknown) {
      if (!isMountedRef.current) return;

      sessionCompletedUidRef.current = null;
      setSofeUser(null);
      setSessionStatus('error');

      console.error('[AuthContext] SOFE backend session handshake failed:', err);

      let friendlyMessage = 'Unable to establish session with SOFE server. Please retry.';
      if (
        err instanceof ApiClientError ||
        (err &&
          typeof err === 'object' &&
          ('isApiClientError' in err || (err as { name?: string }).name === 'ApiClientError'))
      ) {
        const apiErr = err as ApiClientError;
        if (apiErr.statusCode === 0 || apiErr.code === 'NETWORK_ERROR') {
          friendlyMessage =
            'Cannot connect to the SOFE API server (http://localhost:4000). Please ensure the backend is running.';
        } else if (apiErr.statusCode === 401) {
          friendlyMessage = 'Authentication token verification failed. Please sign in again.';
        } else if (apiErr.message) {
          friendlyMessage = apiErr.message;
        }
      } else if (err instanceof Error && err.message) {
        friendlyMessage = err.message;
      }

      setError(friendlyMessage);
    } finally {
      sessionInProgressUidRef.current = null;
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  // Firebase Auth State Listener
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    try {
      unsubscribe = onAuthStateChanged(
        auth,
        async (currentUser) => {
          if (!isMountedRef.current) return;

          setUser(currentUser);

          if (!currentUser) {
            sessionCompletedUidRef.current = null;
            sessionInProgressUidRef.current = null;
            setSofeUser(null);
            setSessionStatus('idle');
            setError(null);
            setLoading(false);
            return;
          }

          if (
            sessionCompletedUidRef.current === currentUser.uid ||
            sessionInProgressUidRef.current === currentUser.uid
          ) {
            setLoading(false);
            return;
          }

          await syncBackendSession(currentUser);
        },
        (authError) => {
          if (!isMountedRef.current) return;
          console.error('[AuthContext] onAuthStateChanged error:', authError);
          setUser(null);
          setSofeUser(null);
          setSessionStatus('idle');
          setError('Authentication service error. Please try again.');
          setLoading(false);
        },
      );
    } catch (err) {
      console.error('[AuthContext] Failed to bind auth state listener:', err);
      if (isMountedRef.current) {
        setUser(null);
        setSofeUser(null);
        setSessionStatus('idle');
        setError('Unable to initialize authentication service.');
        setLoading(false);
      }
    }

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [syncBackendSession]);

  /**
   * Phone OTP: Send Passcode via Firebase signInWithPhoneNumber
   */
  const sendPhoneOtp = useCallback(
    async (phoneNumber: string, recaptchaContainer: string | HTMLElement): Promise<boolean> => {
      if (typeof window === 'undefined') return false;
      if (isPhoneBusyRef.current) return false;
      isPhoneBusyRef.current = true;
      setError(null);

      try {
        // Destroy any active verifier on the container
        if (recaptchaVerifierRef.current) {
          try {
            recaptchaVerifierRef.current.clear();
          } catch {}
          recaptchaVerifierRef.current = null;
        }

        const verifier = new RecaptchaVerifier(auth, recaptchaContainer, {
          size: 'invisible',
          callback: () => {
            // reCAPTCHA verified
          },
          'expired-callback': () => {
            if (isMountedRef.current) {
              setError('reCAPTCHA response expired. Please submit your phone number again.');
            }
          },
        });
        recaptchaVerifierRef.current = verifier;

        const confirmation = await signInWithPhoneNumber(auth, phoneNumber, verifier);

        if (isMountedRef.current) {
          setConfirmationResult(confirmation);
          setVerificationPhone(phoneNumber);
          setError(null);
        }
        return true;
      } catch (err: unknown) {
        console.error('[AuthContext] Phone OTP send error:', err);
        const firebaseError = err as { code?: string; message?: string };
        let friendly = 'Failed to send verification code. Please check your number and try again.';

        if (firebaseError.code === 'auth/invalid-phone-number') {
          friendly =
            'The phone number format is invalid. Please verify the country code and digits.';
        } else if (firebaseError.code === 'auth/quota-exceeded') {
          friendly =
            'SMS quota exceeded for this period. Please try again later or use Google Sign-In.';
        } else if (firebaseError.code === 'auth/too-many-requests') {
          friendly =
            'Too many attempts from this device or number. Please wait a few minutes before trying again.';
        } else if (firebaseError.code === 'auth/captcha-check-failed') {
          friendly = 'reCAPTCHA verification failed. Please try again.';
        } else if (firebaseError.code === 'auth/operation-not-allowed') {
          friendly =
            'Phone authentication is not enabled in Firebase Console. Please contact support or use Google.';
        } else if (firebaseError.code === 'auth/app-not-authorized') {
          friendly = 'Web domain is not authorized for SMS verification in Firebase Console.';
        } else if (firebaseError.code === 'auth/network-request-failed') {
          friendly = 'Network connection problem. Please verify your internet connection.';
        }

        if (recaptchaVerifierRef.current) {
          try {
            recaptchaVerifierRef.current.clear();
          } catch {}
          recaptchaVerifierRef.current = null;
        }

        if (isMountedRef.current) {
          setError(friendly);
        }
        return false;
      } finally {
        isPhoneBusyRef.current = false;
      }
    },
    [],
  );

  /**
   * Phone OTP: Confirm 6-digit passcode and synchronize backend session
   */
  const verifyPhoneOtp = useCallback(
    async (otpCode: string): Promise<boolean> => {
      if (!confirmationResult) {
        setError('No active verification session found. Please enter your mobile number.');
        return false;
      }
      if (isPhoneBusyRef.current) return false;
      isPhoneBusyRef.current = true;
      setError(null);

      try {
        const credential = await confirmationResult.confirm(otpCode);
        if (credential.user && isMountedRef.current) {
          setUser(credential.user);
          await syncBackendSession(credential.user);
        }
        return true;
      } catch (err: unknown) {
        console.error('[AuthContext] OTP verification error:', err);
        const firebaseError = err as { code?: string; message?: string };
        let friendly = 'Passcode verification failed. Please check the code and try again.';

        if (firebaseError.code === 'auth/invalid-verification-code') {
          friendly = 'Invalid 6-digit passcode. Please check the digits and try again.';
        } else if (firebaseError.code === 'auth/code-expired') {
          friendly = 'The passcode has expired. Please request a new verification code.';
        } else if (firebaseError.code === 'auth/session-expired') {
          friendly = 'Verification session has expired. Please request a new verification code.';
        } else if (firebaseError.code === 'auth/too-many-requests') {
          friendly = 'Too many incorrect attempts. Please wait a few minutes before trying again.';
        } else if (firebaseError.code === 'auth/network-request-failed') {
          friendly = 'Network error. Please check your internet connection.';
        }

        if (isMountedRef.current) {
          setError(friendly);
        }
        return false;
      } finally {
        isPhoneBusyRef.current = false;
      }
    },
    [confirmationResult, syncBackendSession],
  );

  /**
   * Phone OTP: Resend passcode to the same phone number
   */
  const resendPhoneOtp = useCallback(
    async (recaptchaContainer: string | HTMLElement): Promise<boolean> => {
      if (!verificationPhone) {
        setError('No phone number on record to resend passcode to.');
        return false;
      }
      return sendPhoneOtp(verificationPhone, recaptchaContainer);
    },
    [verificationPhone, sendPhoneOtp],
  );

  /**
   * Phone OTP: Reset pending verification state
   */
  const clearPhoneAuth = useCallback((): void => {
    setConfirmationResult(null);
    setVerificationPhone(null);
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {}
      recaptchaVerifierRef.current = null;
    }
  }, []);

  /**
   * Google Sign-In via Firebase Web SDK popup flow
   */
  const signInWithGoogle = useCallback(async (): Promise<void> => {
    if (isSigningInRef.current) return;
    isSigningInRef.current = true;
    setError(null);

    try {
      const provider = getGoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);

      if (result.user && isMountedRef.current) {
        setUser(result.user);
        await syncBackendSession(result.user);
      }
    } catch (err: unknown) {
      console.error('[AuthContext] Google Sign-In error:', err);
      if (!isMountedRef.current) return;

      const firebaseError = err as { code?: string; message?: string };
      let friendlyError = 'Failed to sign in with Google. Please try again.';

      if (firebaseError.code === 'auth/popup-closed-by-user') {
        friendlyError = 'Google sign-in window was closed before completion.';
      } else if (firebaseError.code === 'auth/popup-blocked') {
        friendlyError =
          'Sign-in popup was blocked by your browser. Please allow popups for this site.';
      } else if (firebaseError.code === 'auth/cancelled-popup-request') {
        friendlyError = 'Another sign-in window is already active.';
      } else if (firebaseError.code === 'auth/network-request-failed') {
        friendlyError = 'Network connection problem. Please verify your internet connection.';
      } else if (firebaseError.code === 'auth/unauthorized-domain') {
        friendlyError =
          'This domain is not authorized for Google OAuth in Firebase Console. Please add it to authorized domains.';
      } else if (firebaseError.code === 'auth/operation-not-allowed') {
        friendlyError =
          'Google sign-in is not enabled in Firebase Console. Please enable Google provider.';
      }

      setError(friendlyError);
    } finally {
      isSigningInRef.current = false;
    }
  }, [syncBackendSession]);

  /**
   * Manually retry backend session synchronization for the current Firebase user
   */
  const retrySession = useCallback(async (): Promise<void> => {
    if (!user) {
      setError('No authenticated session found to retry. Please sign in again.');
      return;
    }
    await syncBackendSession(user);
  }, [user, syncBackendSession]);

  /**
   * Complete Sign-Out from Firebase and reset all client state
   */
  const signOut = useCallback(async (): Promise<void> => {
    try {
      sessionCompletedUidRef.current = null;
      sessionInProgressUidRef.current = null;
      clearPhoneAuth();
      setError(null);
      await firebaseSignOut(auth);
      if (isMountedRef.current) {
        setUser(null);
        setSofeUser(null);
        setSessionStatus('idle');
      }
    } catch (err) {
      console.error('[AuthContext] Sign-out error:', err);
      const friendlyMessage =
        'Failed to sign out. Please check your network connection and try again.';
      if (isMountedRef.current) {
        setError(friendlyMessage);
      }
      throw new Error(friendlyMessage);
    }
  }, [clearPhoneAuth]);

  const isAuthenticated = Boolean(user && sofeUser && sessionStatus === 'authenticated');

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      sofeUser,
      loading,
      isAuthenticated,
      sessionStatus,
      error,
      verificationPhone,
      confirmationResult,
      sendPhoneOtp,
      verifyPhoneOtp,
      resendPhoneOtp,
      clearPhoneAuth,
      signInWithGoogle,
      retrySession,
      signOut,
    }),
    [
      user,
      sofeUser,
      loading,
      isAuthenticated,
      sessionStatus,
      error,
      verificationPhone,
      confirmationResult,
      sendPhoneOtp,
      verifyPhoneOtp,
      resendPhoneOtp,
      clearPhoneAuth,
      signInWithGoogle,
      retrySession,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
