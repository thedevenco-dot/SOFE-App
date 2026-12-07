import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import QuizzesPage from './page';
import { useAuth } from '../../lib/auth-context';
import { apiClient, ApiClientError } from '../../lib/api-client';

jest.mock('../../lib/auth-context', () => ({
  useAuth: jest.fn(),
}));

describe('QuizzesPage (/quizzes)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('prompts unauthenticated visitors to sign in without rendering fake mock quizzes', () => {
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: false,
      loading: false,
      isSuspended: false,
      sofeUser: null,
    });

    render(<QuizzesPage />);

    expect(screen.getByText(/Sign in to access Daily Diagnostic Quizzes/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sign in to Continue/i })).toHaveAttribute(
      'href',
      '/login?next=%2Fquizzes',
    );
    expect(screen.getByRole('link', { name: /Browse Courses/i })).toHaveAttribute(
      'href',
      '/courses',
    );
  });

  it('shows API error state with retry without substituting mock quizzes', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: true,
      loading: false,
      isSuspended: false,
      sofeUser: { timezone: 'UTC' },
    });

    const spyToday = jest
      .spyOn(apiClient, 'getPracticeToday')
      .mockRejectedValueOnce(
        new ApiClientError({ statusCode: 500, code: 'INTERNAL', message: 'Backend offline' }),
      );
    jest.spyOn(apiClient, 'getPracticeHistory').mockResolvedValueOnce([]);

    render(<QuizzesPage />);

    await waitFor(() => {
      expect(screen.getByText(/Unable to load assessments/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Backend offline/i)).toBeInTheDocument();
    expect(spyToday).toHaveBeenCalledTimes(1);
  });

  it('renders clean empty state when no standalone daily quiz is scheduled', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: true,
      loading: false,
      isSuspended: false,
      sofeUser: { timezone: 'UTC' },
    });

    jest.spyOn(apiClient, 'getPracticeToday').mockResolvedValueOnce({
      dateKey: '2026-12-03',
      schedule: {
        id: 'sch-1',
        userId: 'u-1',
        dateKey: '2026-12-03',
        slots: [],
        completedCount: 0,
        totalCount: 0,
      },
      streak: { current: 2, longest: 4, isActiveToday: true },
      quickQuiz: null,
    });
    jest.spyOn(apiClient, 'getPracticeHistory').mockResolvedValueOnce([]);

    render(<QuizzesPage />);

    await waitFor(() => {
      expect(screen.getByText(/No Standalone Daily Quiz Scheduled/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /Explore Course Quizzes/i })).toHaveAttribute(
      'href',
      '/courses',
    );
  });

  it('submits today quick quiz answers to backend grading API and displays result', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: true,
      loading: false,
      isSuspended: false,
      sofeUser: { timezone: 'UTC' },
    });

    jest.spyOn(apiClient, 'getPracticeToday').mockResolvedValueOnce({
      dateKey: '2026-12-03',
      schedule: {
        id: 'sch-1',
        userId: 'u-1',
        dateKey: '2026-12-03',
        slots: [],
        completedCount: 0,
        totalCount: 4,
      },
      streak: { current: 3, longest: 5, isActiveToday: false },
      quickQuiz: {
        id: 'qq-101',
        title: 'Unit Economics Rapid Check',
        kind: 'quick_quiz',
        passingScorePercent: 80,
        questionCount: 1,
        questions: [
          {
            id: 'q1',
            text: 'Which metric measures payback speed?',
            type: 'single',
            options: [
              { id: 'o1', text: 'CAC Payback Period' },
              { id: 'o2', text: 'Vanity Impressions' },
            ],
          },
        ],
      },
    });
    jest
      .spyOn(apiClient, 'getPracticeHistory')
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: 'att-1',
          quizId: 'qq-101',
          quizTitle: 'Unit Economics Rapid Check',
          quizKind: 'quick_quiz',
          score: 100,
          passed: true,
          pointsAwarded: 50,
          completedAt: '2026-12-03T09:00:00.000Z',
        },
      ]);

    const submitSpy = jest.spyOn(apiClient, 'submitQuiz').mockResolvedValueOnce({
      attemptId: 'att-1',
      quizId: 'qq-101',
      quizTitle: 'Unit Economics Rapid Check',
      score: 100,
      passed: true,
      passingScorePercent: 80,
      pointsAwarded: 50,
      totalQuestions: 1,
      correctQuestions: 1,
      questionsResult: [
        {
          questionId: 'q1',
          type: 'single',
          questionText: 'Which metric measures payback speed?',
          selectedOptionIds: ['o1'],
          correctOptionIds: ['o1'],
          isCorrect: true,
          explanation: 'CAC Payback measures how quickly acquisition cost is recovered.',
        },
      ],
      completedAt: '2026-12-03T09:00:00.000Z',
    });

    render(<QuizzesPage />);

    await waitFor(() => {
      expect(screen.getByText(/Unit Economics Rapid Check/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText(/CAC Payback Period/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Assessment/i }));

    await waitFor(() => {
      expect(screen.getByText(/Assessment Passed — 100%/i)).toBeInTheDocument();
    });

    expect(submitSpy).toHaveBeenCalledWith(
      'qq-101',
      { answers: [{ questionId: 'q1', selectedOptionIds: ['o1'] }] },
      'UTC',
    );
    expect(screen.getByText(/\+50 points awarded/i)).toBeInTheDocument();
  });

  it('disables quiz submission and displays read-only alert for suspended accounts', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: true,
      loading: false,
      isSuspended: true,
      sofeUser: { timezone: 'UTC', status: 'suspended' },
    });

    jest.spyOn(apiClient, 'getPracticeToday').mockResolvedValueOnce({
      dateKey: '2026-12-03',
      schedule: {
        id: 'sch-1',
        userId: 'u-1',
        dateKey: '2026-12-03',
        slots: [],
        completedCount: 0,
        totalCount: 0,
      },
      streak: { current: 1, longest: 1, isActiveToday: false },
      quickQuiz: {
        id: 'qq-101',
        title: 'Unit Economics Rapid Check',
        kind: 'quick_quiz',
        passingScorePercent: 80,
        questionCount: 1,
        questions: [
          {
            id: 'q1',
            text: 'Sample question?',
            type: 'single',
            options: [{ id: 'o1', text: 'Option A' }],
          },
        ],
      },
    });
    jest.spyOn(apiClient, 'getPracticeHistory').mockResolvedValueOnce([]);

    render(<QuizzesPage />);

    await waitFor(() => {
      expect(screen.getByText(/Account Suspended \(Read-Only\)/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Submit Assessment/i })).toBeDisabled();
  });
});
