import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MarketingHeader } from './MarketingHeader';
import { useAuth } from '../../lib/auth-context';

jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ fill: _fill, priority: _priority, ...props }: Record<string, unknown>) => (
    <img {...props} alt={String(props.alt || '')} />
  ),
}));

jest.mock('../../lib/auth-context', () => ({
  useAuth: jest.fn(),
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

function makeAuthState(overrides: Record<string, unknown> = {}) {
  return {
    user: null,
    sofeUser: null,
    loading: false,
    isAuthenticated: false,
    isNewUser: false,
    isSuspended: false,
    flags: null,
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
    signOut: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as ReturnType<typeof useAuth>;
}

describe('MarketingHeader navigation & auth entry points', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders desktop navigation links and Log In / Get Started CTAs when unauthenticated', () => {
    mockUseAuth.mockReturnValue(makeAuthState());
    render(<MarketingHeader />);

    expect(screen.getByRole('link', { name: 'About SOFE', hidden: true })).toHaveAttribute(
      'href',
      '#about',
    );
    expect(screen.getByRole('link', { name: 'Our Ecosystem', hidden: true })).toHaveAttribute(
      'href',
      '#ecosystem',
    );
    expect(screen.getByRole('link', { name: 'Courses', hidden: true })).toHaveAttribute(
      'href',
      '/courses',
    );
    expect(screen.getByRole('link', { name: 'Internships', hidden: true })).toHaveAttribute(
      'href',
      '#internships',
    );

    const loginBtn = screen.getByRole('button', { name: 'Log In', hidden: true });
    expect(loginBtn.closest('a')).toHaveAttribute('href', '/login');

    const getStartedBtn = screen.getByRole('button', { name: 'Get Started', hidden: true });
    expect(getStartedBtn.closest('a')).toHaveAttribute('href', '/login?next=%2Fdashboard');
  });

  it('toggles mobile navigation and closes after clicking a route or auth link', () => {
    mockUseAuth.mockReturnValue(makeAuthState());
    render(<MarketingHeader />);

    const toggleBtn = screen.getByRole('button', { name: 'Toggle Navigation Menu' });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');

    // Visible link inside the open mobile drawer
    const mobileCourseLink = screen.getByRole('link', { name: 'Courses' });
    expect(mobileCourseLink).toHaveAttribute('href', '/courses');
    expect(screen.getByRole('button', { name: 'Log In' }).closest('a')).toHaveAttribute(
      'href',
      '/login',
    );
    expect(screen.getByRole('button', { name: 'Get Started' }).closest('a')).toHaveAttribute(
      'href',
      '/login?next=%2Fdashboard',
    );

    fireEvent.click(mobileCourseLink);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
  });

  it('replaces Log In and Get Started with Open App and account menu when authenticated', () => {
    const signOutMock = jest.fn().mockResolvedValue(undefined);
    mockUseAuth.mockReturnValue(
      makeAuthState({
        isAuthenticated: true,
        sessionStatus: 'authenticated',
        sofeUser: {
          id: 'u1',
          firebaseUid: 'fb-1',
          name: 'Aarav Mehta',
          status: 'active',
          onboardingCompletedAt: '2026-11-01T00:00:00.000Z',
        },
        signOut: signOutMock,
      }),
    );

    render(<MarketingHeader />);

    expect(screen.queryByRole('button', { name: 'Log In', hidden: true })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Get Started', hidden: true }),
    ).not.toBeInTheDocument();

    const openAppBtn = screen.getByRole('button', { name: 'Open App', hidden: true });
    expect(openAppBtn.closest('a')).toHaveAttribute('href', '/dashboard');

    const menuTrigger = screen.getByRole('button', { name: 'Open account menu', hidden: true });
    expect(menuTrigger).toHaveTextContent('AM');
    expect(menuTrigger).toHaveTextContent('Aarav Mehta');

    fireEvent.click(menuTrigger);
    expect(screen.getByRole('menuitem', { name: 'Dashboard', hidden: true })).toHaveAttribute(
      'href',
      '/dashboard',
    );
    expect(screen.getByRole('menuitem', { name: 'Learner Profile', hidden: true })).toHaveAttribute(
      'href',
      '/profile',
    );

    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign Out', hidden: true }));
    expect(signOutMock).toHaveBeenCalledTimes(1);
  });

  it('routes incomplete onboarded authenticated users to /onboarding from Open App', () => {
    mockUseAuth.mockReturnValue(
      makeAuthState({
        isAuthenticated: true,
        sessionStatus: 'authenticated',
        sofeUser: {
          id: 'u2',
          firebaseUid: 'fb-2',
          name: 'New Founder',
          status: 'active',
        },
      }),
    );

    render(<MarketingHeader />);

    const openAppBtn = screen.getByRole('button', { name: 'Open App', hidden: true });
    expect(openAppBtn.closest('a')).toHaveAttribute('href', '/onboarding');
  });
});
