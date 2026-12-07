import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import DashboardPage from './page';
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
  default: ({ fill: _fill, ...props }: Record<string, unknown>) => (
    <img {...props} alt={String(props.alt || '')} />
  ),
}));

jest.mock('../../lib/auth-context', () => ({
  useAuth: jest.fn(),
}));

describe('DashboardPage (Real Backend Integration)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ replace: jest.fn(), push: jest.fn() });
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams());
    (usePathname as jest.Mock).mockReturnValue('/dashboard');

    (useAuth as jest.Mock).mockReturnValue({
      user: { uid: 'uid-real', displayName: 'Rohan Kapoor' },
      sofeUser: {
        firebaseUid: 'uid-real',
        name: 'Rohan Kapoor',
        headline: 'Building SupplyOS',
        location: 'Mumbai',
        status: 'active',
        onboardingCompletedAt: '2026-11-10T00:00:00.000Z',
        interests: ['GTM & Sales'],
        goals: ['Master seed fundraising and investor storytelling'],
      },
      loading: false,
      isAuthenticated: true,
      isSuspended: false,
      sessionStatus: 'authenticated',
      error: null,
      updateSofeUser: jest.fn(),
      retrySession: jest.fn(),
      signOut: jest.fn(),
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders loading skeletons before API calls settle', () => {
    const pending = new Promise<never>(() => {});
    jest.spyOn(apiClient, 'getMyStats').mockReturnValue(pending);
    jest.spyOn(apiClient, 'getDailyPlan').mockReturnValue(pending);
    jest.spyOn(apiClient, 'getVisionBoard').mockReturnValue(pending);
    jest.spyOn(apiClient, 'getHomeDashboard').mockReturnValue(pending);
    jest.spyOn(apiClient, 'getQuotes').mockReturnValue(pending);
    jest.spyOn(apiClient, 'getWords').mockReturnValue(pending);
    jest.spyOn(apiClient, 'getContinueLearning').mockReturnValue(pending);
    jest.spyOn(apiClient, 'getEnrollments').mockReturnValue(pending);
    jest.spyOn(apiClient, 'getCourses').mockReturnValue(pending);

    render(<DashboardPage />);

    expect(screen.getByLabelText(/loading learning statistics/i)).toBeInTheDocument();
  });

  it('renders real API stats, empty enrolled-course state, and updates daily task completion only after backend success', async () => {
    jest.spyOn(apiClient, 'getMyStats').mockResolvedValue({
      progressRing: { percent: 45, completedCourses: 1, totalCourses: 2, hoursWatched: 6.5 },
      learningTimeChart: [{ dateKey: '2026-12-01', minutes: 35, dayLabel: 'Tue' }],
      practiceStats: {
        currentStreak: 4,
        longestStreak: 9,
        quizzesCompleted: 3,
        avgScorePercent: 88,
        totalPoints: 240,
      },
      achievementsSummary: { totalCount: 10, unlockedCount: 2, latestUnlocked: [] },
    });

    jest.spyOn(apiClient, 'getDailyPlan').mockResolvedValue({
      data: {
        id: 'plan-1',
        userId: 'u1',
        dateKey: '2026-12-01',
        completedCount: 0,
        items: [
          {
            id: 'task-1',
            key: 'reflect',
            label: 'Daily Founder Reflection',
            done: false,
          },
        ],
      },
    });

    jest.spyOn(apiClient, 'getVisionBoard').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getHomeDashboard').mockResolvedValue({
      data: {
        greeting: 'Good afternoon, Rohan Kapoor.',
        user: { id: 'u1', name: 'Rohan Kapoor' },
        streak: { currentStreakDays: 26, points: 1420 },
        quote: { id: 'q1', text: 'Ship faster with clarity.', author: 'SOFE' },
        word: { id: 'w1', word: 'FOCUS', meaning: 'Ruthless prioritization.' },
        visionBoard: [],
        todayPlan: {
          id: 'plan-1',
          userId: 'u1',
          dateKey: '2026-12-01',
          items: [],
          completedCount: 0,
        },
        continueLearning: null,
        spotlightArticle: null,
      },
    });
    jest.spyOn(apiClient, 'getQuotes').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getWords').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getContinueLearning').mockResolvedValue({ data: null });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getCourses').mockResolvedValue({
      data: [],
      meta: { nextCursor: null, total: 0 },
    });

    const toggleSpy = jest.spyOn(apiClient, 'toggleDailyPlanTask').mockResolvedValue({
      data: {
        id: 'plan-1',
        userId: 'u1',
        dateKey: '2026-12-01',
        completedCount: 1,
        items: [
          {
            id: 'task-1',
            key: 'reflect',
            label: 'Daily Founder Reflection',
            done: true,
          },
        ],
      },
    });

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Good afternoon, Rohan Kapoor.')).toBeInTheDocument();
      expect(screen.getByText('6.5')).toBeInTheDocument();
      expect(screen.getByText('240')).toBeInTheDocument();
      expect(screen.getByText('No Active Course Enrollments')).toBeInTheDocument();
    });

    // Must never display backend /home hardcoded 26-day fallback or legacy 12-day mock
    expect(screen.queryByText(/26 days/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/12-Day Streak/i)).not.toBeInTheDocument();

    const checkbox = screen.getByRole('checkbox', { name: /daily founder reflection/i });
    expect(checkbox).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(checkbox);

    await waitFor(() => {
      expect(toggleSpy).toHaveBeenCalledWith('task-1', true, '2026-12-01');
      expect(screen.getByRole('checkbox', { name: /daily founder reflection/i })).toHaveAttribute(
        'aria-checked',
        'true',
      );
    });
  });

  it('does not invent metrics or mark daily tasks complete when API calls fail', async () => {
    jest.spyOn(apiClient, 'getMyStats').mockRejectedValue(
      new ApiClientError({
        statusCode: 500,
        code: 'STATS_ERR',
        message: 'Stats backend offline',
      }),
    );
    jest.spyOn(apiClient, 'getDailyPlan').mockResolvedValue({
      data: {
        id: 'plan-1',
        userId: 'u1',
        dateKey: '2026-12-01',
        completedCount: 0,
        items: [{ id: 'task-1', key: 'reflect', label: 'Daily Founder Reflection', done: false }],
      },
    });
    jest
      .spyOn(apiClient, 'toggleDailyPlanTask')
      .mockRejectedValue(
        new ApiClientError({ statusCode: 500, code: 'ERR', message: 'Failed to update task' }),
      );
    jest.spyOn(apiClient, 'getVisionBoard').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getHomeDashboard').mockRejectedValue(new Error('offline'));
    jest.spyOn(apiClient, 'getQuotes').mockRejectedValue(new Error('offline'));
    jest.spyOn(apiClient, 'getWords').mockRejectedValue(new Error('offline'));
    jest.spyOn(apiClient, 'getContinueLearning').mockResolvedValue({ data: null });
    jest
      .spyOn(apiClient, 'getEnrollments')
      .mockRejectedValue(
        new ApiClientError({ statusCode: 500, code: 'ERR', message: 'StrictPopulateError' }),
      );
    jest.spyOn(apiClient, 'getCourses').mockResolvedValue({
      data: [],
      meta: { nextCursor: null, total: 0 },
    });

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Unable to load learning statistics')).toBeInTheDocument();
      expect(screen.getByText('Unable to load enrolled courses')).toBeInTheDocument();
    });

    // Never show mock fallback metrics
    expect(screen.queryByText(/18\.5/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Aarav Mehta/)).not.toBeInTheDocument();

    const checkbox = screen.getByRole('checkbox', { name: /daily founder reflection/i });
    fireEvent.click(checkbox);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Failed to update task');
    });
    // Must stay unchecked after failed API toggle
    expect(screen.getByRole('checkbox', { name: /daily founder reflection/i })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  it('renders populated enrolled courses with instructorIds and resolves continue learning slug', async () => {
    jest.spyOn(apiClient, 'getMyStats').mockResolvedValue({
      progressRing: { percent: 50, completedCourses: 0, totalCourses: 1, hoursWatched: 2.0 },
      learningTimeChart: [],
      practiceStats: {
        currentStreak: 3,
        longestStreak: 3,
        quizzesCompleted: 1,
        avgScorePercent: 90,
        totalPoints: 100,
      },
      achievementsSummary: { totalCount: 5, unlockedCount: 1, latestUnlocked: [] },
    });
    jest.spyOn(apiClient, 'getDailyPlan').mockResolvedValue({
      data: { id: 'p1', userId: 'u1', dateKey: '2026-12-01', items: [], completedCount: 0 },
    });
    jest.spyOn(apiClient, 'getVisionBoard').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getHomeDashboard').mockResolvedValue({
      data: {
        greeting: 'Good afternoon, Rohan Kapoor.',
        user: { id: 'u1', name: 'Rohan Kapoor' },
        streak: { currentStreakDays: 3, points: 100 },
        quote: { id: 'q1', text: 'Clarity wins.', author: 'SOFE' },
        word: { id: 'w1', word: 'CLARITY', meaning: 'Sharp focus.' },
        visionBoard: [],
        todayPlan: { id: 'p1', userId: 'u1', dateKey: '2026-12-01', items: [], completedCount: 0 },
        continueLearning: null,
        spotlightArticle: null,
      },
    });
    jest.spyOn(apiClient, 'getQuotes').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getWords').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getContinueLearning').mockResolvedValue({
      data: {
        courseId: 'c-real-1',
        lesson: { id: 'les-real-9', title: 'Pricing Models That Compound' },
        progress: { percent: 50 },
      },
    });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({
      data: [
        {
          id: 'enr-1',
          status: 'active',
          courseId: {
            id: 'c-real-1',
            slug: 'unit-economics-mastery',
            title: 'Unit Economics Mastery',
            thumbnailUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd',
            level: 'intermediate',
            status: 'published',
            priceInr: 0,
            instructorIds: [{ id: 'inst-1', name: 'Ananya Rao', title: 'Operator' }],
            categoryId: { id: 'cat-1', name: 'Finance', slug: 'finance' },
            stats: { lessonCount: 10, durationSec: 3600 },
          },
          progress: {
            completedLessonCount: 5,
            percent: 50,
            lastLessonId: { id: 'les-real-9', title: 'Pricing Models That Compound' },
          },
        },
      ],
    });
    jest.spyOn(apiClient, 'getCourses').mockResolvedValue({
      data: [
        {
          id: 'c-catalog-2',
          slug: 'founder-sales-os',
          title: 'Founder Sales OS',
          thumbnailUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd',
          level: 'beginner',
          status: 'published',
          priceInr: 0,
          instructorIds: [{ id: 'inst-1', name: 'Ananya Rao', title: 'Operator' }],
          categoryId: { id: 'cat-2', name: 'GTM', slug: 'gtm' },
          stats: { lessonCount: 8, durationSec: 2400 },
        },
      ],
      meta: { nextCursor: null, total: 1 },
    });

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Pricing Models That Compound')).toBeInTheDocument();
      expect(screen.getAllByText('Unit Economics Mastery').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('50%').length).toBeGreaterThanOrEqual(2);
      expect(screen.getByText('Founder Sales OS')).toBeInTheDocument();
      expect(screen.getByText('Ananya Rao')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /resume lesson/i })).toHaveAttribute(
        'href',
        '/learn/unit-economics-mastery/les-real-9',
      );
    });
  });

  it('falls back to /home continueLearning when GET /courses/continue returns 404, while keeping 5xx errors visible', async () => {
    jest.spyOn(apiClient, 'getMyStats').mockResolvedValue({
      progressRing: { percent: 25, completedCourses: 0, totalCourses: 1, hoursWatched: 1 },
      learningTimeChart: [],
      practiceStats: {
        currentStreak: 1,
        longestStreak: 1,
        quizzesCompleted: 0,
        avgScorePercent: 0,
        totalPoints: 25,
      },
      achievementsSummary: { totalCount: 5, unlockedCount: 0, latestUnlocked: [] },
    });
    jest.spyOn(apiClient, 'getDailyPlan').mockResolvedValue({
      data: { id: 'p1', userId: 'u1', dateKey: '2026-12-01', items: [], completedCount: 0 },
    });
    jest.spyOn(apiClient, 'getVisionBoard').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getHomeDashboard').mockResolvedValue({
      data: {
        greeting: 'Good afternoon, Rohan Kapoor.',
        user: { id: 'u1', name: 'Rohan Kapoor' },
        streak: { currentStreakDays: 1, points: 25 },
        quote: { id: 'q1', text: 'Clarity wins.', author: 'SOFE' },
        word: { id: 'w1', word: 'CLARITY', meaning: 'Sharp focus.' },
        visionBoard: [],
        todayPlan: { id: 'p1', userId: 'u1', dateKey: '2026-12-01', items: [], completedCount: 0 },
        continueLearning: {
          courseId: 'c-real-1',
          lessonId: 'les-home-1',
          lessonTitle: 'Fallback Resume Lesson',
          percent: 40,
        },
        spotlightArticle: null,
      },
    });
    jest.spyOn(apiClient, 'getQuotes').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getWords').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getContinueLearning').mockRejectedValue(
      new ApiClientError({
        statusCode: 404,
        code: 'NOT_FOUND',
        message: 'Course not found or is not published',
      }),
    );
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({
      data: [
        {
          id: 'enr-1',
          status: 'active',
          courseId: {
            id: 'c-real-1',
            slug: 'unit-economics-mastery',
            title: 'Unit Economics Mastery',
            thumbnailUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd',
            level: 'intermediate',
            status: 'published',
            priceInr: 0,
            stats: { lessonCount: 10, durationSec: 3600 },
          },
          progress: { completedLessonCount: 4, percent: 40 },
        },
      ],
    });
    jest.spyOn(apiClient, 'getCourses').mockResolvedValue({
      data: [],
      meta: { nextCursor: null, total: 0 },
    });

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Fallback Resume Lesson')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /resume lesson/i })).toHaveAttribute(
        'href',
        '/learn/unit-economics-mastery/les-home-1',
      );
    });
    expect(screen.queryByText(/could not load resume session/i)).not.toBeInTheDocument();
  });

  it('allows suspended learners read-only dashboard access and disables write controls', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { uid: 'uid-susp', displayName: 'Rohan Kapoor' },
      sofeUser: {
        firebaseUid: 'uid-susp',
        name: 'Rohan Kapoor',
        status: 'suspended',
        onboardingCompletedAt: '2026-11-10T00:00:00.000Z',
      },
      loading: false,
      isAuthenticated: true,
      isSuspended: true,
      sessionStatus: 'suspended',
      error: 'Your SOFE account is suspended.',
      updateSofeUser: jest.fn(),
      retrySession: jest.fn(),
      signOut: jest.fn(),
    });

    jest.spyOn(apiClient, 'getMyStats').mockResolvedValue({
      progressRing: { percent: 25, completedCourses: 0, totalCourses: 1, hoursWatched: 1 },
      learningTimeChart: [],
      practiceStats: {
        currentStreak: 2,
        longestStreak: 5,
        quizzesCompleted: 1,
        avgScorePercent: 80,
        totalPoints: 120,
      },
      achievementsSummary: { totalCount: 5, unlockedCount: 1, latestUnlocked: [] },
    });
    const toggleSpy = jest.spyOn(apiClient, 'toggleDailyPlanTask');
    jest.spyOn(apiClient, 'getDailyPlan').mockResolvedValue({
      data: {
        id: 'plan-1',
        userId: 'u1',
        dateKey: '2026-12-01',
        completedCount: 0,
        items: [{ id: 'task-1', key: 'reflect', label: 'Daily Founder Reflection', done: false }],
      },
    });
    jest.spyOn(apiClient, 'getVisionBoard').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getHomeDashboard').mockResolvedValue({
      data: {
        greeting: 'Good afternoon, Rohan Kapoor.',
        user: { id: 'u1', name: 'Rohan Kapoor' },
        streak: { currentStreakDays: 2, points: 120 },
        quote: { id: 'q1', text: 'Clarity wins.', author: 'SOFE' },
        word: { id: 'w1', word: 'CLARITY', meaning: 'Sharp focus.' },
        visionBoard: [],
        todayPlan: {
          id: 'plan-1',
          userId: 'u1',
          dateKey: '2026-12-01',
          items: [],
          completedCount: 0,
        },
        continueLearning: null,
        spotlightArticle: null,
      },
    });
    jest.spyOn(apiClient, 'getQuotes').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getWords').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getContinueLearning').mockResolvedValue({ data: null });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getCourses').mockResolvedValue({
      data: [],
      meta: { nextCursor: null, total: 0 },
    });

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Good afternoon, Rohan Kapoor.')).toBeInTheDocument();
      expect(screen.getByText('120')).toBeInTheDocument();
    });

    expect(
      screen.getByRole('status', { name: /suspended account read-only notice/i }),
    ).toBeInTheDocument();
    const taskCheckbox = screen.getByRole('checkbox', { name: /daily founder reflection/i });
    expect(taskCheckbox).toBeDisabled();
    fireEvent.click(taskCheckbox);
    expect(toggleSpy).not.toHaveBeenCalled();

    expect(screen.getByRole('button', { name: /read-only mode/i })).toBeDisabled();
  });

  it('falls back cleanly when enrollment lastLessonId is missing or unpublished using continueData or course detail route', async () => {
    jest.spyOn(apiClient, 'getMyStats').mockResolvedValue({
      progressRing: { percent: 50, completedCourses: 0, totalCourses: 2, hoursWatched: 2 },
      learningTimeChart: [],
      practiceStats: {
        currentStreak: 1,
        longestStreak: 2,
        quizzesCompleted: 0,
        avgScorePercent: 0,
        totalPoints: 50,
      },
      achievementsSummary: { totalCount: 5, unlockedCount: 0, latestUnlocked: [] },
    });
    jest.spyOn(apiClient, 'getDailyPlan').mockResolvedValue({
      data: { id: 'p1', userId: 'u1', dateKey: '2026-12-02', completedCount: 0, items: [] },
    });
    jest.spyOn(apiClient, 'getVisionBoard').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getHomeDashboard').mockResolvedValue({
      data: {
        greeting: 'Welcome, Rohan.',
        user: { id: 'u1', name: 'Rohan Kapoor' },
        streak: { currentStreakDays: 1, points: 50 },
        quote: { id: 'q1', text: 'Ship.', author: 'SOFE' },
        word: { id: 'w1', word: 'FOCUS', meaning: 'Focus.' },
        visionBoard: [],
        todayPlan: { id: 'p1', userId: 'u1', dateKey: '2026-12-02', items: [], completedCount: 0 },
        continueLearning: null,
        spotlightArticle: null,
      },
    });
    jest.spyOn(apiClient, 'getQuotes').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getWords').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'getContinueLearning').mockResolvedValue({
      data: {
        courseId: 'c-fallback-1',
        lesson: { id: 'les-valid-next', title: 'Next Valid Session', durationSec: 300 },
        progress: { percent: 40 },
      },
    });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({
      data: [
        {
          _id: 'enr-1',
          status: 'active',
          courseId: {
            id: 'c-fallback-1',
            slug: 'seed-mastery',
            title: 'Seed Mastery',
            thumbnailUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
            level: 'beginner',
            status: 'published',
            priceInr: 0,
          },
          progress: {
            completedLessonCount: 1,
            percent: 40,
            lastLessonId: {
              id: 'les-draft-gone',
              title: 'Draft Lesson',
              status: 'draft',
            } as unknown as string,
          },
        },
        {
          _id: 'enr-2',
          status: 'active',
          courseId: {
            id: 'c-no-lesson',
            slug: 'gtm-scale',
            title: 'GTM Scale',
            thumbnailUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
            level: 'intermediate',
            status: 'published',
            priceInr: 0,
          },
          progress: {
            completedLessonCount: 0,
            percent: 0,
          },
        },
      ],
    });
    jest.spyOn(apiClient, 'getCourses').mockResolvedValue({
      data: [],
      meta: { nextCursor: null, total: 0 },
    });

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Next Valid Session')).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /^resume lesson$/i })).toHaveAttribute(
      'href',
      '/learn/seed-mastery/les-valid-next',
    );
    expect(screen.getByRole('link', { name: /continue course/i })).toHaveAttribute(
      'href',
      '/learn/seed-mastery/les-valid-next',
    );
    expect(screen.getByRole('link', { name: /open course/i })).toHaveAttribute(
      'href',
      '/courses/gtm-scale',
    );
  });
});
