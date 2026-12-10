import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import MarketingLandingPage from './page';
import { useAuth } from '../lib/auth-context';
import { FOUNDER_CIRCLE_URL, INTERNSHIP_FORM_URL } from '../config/site-config';

jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ fill: _fill, priority: _priority, ...props }: Record<string, unknown>) => (
    <img {...props} alt={String(props.alt || '')} />
  ),
}));

jest.mock('../lib/auth-context', () => ({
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

describe('MarketingLandingPage restored learner access & preserved marketing CTAs', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('connects unauthenticated hero, ecosystem, and final CTAs to /login and /courses while keeping Internship & Founder Circle links', () => {
    mockUseAuth.mockReturnValue(makeAuthState());
    const { container } = render(<MarketingLandingPage />);

    const startLearning = screen.getByRole('button', { name: 'Start Learning' });
    expect(startLearning.closest('a')).toHaveAttribute('href', '/login?next=%2Fdashboard');

    const exploreButtons = screen.getAllByRole('button', { name: 'Explore Courses' });
    expect(exploreButtons.length).toBeGreaterThanOrEqual(2);
    exploreButtons.forEach((btn) => {
      expect(btn.closest('a')).toHaveAttribute('href', '/courses');
    });

    const openOsBtn = screen.getByRole('button', { name: 'Open Learner OS' });
    expect(openOsBtn.closest('a')).toHaveAttribute('href', '/login?next=%2Fdashboard');

    // Switching Ecosystem tab updates learner CTA destination
    fireEvent.click(screen.getByRole('button', { name: /Practise/i }));
    const openQuizzesBtn = screen.getByRole('button', { name: 'Open Quizzes' });
    expect(openQuizzesBtn.closest('a')).toHaveAttribute('href', '/quizzes');

    const hrefs = Array.from(container.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toContain(INTERNSHIP_FORM_URL);
    expect(hrefs).toContain(FOUNDER_CIRCLE_URL);
    expect(hrefs).toContain('/privacy');
    expect(hrefs).toContain('/terms');
    expect(hrefs).toContain('/contact');
    expect(hrefs).not.toContain('/signup');
  });

  it('routes authenticated onboarded learners directly to /dashboard from Start Learning and Open Dashboard', () => {
    mockUseAuth.mockReturnValue(
      makeAuthState({
        isAuthenticated: true,
        sessionStatus: 'authenticated',
        sofeUser: {
          id: 'u1',
          firebaseUid: 'fb-1',
          name: 'Priya Sharma',
          status: 'active',
          onboardingCompletedAt: '2026-11-10T00:00:00.000Z',
        },
      }),
    );

    render(<MarketingLandingPage />);

    const startLearning = screen.getByRole('button', { name: 'Start Learning' });
    expect(startLearning.closest('a')).toHaveAttribute('href', '/dashboard');

    const openDashboard = screen.getByRole('button', { name: 'Open Dashboard' });
    expect(openDashboard.closest('a')).toHaveAttribute('href', '/dashboard');

    const openOsBtn = screen.getByRole('button', { name: 'Open Learner OS' });
    expect(openOsBtn.closest('a')).toHaveAttribute('href', '/dashboard');
  });
});
