import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ClassroomPage from './page';
import {
  apiClient,
  ApiClientError,
  type ApiCourse,
  type ApiLessonDetailResponse,
} from '../../../../lib/api-client';
import { useAuth } from '../../../../lib/auth-context';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';

jest.mock('next/navigation', () => ({
  useParams: jest.fn(),
  useRouter: jest.fn(),
  usePathname: jest.fn(),
  useSearchParams: jest.fn(),
}));

jest.mock('../../../../lib/auth-context', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../../../../components/learn/LessonVideoPlayer', () => ({
  LessonVideoPlayer: ({ lessonId, playbackId }: { lessonId: string; playbackId?: string }) => (
    <div data-testid="mocked-video-player" data-lesson-id={lessonId} data-playback-id={playbackId}>
      Real Video Player Mounted
    </div>
  ),
}));

const sampleCourse: ApiCourse = {
  id: 'course-1',
  _id: 'course-1',
  slug: 'seed-mastery',
  title: 'Seed Fundraising Mastery',
  thumbnailUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
  level: 'beginner',
  status: 'published',
  priceInr: 0,
  modules: [
    {
      id: 'mod-1',
      title: 'Module 1: Discovery',
      order: 1,
      lessons: [
        {
          id: 'les-preview-read',
          title: 'Lesson 1: Pitch Narrative',
          type: 'reading',
          durationSec: 300,
          order: 1,
          isFreePreview: true,
          isRequired: true,
        },
        {
          id: 'les-vid-2',
          title: 'Lesson 2: Video Masterclass',
          type: 'video',
          durationSec: 600,
          order: 2,
          isFreePreview: false,
          isRequired: true,
        },
      ],
    },
  ],
};

function mockActiveAuth(overrides: Record<string, unknown> = {}) {
  (useAuth as jest.Mock).mockReturnValue({
    user: { uid: 'u1' },
    sofeUser: {
      firebaseUid: 'u1',
      name: 'Asha',
      status: 'active',
      onboardingCompletedAt: '2026-11-01T00:00:00.000Z',
    },
    loading: false,
    isAuthenticated: true,
    isSuspended: false,
    sessionStatus: 'authenticated',
    error: null,
    updateSofeUser: jest.fn(),
    retrySession: jest.fn(),
    signOut: jest.fn(),
    ...overrides,
  });
}

describe('ClassroomPage /learn/[courseSlug]/[lessonId] (Phase 3.4)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ replace: jest.fn(), push: jest.fn() });
    (usePathname as jest.Mock).mockReturnValue('/learn/seed-mastery/les-preview-read');
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams());
    (useParams as jest.Mock).mockReturnValue({
      courseSlug: 'seed-mastery',
      lessonId: 'les-preview-read',
    });
    mockActiveAuth();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('loads real reading lesson, sanitizes HTML via SafeHtml, preserves preview boundaries, and omits legacy mocks', async () => {
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleCourse });
    const getCurriculumSpy = jest.spyOn(apiClient, 'getCourseCurriculum');
    const readingDetail: ApiLessonDetailResponse = {
      lesson: {
        _id: 'les-preview-read',
        courseId: 'course-1',
        moduleId: 'mod-1',
        order: 1,
        title: 'Lesson 1: Pitch Narrative',
        type: 'reading',
        isFreePreview: true,
        isRequired: true,
        status: 'published',
        durationSec: 300,
        reading: {
          bodyHtml: '<p>Real backend body</p><script>window.evil=true</script>',
        },
        resource: {
          resources: [
            {
              title: 'Lesson Deck',
              url: 'https://example.com/deck.pdf',
              kind: 'pdf',
            },
          ],
        },
      },
      progress: null,
    };
    jest.spyOn(apiClient, 'getLesson').mockResolvedValue({ data: readingDetail });
    // Unenrolled user previewing -> 403 on course-wide resources handled gracefully
    jest.spyOn(apiClient, 'getCourseResources').mockRejectedValue(
      new ApiClientError({
        statusCode: 403,
        code: 'ENROLLMENT_REQUIRED',
        message: 'Enrollment required',
      }),
    );
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({ data: [] });

    const { container } = render(<ClassroomPage />);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Lesson 1: Pitch Narrative' }),
      ).toBeInTheDocument();
    });

    expect(screen.getByText('Real backend body')).toBeInTheDocument();
    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByRole('link', { name: /lesson deck/i })).toHaveAttribute(
      'href',
      'https://example.com/deck.pdf',
    );
    expect(screen.getByText('Free Preview')).toBeInTheDocument();
    expect(screen.getByText('Not Started')).toBeInTheDocument();

    // Preview learners must NOT call the enrollment-protected curriculum endpoint
    expect(getCurriculumSpy).not.toHaveBeenCalled();

    // Locked lesson in syllabus panel and navigation must NOT be linked for unenrolled preview learner
    expect(
      screen.queryByRole('link', { name: /lesson 2: video masterclass/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/requires enrollment/i)).toBeInTheDocument();

    // Must never render legacy mock content or takeaways
    expect(screen.queryByText(/core takeaways for founders/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/hamilton helmer/i)).not.toBeInTheDocument();
  });

  it('mounts real video player and lists course resources filtered cleanly for enrolled learner', async () => {
    (useParams as jest.Mock).mockReturnValue({
      courseSlug: 'seed-mastery',
      lessonId: 'les-vid-2',
    });
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleCourse });
    jest.spyOn(apiClient, 'getLesson').mockResolvedValue({
      data: {
        lesson: {
          _id: 'les-vid-2',
          courseId: 'course-1',
          moduleId: 'mod-1',
          order: 2,
          title: 'Lesson 2: Video Masterclass',
          type: 'video',
          isFreePreview: false,
          isRequired: true,
          status: 'published',
          durationSec: 600,
          video: { mux: { playbackId: 'mux-real-id', status: 'ready' } },
        },
        progress: null,
      },
    });
    jest.spyOn(apiClient, 'getCourseResources').mockResolvedValue({
      data: {
        courseId: 'course-1',
        resources: [
          {
            lessonId: 'les-vid-2',
            lessonTitle: 'Lesson 2: Video Masterclass',
            title: 'Financial Model Sheet',
            url: 'https://example.com/model.xlsx',
            kind: 'file',
          },
          {
            lessonId: 'les-preview-read',
            lessonTitle: 'Lesson 1: Pitch Narrative',
            title: 'Other Lesson Guide',
            url: 'https://example.com/guide.pdf',
            kind: 'pdf',
          },
        ],
      },
    });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({
      data: [
        {
          _id: 'enr-1',
          courseId: { ...sampleCourse },
          status: 'active',
          progress: { completedLessonCount: 0, percent: 0 },
        },
      ],
    });

    jest.spyOn(apiClient, 'getCourseCurriculum').mockResolvedValue({
      data: {
        courseId: 'course-1',
        courseTitle: 'Seed Fundraising Mastery',
        modules: [
          {
            id: 'mod-1',
            title: 'Module 1: Discovery',
            order: 1,
            lessons: [
              {
                id: 'les-preview-read',
                title: 'Lesson 1: Pitch Narrative',
                type: 'reading',
                durationSec: 300,
                order: 1,
                isFreePreview: true,
                isRequired: true,
                status: 'completed',
                watchedSec: 0,
                percent: 100,
              },
              {
                id: 'les-vid-2',
                title: 'Lesson 2: Video Masterclass',
                type: 'video',
                durationSec: 600,
                order: 2,
                isFreePreview: false,
                isRequired: true,
                status: 'not_started',
                watchedSec: 0,
                percent: 0,
              },
            ],
          },
        ],
      },
    });

    render(<ClassroomPage />);

    await waitFor(() => {
      expect(screen.getByTestId('mocked-video-player')).toHaveAttribute(
        'data-playback-id',
        'mux-real-id',
      );
    });
    expect(screen.getByText('Attached to This Lesson')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /financial model sheet/i })).toBeInTheDocument();
    expect(screen.getByText('Additional Course Resources')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /other lesson guide/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /previous lesson/i })).toHaveAttribute(
      'href',
      '/learn/seed-mastery/les-preview-read',
    );
  });

  it('rejects rendering if fetched lesson belongs to a different course', async () => {
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleCourse });
    jest.spyOn(apiClient, 'getLesson').mockResolvedValue({
      data: {
        lesson: {
          _id: 'les-preview-read',
          courseId: 'different-course-999',
          moduleId: 'mod-x',
          order: 1,
          title: 'Wrong Course Lesson',
          type: 'reading',
          isFreePreview: true,
          isRequired: true,
          status: 'published',
        },
        progress: null,
      },
    });

    render(<ClassroomPage />);

    await waitFor(() => {
      expect(screen.getByText('Lesson Does Not Belong to Course')).toBeInTheDocument();
    });
    expect(screen.queryByText('Wrong Course Lesson')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /return to course syllabus/i })).toHaveAttribute(
      'href',
      '/courses/seed-mastery',
    );
  });

  it('renders Enrollment Required lock state cleanly on 403 ENROLLMENT_REQUIRED', async () => {
    (useParams as jest.Mock).mockReturnValue({
      courseSlug: 'seed-mastery',
      lessonId: 'les-vid-2',
    });
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleCourse });
    jest.spyOn(apiClient, 'getLesson').mockRejectedValue(
      new ApiClientError({
        statusCode: 403,
        code: 'ENROLLMENT_REQUIRED',
        message: 'Enrollment required to access this lesson',
      }),
    );

    render(<ClassroomPage />);

    await waitFor(() => {
      expect(screen.getByText('Lesson Locked')).toBeInTheDocument();
      expect(screen.getByText('Enrollment required to access this lesson')).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /go to course & enroll/i })).toHaveAttribute(
      'href',
      '/courses/seed-mastery',
    );
  });

  it('submits interactive lesson quiz via submitLessonQuiz, updates progress, and never calls updateLessonProgress', async () => {
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleCourse });
    jest.spyOn(apiClient, 'getLesson').mockResolvedValue({
      data: {
        lesson: {
          _id: 'les-preview-read',
          courseId: 'course-1',
          moduleId: 'mod-1',
          order: 1,
          title: 'Seed Checkpoint',
          type: 'quiz',
          isFreePreview: true,
          isRequired: true,
          status: 'published',
        },
        progress: null,
        quiz: {
          id: 'q-1',
          title: 'Investor Fit Quiz',
          kind: 'lesson_quiz',
          passingScorePercent: 80,
          questionCount: 1,
          questions: [
            {
              id: 'q1',
              text: 'What proves PMF?',
              type: 'single',
              options: [{ id: 'o1', text: 'Cohort retention' }],
            },
          ],
        },
      },
    });
    jest.spyOn(apiClient, 'getCourseResources').mockResolvedValue({
      data: { courseId: 'course-1', resources: [] },
    });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({ data: [] });
    const progressSpy = jest.spyOn(apiClient, 'updateLessonProgress');
    const submitQuizSpy = jest.spyOn(apiClient, 'submitLessonQuiz').mockResolvedValue({
      data: {
        attemptId: 'att-1',
        quizId: 'q-1',
        quizTitle: 'Investor Fit Quiz',
        score: 100,
        passed: true,
        passingScorePercent: 80,
        pointsAwarded: 50,
        totalQuestions: 1,
        correctQuestions: 1,
        questionsResult: [
          {
            questionId: 'q1',
            questionText: 'What proves PMF?',
            type: 'single',
            selectedOptionIds: ['o1'],
            correctOptionIds: ['o1'],
            isCorrect: true,
            explanation: 'Sustained retention indicates product-market fit.',
          },
        ],
        completedAt: '2026-12-02T10:15:00.000Z',
        progress: {
          userId: 'u1',
          courseId: 'course-1',
          lessonId: 'les-preview-read',
          status: 'completed',
          watchedSec: 0,
          percent: 100,
          quizScore: 100,
          lastEventAt: '2026-12-02T10:15:00.000Z',
        },
        enrollmentProgress: null,
        courseCompleted: false,
      },
    });

    render(<ClassroomPage />);

    await waitFor(() => {
      expect(screen.getByText('Investor Fit Quiz')).toBeInTheDocument();
    });

    // No direct Mark Complete button on quiz lessons
    expect(
      screen.queryByRole('button', { name: /mark lesson as completed/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Cohort retention'));
    fireEvent.click(screen.getByRole('button', { name: /^submit quiz$/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirm & submit quiz/i }));

    await waitFor(() => {
      expect(screen.getByText('Passed')).toBeInTheDocument();
      expect(screen.getByText('Latest Quiz Score: 100%')).toBeInTheDocument();
    });
    expect(submitQuizSpy).toHaveBeenCalledTimes(1);
    expect(progressSpy).not.toHaveBeenCalled();
  });

  it('persists reading completion without duplicate requests and allows retrying failed saves', async () => {
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleCourse });
    jest.spyOn(apiClient, 'getLesson').mockResolvedValue({
      data: {
        lesson: {
          _id: 'les-preview-read',
          courseId: 'course-1',
          moduleId: 'mod-1',
          order: 1,
          title: 'Lesson 1: Pitch Narrative',
          type: 'reading',
          isFreePreview: true,
          isRequired: true,
          status: 'published',
          reading: { bodyHtml: '<p>Narrative structure</p>' },
        },
        progress: {
          userId: 'u1',
          courseId: 'course-1',
          lessonId: 'les-preview-read',
          status: 'in_progress',
          watchedSec: 0,
          percent: 25,
          lastEventAt: '2026-12-02T09:00:00.000Z',
        },
      },
    });
    jest.spyOn(apiClient, 'getCourseResources').mockResolvedValue({
      data: { courseId: 'course-1', resources: [] },
    });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({ data: [] });

    const progressSpy = jest
      .spyOn(apiClient, 'updateLessonProgress')
      .mockRejectedValueOnce(
        new ApiClientError({
          statusCode: 500,
          code: 'INTERNAL_ERROR',
          message: 'Save timed out',
        }),
      )
      .mockResolvedValueOnce({
        data: {
          progress: {
            userId: 'u1',
            courseId: 'course-1',
            lessonId: 'les-preview-read',
            status: 'completed',
            watchedSec: 0,
            percent: 100,
            lastEventAt: '2026-12-02T10:20:00.000Z',
          },
          enrollmentProgress: { completedLessonCount: 1, percent: 50 },
          courseCompleted: false,
        },
      });

    render(<ClassroomPage />);

    const completeBtn = await screen.findByRole('button', {
      name: /mark lesson as completed/i,
    });
    expect(screen.getByText('25%')).toBeInTheDocument();

    fireEvent.click(completeBtn);
    await waitFor(() => {
      expect(screen.getByText(/failed to save progress: save timed out/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /retry save/i }));
    await waitFor(() => {
      expect(screen.getByText('Completed')).toBeInTheDocument();
      expect(screen.getByText('100%')).toBeInTheDocument();
    });
    expect(progressSpy).toHaveBeenCalledTimes(2);
    expect(progressSpy).toHaveBeenLastCalledWith('les-preview-read', {
      watchedSec: 0,
      percent: 100,
      completed: true,
    });
  });

  it('preserves suspended read-only access for reading lessons', async () => {
    mockActiveAuth({
      isSuspended: true,
      sessionStatus: 'suspended',
      sofeUser: {
        firebaseUid: 'u1',
        name: 'Suspended',
        status: 'suspended',
      },
    });
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleCourse });
    jest.spyOn(apiClient, 'getLesson').mockResolvedValue({
      data: {
        lesson: {
          _id: 'les-preview-read',
          courseId: 'course-1',
          moduleId: 'mod-1',
          order: 1,
          title: 'Suspended Read Lesson',
          type: 'reading',
          isFreePreview: true,
          isRequired: true,
          status: 'published',
          reading: { bodyHtml: '<p>Read-only material</p>' },
        },
        progress: null,
      },
    });
    jest.spyOn(apiClient, 'getCourseResources').mockResolvedValue({
      data: { courseId: 'course-1', resources: [] },
    });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({ data: [] });
    const progressSpy = jest.spyOn(apiClient, 'updateLessonProgress');

    render(<ClassroomPage />);

    await waitFor(() => {
      expect(screen.getByText('Read-only material')).toBeInTheDocument();
      expect(
        screen.getByRole('status', { name: /suspended account read-only notice/i }),
      ).toBeInTheDocument();
    });
    const markCompleteBtn = screen.getByRole('button', { name: /mark lesson as completed/i });
    expect(markCompleteBtn).toBeDisabled();
    fireEvent.click(markCompleteBtn);
    expect(progressSpy).not.toHaveBeenCalled();
  });

  it('renders 404 and retryable server error states cleanly', async () => {
    const courseSpy = jest
      .spyOn(apiClient, 'getCourseBySlug')
      .mockRejectedValueOnce(
        new ApiClientError({ statusCode: 500, code: 'INTERNAL_ERROR', message: 'Backend down' }),
      )
      .mockRejectedValueOnce(
        new ApiClientError({ statusCode: 404, code: 'NOT_FOUND', message: 'Missing course' }),
      );

    render(<ClassroomPage />);

    await waitFor(() => {
      expect(screen.getByText('Unable to Load Lesson')).toBeInTheDocument();
      expect(screen.getByText('Backend down')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /retry request/i }));

    await waitFor(() => {
      expect(screen.getByText('Lesson Not Found')).toBeInTheDocument();
    });
    expect(courseSpy).toHaveBeenCalledTimes(2);
  });
});
