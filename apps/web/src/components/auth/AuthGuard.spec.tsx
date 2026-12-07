import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthGuard } from './AuthGuard';
import { useAuth, type AuthContextType } from '../../lib/auth-context';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  usePathname: jest.fn(),
  useSearchParams: jest.fn(),
}));

jest.mock('../../lib/auth-context', () => ({
  useAuth: jest.fn(),
}));

function buildAuthState(overrides: Partial<AuthContextType> = {}): AuthContextType {
  return {
    user: null,
    sofeUser: null,
    isNewUser: false,
    flags: null,
    loading: false,
    isAuthenticated: false,
    isSuspended: false,
    sessionStatus: 'idle',
    error: null,
    verificationPhone: null,
    confirmationResult: null,
    sendPhoneOtp: jest.fn(),
    verifyPhoneOtp: jest.fn(),
    resendPhoneOtp: jest.fn(),
    clearPhoneAuth: jest.fn(),
    signInWithGoogle: jest.fn(),
    updateSofeUser: jest.fn(),
    refreshProfile: jest.fn(),
    retrySession: jest.fn(),
    signOut: jest.fn(),
    ...overrides,
  };
}

describe('AuthGuard', () => {
  const replaceMock = jest.fn();

  beforeEach(() => {
    replaceMock.mockReset();
    (useRouter as jest.Mock).mockReturnValue({ replace: replaceMock, push: jest.fn() });
    (usePathname as jest.Mock).mockReturnValue('/dashboard');
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams('tab=overview'));
  });

  it('7. redirects unauthenticated users to /login with the encoded return path and hides protected children', async () => {
    (useAuth as jest.Mock).mockReturnValue(
      buildAuthState({
        loading: false,
        isAuthenticated: false,
        sessionStatus: 'idle',
      }),
    );

    render(
      <AuthGuard>
        <div>Secret Learner Workspace</div>
      </AuthGuard>,
    );

    expect(screen.queryByText('Secret Learner Workspace')).not.toBeInTheDocument();

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/login?next=%2Fdashboard%3Ftab%3Doverview');
    });
  });

  it('8. shows loading state while checking auth and never flashes protected content or redirects prematurely', () => {
    (useAuth as jest.Mock).mockReturnValue(
      buildAuthState({
        loading: true,
        isAuthenticated: false,
        sessionStatus: 'initializing',
      }),
    );

    render(
      <AuthGuard>
        <div>Secret Learner Workspace</div>
      </AuthGuard>,
    );

    expect(screen.getByRole('status')).toHaveTextContent(/verifying sofe session/i);
    expect(screen.queryByText('Secret Learner Workspace')).not.toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('allows suspended users read-only access to protected learner pages and displays read-only banner', () => {
    (useAuth as jest.Mock).mockReturnValue(
      buildAuthState({
        loading: false,
        isAuthenticated: true,
        isSuspended: true,
        sessionStatus: 'suspended',
        error: 'Account suspended due to policy violation.',
        sofeUser: {
          firebaseUid: 'fb-susp',
          name: 'Suspended User',
          status: 'suspended',
        },
      }),
    );

    render(
      <AuthGuard>
        <div>Secret Learner Workspace</div>
      </AuthGuard>,
    );

    expect(
      screen.getByRole('status', { name: /suspended account read-only notice/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Read-Only Mode')).toBeInTheDocument();
    expect(screen.getByText('Account suspended due to policy violation.')).toBeInTheDocument();
    expect(screen.getByText('Secret Learner Workspace')).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('blocks onboarding write wizard for suspended accounts and links back to read-only dashboard', () => {
    (usePathname as jest.Mock).mockReturnValue('/onboarding');
    (useAuth as jest.Mock).mockReturnValue(
      buildAuthState({
        loading: false,
        isAuthenticated: true,
        isSuspended: true,
        sessionStatus: 'suspended',
        sofeUser: {
          firebaseUid: 'fb-susp',
          name: 'Suspended User',
          status: 'suspended',
        },
      }),
    );

    render(
      <AuthGuard requireOnboarding={false}>
        <div>Onboarding Form</div>
      </AuthGuard>,
    );

    expect(screen.getByText('Account Suspended — Onboarding Unavailable')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open read-only dashboard/i })).toHaveAttribute(
      'href',
      '/dashboard',
    );
    expect(screen.queryByText('Onboarding Form')).not.toBeInTheDocument();
  });

  it('renders protected children when authenticated and active', () => {
    (useAuth as jest.Mock).mockReturnValue(
      buildAuthState({
        loading: false,
        isAuthenticated: true,
        isSuspended: false,
        sessionStatus: 'authenticated',
      }),
    );

    render(
      <AuthGuard>
        <div>Secret Learner Workspace</div>
      </AuthGuard>,
    );

    expect(screen.getByText('Secret Learner Workspace')).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('redirects authenticated learners without onboardingCompletedAt to /onboarding', async () => {
    (useAuth as jest.Mock).mockReturnValue(
      buildAuthState({
        loading: false,
        isAuthenticated: true,
        isSuspended: false,
        sessionStatus: 'authenticated',
        sofeUser: {
          firebaseUid: 'fb-new',
          name: 'Aspiring Founder',
          status: 'active',
        },
      }),
    );

    render(
      <AuthGuard>
        <div>Secret Learner Workspace</div>
      </AuthGuard>,
    );

    expect(screen.queryByText('Secret Learner Workspace')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/onboarding?next=%2Fdashboard%3Ftab%3Doverview');
    });
  });

  it('allows authenticated learners who completed onboarding to bypass /onboarding', () => {
    (useAuth as jest.Mock).mockReturnValue(
      buildAuthState({
        loading: false,
        isAuthenticated: true,
        isSuspended: false,
        sessionStatus: 'authenticated',
        sofeUser: {
          firebaseUid: 'fb-existing',
          name: 'Verified Founder',
          status: 'active',
          onboardingCompletedAt: '2026-10-01T10:00:00.000Z',
        },
      }),
    );

    render(
      <AuthGuard>
        <div>Secret Learner Workspace</div>
      </AuthGuard>,
    );

    expect(screen.getByText('Secret Learner Workspace')).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });
});
