import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import CourseDetailPage from './page';
import {
  apiClient,
  ApiClientError,
  type ApiCourse,
  type ApiEnrollment,
} from '../../../lib/api-client';
import { useAuth } from '../../../lib/auth-context';
import { useParams } from 'next/navigation';

jest.mock('next/navigation', () => ({
  useParams: jest.fn(),
}));

jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ fill: _fill, ...props }: Record<string, unknown>) => (
    <img {...props} alt={String(props.alt || '')} />
  ),
}));

jest.mock('../../../lib/auth-context', () => ({
  useAuth: jest.fn(),
}));

const sampleFreeCourse: ApiCourse = {
  id: 'course-free-1',
  _id: 'course-free-1',
  slug: 'seed-mastery',
  title: 'Seed Fundraising Mastery',
  subtitle: 'Raise your pre-seed and seed rounds with clarity.',
  descriptionHtml: '<p>Built for early-stage founders.</p>',
  thumbnailUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600',
  categoryId: { id: 'cat-1', name: 'Fundraising', slug: 'fundraising' },
  instructorIds: [
    {
      _id: 'inst-1',
      name: 'Ananya Rao',
      title: 'Managing Partner',
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300',
    },
  ],
  tags: ['seed', 'fundraising'],
  level: 'beginner',
  status: 'published',
  priceInr: 0,
  stats: { enrolledCount: 42, lessonCount: 2, durationSec: 900, ratingAvg: 4.8, ratingCount: 12 },
  modules: [
    {
      id: 'mod-1',
      title: 'Module 1: Pitch Narrative',
      order: 1,
      lessons: [
        {
          id: 'les-preview',
          title: 'Course Overview (Preview)',
          type: 'video',
          durationSec: 300,
          order: 1,
          isFreePreview: true,
          isRequired: true,
        },
        {
          id: 'les-locked',
          title: 'Cap Table Math Deep Dive',
          type: 'reading',
          durationSec: 600,
          order: 2,
          isFreePreview: false,
          isRequired: true,
        },
      ],
    },
  ],
};

const samplePaidCourse: ApiCourse = {
  ...sampleFreeCourse,
  id: 'course-paid-1',
  _id: 'course-paid-1',
  slug: 'enterprise-gtm-scale',
  title: 'Enterprise GTM Scale',
  priceInr: 4999,
  compareAtPriceInr: 7999,
};

function mockAuthState(overrides: Record<string, unknown> = {}) {
  (useAuth as jest.Mock).mockReturnValue({
    user: { uid: 'uid-1' },
    sofeUser: { firebaseUid: 'uid-1', name: 'Asha Founder', status: 'active' },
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

function assertLockedRowsHaveNoLearnLinks(lockedLessonIds: string[]) {
  const links = screen.queryAllByRole('link');
  for (const id of lockedLessonIds) {
    const row = screen.queryByTestId(`lesson-row-${id}`);
    expect(row?.tagName).not.toBe('A');
    for (const link of links) {
      expect(link.getAttribute('href') || '').not.toContain(id);
    }
  }
}

describe('CourseDetailPage (Phase 3.3 Real API Integration)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useParams as jest.Mock).mockReturnValue({ slug: 'seed-mastery' });
    mockAuthState();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('1 & 13. renders loading state first, then displays real course details and instructor metadata', async () => {
    let resolveCourse!: (value: { data: ApiCourse }) => void;
    jest.spyOn(apiClient, 'getCourseBySlug').mockReturnValue(
      new Promise((resolve) => {
        resolveCourse = resolve;
      }),
    );
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({ data: [] });

    render(<CourseDetailPage />);
    expect(screen.getByRole('status', { name: /loading course details/i })).toBeInTheDocument();

    resolveCourse({ data: sampleFreeCourse });

    await waitFor(() => {
      expect(screen.getByText('Seed Fundraising Mastery')).toBeInTheDocument();
    });
    expect(screen.getByText('Ananya Rao')).toBeInTheDocument();
    expect(screen.getByText('Managing Partner')).toBeInTheDocument();
    expect(screen.getAllByText('Fundraising').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('15m Total')).toBeInTheDocument();
    expect(screen.getByText('42 learners')).toBeInTheDocument();
    expect(screen.getByText('4.8 (12)')).toBeInTheDocument();
    assertLockedRowsHaveNoLearnLinks(['les-locked']);
  });

  it('2, 3 & 14. looks up enrollment, enrolls in free course without duplicate clicks, and links unlocked lessons cleanly', async () => {
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleFreeCourse });
    const getEnrollmentsSpy = jest
      .spyOn(apiClient, 'getEnrollments')
      .mockResolvedValue({ data: [] });

    let resolveEnroll!: (val: { data: ApiEnrollment }) => void;
    const enrollSpy = jest.spyOn(apiClient, 'enrollCourse').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveEnroll = resolve;
        }),
    );

    render(<CourseDetailPage />);

    const enrollBtn = await screen.findByRole('button', {
      name: /enroll free & start learning/i,
    });
    expect(getEnrollmentsSpy).toHaveBeenCalledTimes(1);

    fireEvent.click(enrollBtn);
    expect(enrollBtn).toBeDisabled();
    fireEvent.click(enrollBtn);
    expect(enrollSpy).toHaveBeenCalledTimes(1);
    expect(enrollSpy).toHaveBeenCalledWith('course-free-1');

    resolveEnroll({
      data: {
        _id: 'enr-new',
        courseId: sampleFreeCourse,
        status: 'active',
        source: 'free',
        progress: { completedLessonCount: 0, percent: 0 },
      },
    });

    await waitFor(() => {
      expect(screen.getByText(/enrolled successfully!/i)).toBeInTheDocument();
      expect(screen.getByText('Enrolled')).toBeInTheDocument();
      expect(screen.getAllByText('Unlocked')).toHaveLength(2);
    });
    expect(screen.getByRole('link', { name: /start course/i })).toHaveAttribute(
      'href',
      '/learn/seed-mastery/les-preview',
    );
  });

  it('4. handles duplicate enrollment response cleanly when backend returns existing enrollment', async () => {
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleFreeCourse });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({ data: [] });
    jest.spyOn(apiClient, 'enrollCourse').mockResolvedValue({
      data: {
        _id: 'enr-existing',
        courseId: 'course-free-1',
        status: 'active',
        source: 'free',
        progress: { completedLessonCount: 1, percent: 50 },
      },
    });

    render(<CourseDetailPage />);

    const enrollBtn = await screen.findByRole('button', {
      name: /enroll free & start learning/i,
    });
    fireEvent.click(enrollBtn);

    await waitFor(() => {
      expect(screen.getByText('50%')).toBeInTheDocument();
      expect(screen.getByText('1 lesson completed')).toBeInTheDocument();
    });
  });

  it('5. displays active enrollment progress and unlocks curriculum for already-enrolled learners', async () => {
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleFreeCourse });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({
      data: [
        {
          _id: 'enr-1',
          courseId: { ...sampleFreeCourse },
          status: 'active',
          progress: { completedLessonCount: 1, percent: 50 },
        },
      ],
    });

    render(<CourseDetailPage />);

    await waitFor(() => {
      expect(screen.getByText('Enrolled')).toBeInTheDocument();
      expect(screen.getByText('50%')).toBeInTheDocument();
      expect(screen.getByText('1 lesson completed')).toBeInTheDocument();
      expect(screen.getAllByText('Unlocked')).toHaveLength(2);
    });
    expect(
      screen.queryByRole('button', { name: /enroll free & start learning/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /resume course/i })).toHaveAttribute(
      'href',
      '/learn/seed-mastery/les-preview',
    );
    expect(screen.getByTestId('lesson-row-les-locked')).toHaveAttribute(
      'href',
      '/learn/seed-mastery/les-locked',
    );
  });

  it('6. displays Completed status and 100% progress for completed enrollments', async () => {
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleFreeCourse });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({
      data: [
        {
          _id: 'enr-done',
          courseId: 'course-free-1',
          status: 'completed',
          progress: { completedLessonCount: 2, percent: 100 },
        },
      ],
    });

    render(<CourseDetailPage />);

    await waitFor(() => {
      expect(screen.getByText('Completed')).toBeInTheDocument();
      expect(screen.getByText('100%')).toBeInTheDocument();
      expect(screen.getByText('2 lessons completed')).toBeInTheDocument();
    });
  });

  it('7, 10 & 11. handles paid courses without enrollment, showing free preview vs locked lessons', async () => {
    (useParams as jest.Mock).mockReturnValue({ slug: 'enterprise-gtm-scale' });
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: samplePaidCourse });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({ data: [] });
    const enrollSpy = jest.spyOn(apiClient, 'enrollCourse');

    render(<CourseDetailPage />);

    await waitFor(() => {
      expect(screen.getByText(/paid track · ₹4,999/i)).toBeInTheDocument();
    });
    expect(
      screen.getByText(/online checkout for paid courses is not yet available/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Open Preview')).toBeInTheDocument();
    expect(screen.getByTestId('lesson-row-les-preview')).toHaveAttribute(
      'href',
      '/learn/enterprise-gtm-scale/les-preview',
    );
    expect(screen.getByText('Locked · Paid Track')).toBeInTheDocument();
    expect(enrollSpy).not.toHaveBeenCalled();
    assertLockedRowsHaveNoLearnLinks(['les-locked']);
  });

  it('8. shows Sign In to Enroll with safe next redirect for unauthenticated visitors', async () => {
    mockAuthState({ isAuthenticated: false, user: null, sofeUser: null, sessionStatus: 'idle' });
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleFreeCourse });
    const getEnrollmentsSpy = jest.spyOn(apiClient, 'getEnrollments');

    render(<CourseDetailPage />);

    const signInLink = await screen.findByRole('link', { name: /sign in to enroll/i });
    expect(signInLink).toHaveAttribute('href', '/login?next=%2Fcourses%2Fseed-mastery');
    expect(getEnrollmentsSpy).not.toHaveBeenCalled();
    expect(screen.getByText('Sign In to Preview')).toBeInTheDocument();
    expect(screen.getByTestId('lesson-row-les-preview')).toHaveAttribute(
      'href',
      '/login?next=%2Flearn%2Fseed-mastery%2Fles-preview',
    );
    expect(screen.getByText('Locked · Enrollment Required')).toBeInTheDocument();
    assertLockedRowsHaveNoLearnLinks(['les-locked']);
  });

  it('9. preserves read-only access for suspended learners and disables enrollment', async () => {
    mockAuthState({
      isAuthenticated: true,
      isSuspended: true,
      sessionStatus: 'suspended',
      sofeUser: { firebaseUid: 'uid-1', name: 'Suspended User', status: 'suspended' },
    });
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleFreeCourse });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({ data: [] });
    const enrollSpy = jest.spyOn(apiClient, 'enrollCourse');

    render(<CourseDetailPage />);

    await waitFor(() => {
      expect(
        screen.getByRole('status', { name: /suspended account course notice/i }),
      ).toBeInTheDocument();
    });
    const enrollBtn = screen.getByRole('button', { name: /enroll free & start learning/i });
    expect(enrollBtn).toBeDisabled();
    fireEvent.click(enrollBtn);
    expect(enrollSpy).not.toHaveBeenCalled();
  });

  it('12. renders Course Not Found state on 404 responses', async () => {
    jest.spyOn(apiClient, 'getCourseBySlug').mockRejectedValue(
      new ApiClientError({
        statusCode: 404,
        code: 'COURSE_NOT_FOUND',
        message: 'Course not found',
      }),
    );

    render(<CourseDetailPage />);

    await waitFor(() => {
      expect(screen.getByText('Course Not Found')).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /return to catalog/i })).toHaveAttribute(
      'href',
      '/courses',
    );
  });

  it('13b. renders API error state and retries cleanly', async () => {
    const courseSpy = jest
      .spyOn(apiClient, 'getCourseBySlug')
      .mockRejectedValueOnce(
        new ApiClientError({ statusCode: 500, code: 'INTERNAL_ERROR', message: 'API offline' }),
      )
      .mockResolvedValueOnce({ data: sampleFreeCourse });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({ data: [] });

    render(<CourseDetailPage />);

    await waitFor(() => {
      expect(screen.getByText('Unable to Load Course Details')).toBeInTheDocument();
      expect(screen.getByText('API offline')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /retry request/i }));

    await waitFor(() => {
      expect(screen.getByText('Seed Fundraising Mastery')).toBeInTheDocument();
    });
    expect(courseSpy).toHaveBeenCalledTimes(2);
  });

  it('15. falls back to first published accessible lesson when saved lastLessonId is missing or unpublished', async () => {
    jest.spyOn(apiClient, 'getCourseBySlug').mockResolvedValue({ data: sampleFreeCourse });
    jest.spyOn(apiClient, 'getEnrollments').mockResolvedValue({
      data: [
        {
          _id: 'enr-stale-resume',
          courseId: { ...sampleFreeCourse },
          status: 'active',
          progress: {
            completedLessonCount: 1,
            percent: 50,
            lastLessonId: { _id: 'unpublished-removed-lesson', title: 'Archived Lesson' },
          },
        },
      ],
    });

    render(<CourseDetailPage />);

    const resumeLink = await screen.findByRole('link', { name: /resume course/i });
    expect(resumeLink).toHaveAttribute('href', '/learn/seed-mastery/les-preview');
  });
});
