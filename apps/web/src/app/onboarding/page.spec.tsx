import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import OnboardingPage from './page';
import { useAuth } from '../../lib/auth-context';
import { apiClient, ApiClientError } from '../../lib/api-client';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(),
  usePathname: jest.fn(),
}));

jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: Record<string, unknown>) => <img {...props} alt={String(props.alt || '')} />,
}));

jest.mock('../../lib/auth-context', () => ({
  useAuth: jest.fn(),
}));

describe('OnboardingPage', () => {
  const replaceMock = jest.fn();
  const updateSofeUserMock = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    window.sessionStorage.clear();
    (useRouter as jest.Mock).mockReturnValue({ replace: replaceMock, push: jest.fn() });
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams());
    (usePathname as jest.Mock).mockReturnValue('/onboarding');

    jest.spyOn(apiClient, 'getQuotes').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getWords').mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('redirects completed learners away from onboarding immediately', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { uid: 'u1' },
      sofeUser: {
        firebaseUid: 'u1',
        name: 'Completed User',
        status: 'active',
        onboardingCompletedAt: '2026-11-01T00:00:00.000Z',
      },
      loading: false,
      isAuthenticated: true,
      isSuspended: false,
      sessionStatus: 'authenticated',
      error: null,
      updateSofeUser: updateSofeUserMock,
      retrySession: jest.fn(),
      signOut: jest.fn(),
    });

    render(<OnboardingPage />);

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/dashboard');
    });
    expect(screen.getByText(/onboarding is already complete/i)).toBeInTheDocument();
  });

  it('completes new-user onboarding flow via PATCH /me and redirects to /dashboard', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { uid: 'u-new', displayName: 'Priya Nair' },
      sofeUser: {
        firebaseUid: 'u-new',
        name: 'Aspiring Founder',
        status: 'active',
      },
      loading: false,
      isAuthenticated: true,
      isSuspended: false,
      sessionStatus: 'authenticated',
      error: null,
      updateSofeUser: updateSofeUserMock,
      retrySession: jest.fn(),
      signOut: jest.fn(),
    });

    const updatedUser = {
      firebaseUid: 'u-new',
      name: 'Priya Nair',
      headline: 'Founder at GridFlow',
      interests: ['Fundraising'],
      goals: ['Build a consistent daily founder learning habit'],
      onboardingCompletedAt: '2026-12-01T12:00:00.000Z',
    };
    const updateMeSpy = jest.spyOn(apiClient, 'updateMe').mockResolvedValue({ data: updatedUser });

    render(<OnboardingPage />);

    // Step 1: Identity
    expect(screen.getByPlaceholderText(/aarav mehta/i)).toHaveValue('Priya Nair');
    fireEvent.change(screen.getByPlaceholderText(/co-founder building/i), {
      target: { value: 'Founder at GridFlow' },
    });
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    // Step 2: Interests & Goals
    fireEvent.click(screen.getByRole('button', { name: 'Fundraising' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Build a consistent daily founder learning habit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    // Step 3: Submit
    fireEvent.click(screen.getByRole('button', { name: /complete setup & enter dashboard/i }));

    await waitFor(() => {
      expect(updateMeSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Priya Nair',
          headline: 'Founder at GridFlow',
          interests: ['Fundraising'],
          goals: ['Build a consistent daily founder learning habit'],
          onboardingCompletedAt: expect.any(String),
        }),
      );
    });

    expect(updateSofeUserMock).toHaveBeenCalledWith(updatedUser);
    expect(replaceMock).toHaveBeenCalledWith('/dashboard');
  });

  it('handles profile update failures without falsely completing onboarding', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { uid: 'u-fail', displayName: 'Kiran Rao' },
      sofeUser: {
        firebaseUid: 'u-fail',
        name: 'Kiran Rao',
        status: 'active',
        interests: ['Venture Strategy'],
        goals: ['Validate MVP with early paying customers'],
      },
      loading: false,
      isAuthenticated: true,
      isSuspended: false,
      sessionStatus: 'authenticated',
      error: null,
      updateSofeUser: updateSofeUserMock,
      retrySession: jest.fn(),
      signOut: jest.fn(),
    });

    jest.spyOn(apiClient, 'updateMe').mockRejectedValue(
      new ApiClientError({
        statusCode: 500,
        code: 'INTERNAL_ERROR',
        message: 'Backend validation failed on save',
      }),
    );

    render(<OnboardingPage />);

    fireEvent.click(screen.getByRole('button', { name: /continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /complete setup & enter dashboard/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Backend validation failed on save');
    });
    expect(updateSofeUserMock).not.toHaveBeenCalled();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('normalizes legacy cohort_only visibility and submits valid backend enum values', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { uid: 'u-vis', displayName: 'Meera Iyer' },
      sofeUser: {
        firebaseUid: 'u-vis',
        name: 'Meera Iyer',
        status: 'active',
        interests: ['Venture Strategy'],
        goals: ['Validate MVP with early paying customers'],
        settings: {
          reminderTime: '09:00',
          profileVisibility: 'cohort_only',
        },
      },
      loading: false,
      isAuthenticated: true,
      isSuspended: false,
      sessionStatus: 'authenticated',
      error: null,
      updateSofeUser: updateSofeUserMock,
      retrySession: jest.fn(),
      signOut: jest.fn(),
    });

    const updateMeSpy = jest.spyOn(apiClient, 'updateMe').mockResolvedValue({
      data: {
        firebaseUid: 'u-vis',
        name: 'Meera Iyer',
        status: 'active',
        onboardingCompletedAt: '2026-12-01T12:00:00.000Z',
      },
    });

    render(<OnboardingPage />);

    fireEvent.click(screen.getByRole('button', { name: /continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));
    const select = screen.getByLabelText(/profile visibility/i);
    expect(select).toHaveValue('followers');
    fireEvent.click(screen.getByRole('button', { name: /complete setup & enter dashboard/i }));

    await waitFor(() => {
      expect(updateMeSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          settings: expect.objectContaining({
            profileVisibility: 'followers',
          }),
        }),
      );
    });
  });
});
