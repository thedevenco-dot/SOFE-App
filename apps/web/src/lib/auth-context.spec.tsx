import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from './auth-context';
import { apiClient } from './api-client';
import { onAuthStateChanged, signOut as firebaseSignOut, type User } from 'firebase/auth';

jest.mock('./firebase', () => ({
  auth: { currentUser: null },
  getGoogleAuthProvider: jest.fn(() => ({})),
}));

jest.mock('firebase/auth', () => ({
  onAuthStateChanged: jest.fn(),
  signInWithPopup: jest.fn(),
  signInWithPhoneNumber: jest.fn(),
  RecaptchaVerifier: jest.fn(),
  signOut: jest.fn(),
}));

function TestConsumer() {
  const { isAuthenticated, isSuspended, isNewUser, flags, sessionStatus, sofeUser, signOut } =
    useAuth();

  return (
    <div>
      <span data-testid="status">{sessionStatus}</span>
      <span data-testid="authed">{String(isAuthenticated)}</span>
      <span data-testid="suspended">{String(isSuspended)}</span>
      <span data-testid="new-user">{String(isNewUser)}</span>
      <span data-testid="flags">{flags ? JSON.stringify(flags) : 'null'}</span>
      <span data-testid="user-name">{sofeUser?.name || 'none'}</span>
      <button type="button" onClick={() => void signOut()}>
        Sign Out
      </button>
    </div>
  );
}

describe('AuthProvider session lifecycle', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    apiClient.setTokenProvider(null);
    apiClient.clearInFlightCache();
  });

  it('syncs backend session once on auth state event, preserves isNewUser & flags, and calls backend logout on signOut', async () => {
    let authCallback!: (u: User | null) => Promise<void>;
    (onAuthStateChanged as jest.Mock).mockImplementation((_auth, cb) => {
      authCallback = cb;
      return jest.fn();
    });

    const mockFirebaseUser = {
      uid: 'fb-uid-1',
      getIdToken: jest.fn().mockResolvedValue('mock-id-token'),
    } as unknown as User;

    const { auth } = jest.requireMock('./firebase') as { auth: { currentUser: User | null } };
    auth.currentUser = mockFirebaseUser;

    const createSessionSpy = jest.spyOn(apiClient, 'createSession').mockResolvedValue({
      data: {
        user: {
          firebaseUid: 'fb-uid-1',
          name: 'Ada Lovelace',
          status: 'active',
        },
        isNewUser: true,
        flags: { networkEnabled: false, certificatesEnabled: true },
      },
    });
    const logoutSpy = jest.spyOn(apiClient, 'logout').mockResolvedValue({
      data: { success: true },
    });
    (firebaseSignOut as jest.Mock).mockResolvedValue(undefined);

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    // Fire repeated auth state change events concurrently for same UID
    await act(async () => {
      await Promise.all([authCallback(mockFirebaseUser), authCallback(mockFirebaseUser)]);
    });

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
    });

    expect(createSessionSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('authed')).toHaveTextContent('true');
    expect(screen.getByTestId('new-user')).toHaveTextContent('true');
    expect(screen.getByTestId('user-name')).toHaveTextContent('Ada Lovelace');
    expect(screen.getByTestId('flags')).toHaveTextContent(
      '{"networkEnabled":false,"certificatesEnabled":true}',
    );

    await act(async () => {
      screen.getByText('Sign Out').click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('idle');
    });

    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(firebaseSignOut).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('authed')).toHaveTextContent('false');
    expect(screen.getByTestId('user-name')).toHaveTextContent('none');
    expect(screen.getByTestId('new-user')).toHaveTextContent('false');
    expect(screen.getByTestId('flags')).toHaveTextContent('null');
  });

  it('marks suspended session when backend returns user.status === suspended', async () => {
    let authCallback!: (u: User | null) => Promise<void>;
    (onAuthStateChanged as jest.Mock).mockImplementation((_auth, cb) => {
      authCallback = cb;
      return jest.fn();
    });

    const mockFirebaseUser = {
      uid: 'fb-uid-2',
      getIdToken: jest.fn().mockResolvedValue('mock-id-token'),
    } as unknown as User;

    jest.spyOn(apiClient, 'createSession').mockResolvedValue({
      data: {
        user: {
          firebaseUid: 'fb-uid-2',
          name: 'Suspended User',
          status: 'suspended',
        },
        isNewUser: false,
        flags: { networkEnabled: false, certificatesEnabled: false },
      },
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    await act(async () => {
      await authCallback(mockFirebaseUser);
    });

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('suspended');
    });

    expect(screen.getByTestId('suspended')).toHaveTextContent('true');
    expect(screen.getByTestId('authed')).toHaveTextContent('true');
  });
});
