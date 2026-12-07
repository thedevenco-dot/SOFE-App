import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LessonQuizCard } from './LessonQuizCard';
import {
  apiClient,
  ApiClientError,
  type ApiLessonQuizSubmissionResponse,
  type ApiPublicQuiz,
} from '../../lib/api-client';

const sampleQuiz: ApiPublicQuiz = {
  id: 'quiz-101',
  title: 'Founder Economics Checkpoint',
  kind: 'lesson_quiz',
  passingScorePercent: 67,
  questionCount: 3,
  questions: [
    {
      id: 'q-single',
      text: 'Which metric tracks cohort expansion?',
      type: 'single',
      options: [
        { id: 'o1', text: 'Net Revenue Retention' },
        { id: 'o2', text: 'Page Views' },
      ],
    },
    {
      id: 'q-tf',
      text: 'Contribution margin excludes fixed G&A overhead.',
      type: 'true_false',
      options: [
        { id: 't1', text: 'True' },
        { id: 't2', text: 'False' },
      ],
    },
    {
      id: 'q-multi',
      text: 'Select healthy LTV:CAC practices.',
      type: 'multi',
      options: [
        { id: 'm1', text: 'Measure payback months' },
        { id: 'm2', text: 'Use gross margin LTV' },
        { id: 'm3', text: 'Ignore churn completely' },
      ],
    },
  ],
};

function makeServerResponse(
  overrides: Partial<ApiLessonQuizSubmissionResponse> = {},
): ApiLessonQuizSubmissionResponse {
  return {
    attemptId: 'att-1',
    quizId: 'quiz-101',
    quizTitle: 'Founder Economics Checkpoint',
    score: 100,
    passed: true,
    passingScorePercent: 67,
    pointsAwarded: 50,
    totalQuestions: 3,
    correctQuestions: 3,
    questionsResult: [
      {
        questionId: 'q-single',
        questionText: 'Which metric tracks cohort expansion?',
        type: 'single',
        selectedOptionIds: ['o1'],
        correctOptionIds: ['o1'],
        isCorrect: true,
        explanation: 'NRR captures expansion minus contraction and churn.',
      },
      {
        questionId: 'q-tf',
        questionText: 'Contribution margin excludes fixed G&A overhead.',
        type: 'true_false',
        selectedOptionIds: ['t1'],
        correctOptionIds: ['t1'],
        isCorrect: true,
      },
      {
        questionId: 'q-multi',
        questionText: 'Select healthy LTV:CAC practices.',
        type: 'multi',
        selectedOptionIds: ['m1', 'm2'],
        correctOptionIds: ['m1', 'm2'],
        isCorrect: true,
      },
    ],
    completedAt: '2026-12-02T10:00:00.000Z',
    progress: {
      userId: 'u1',
      courseId: 'c1',
      lessonId: 'les-quiz-1',
      status: 'completed',
      watchedSec: 0,
      percent: 100,
      quizScore: 100,
      lastEventAt: '2026-12-02T10:00:00.000Z',
    },
    enrollmentProgress: {
      completedLessonCount: 2,
      percent: 67,
      lastLessonId: 'les-quiz-1',
    },
    courseCompleted: false,
    ...overrides,
  };
}

describe('LessonQuizCard (Phase 3.5 Interactive Server-Graded Quizzes)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders single, true/false, and multi questions cleanly without exposing answers pre-submission', () => {
    render(
      <LessonQuizCard
        lessonId="les-quiz-1"
        courseSlug="seed-mastery"
        quiz={sampleQuiz}
        existingProgress={null}
        isSuspended={false}
        onSubmissionSuccess={jest.fn()}
      />,
    );

    expect(screen.getByText('Founder Economics Checkpoint')).toBeInTheDocument();
    expect(screen.getByText(/net revenue retention/i)).toBeInTheDocument();
    expect(screen.getByText(/true \/ false/i)).toBeInTheDocument();
    expect(screen.getByText(/multiple choice \(select all that apply\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/correct answer:/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/nrr captures expansion/i)).not.toBeInTheDocument();
  });

  it('validates unanswered questions in UI without calling submitLessonQuiz or computing scores', () => {
    const submitSpy = jest.spyOn(apiClient, 'submitLessonQuiz');
    render(
      <LessonQuizCard
        lessonId="les-quiz-1"
        courseSlug="seed-mastery"
        quiz={sampleQuiz}
        existingProgress={null}
        isSuspended={false}
        onSubmissionSuccess={jest.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /^submit quiz$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/please answer all questions/i);
    expect(submitSpy).not.toHaveBeenCalled();
  });

  it('submits single, true_false, and multi answers cleanly without client score and prevents duplicate submits', async () => {
    let resolveSubmit!: (val: { data: ApiLessonQuizSubmissionResponse }) => void;
    const submitSpy = jest.spyOn(apiClient, 'submitLessonQuiz').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSubmit = resolve;
        }),
    );
    const onSuccess = jest.fn();

    render(
      <LessonQuizCard
        lessonId="les-quiz-1"
        courseSlug="seed-mastery"
        quiz={sampleQuiz}
        existingProgress={null}
        isSuspended={false}
        onSubmissionSuccess={onSuccess}
        nextLessonHref="/learn/seed-mastery/les-next"
        nextLessonTitle="Next Module Reading"
      />,
    );

    fireEvent.click(screen.getByLabelText('Net Revenue Retention'));
    fireEvent.click(screen.getByLabelText('True'));
    fireEvent.click(screen.getByLabelText('Measure payback months'));
    fireEvent.click(screen.getByLabelText('Use gross margin LTV'));

    fireEvent.click(screen.getByRole('button', { name: /^submit quiz$/i }));
    const confirmBtn = screen.getByRole('button', { name: /confirm & submit quiz/i });
    fireEvent.click(confirmBtn);
    fireEvent.click(confirmBtn);

    expect(submitSpy).toHaveBeenCalledTimes(1);
    const [calledLessonId, calledBody] = submitSpy.mock.calls[0];
    expect(calledLessonId).toBe('les-quiz-1');
    expect(calledBody).toEqual({
      quizId: 'quiz-101',
      answers: [
        { questionId: 'q-single', selectedOptionIds: ['o1'] },
        { questionId: 'q-tf', selectedOptionIds: ['t1'] },
        { questionId: 'q-multi', selectedOptionIds: ['m1', 'm2'] },
      ],
    });
    expect((calledBody as unknown as Record<string, unknown>).score).toBeUndefined();

    resolveSubmit({ data: makeServerResponse() });

    await waitFor(() => {
      expect(screen.getByText('Passed')).toBeInTheDocument();
      expect(screen.getByText('100%')).toBeInTheDocument();
      expect(screen.getByText('+50 pts awarded')).toBeInTheDocument();
      expect(
        screen.getByText('NRR captures expansion minus contraction and churn.'),
      ).toBeInTheDocument();
    });

    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: /next: next module reading/i })).toHaveAttribute(
      'href',
      '/learn/seed-mastery/les-next',
    );
  });

  it('preserves selected answers on retryable network failure and retries successfully', async () => {
    const submitSpy = jest
      .spyOn(apiClient, 'submitLessonQuiz')
      .mockRejectedValueOnce(
        new ApiClientError({
          statusCode: 0,
          code: 'NETWORK_ERROR',
          message: 'Network interrupted',
        }),
      )
      .mockResolvedValueOnce({
        data: makeServerResponse({ score: 33, passed: false, pointsAwarded: 0 }),
      });

    render(
      <LessonQuizCard
        lessonId="les-quiz-1"
        courseSlug="seed-mastery"
        quiz={sampleQuiz}
        existingProgress={null}
        isSuspended={false}
        onSubmissionSuccess={jest.fn()}
      />,
    );

    fireEvent.click(screen.getByLabelText('Net Revenue Retention'));
    fireEvent.click(screen.getByLabelText('True'));
    fireEvent.click(screen.getByLabelText('Ignore churn completely'));

    fireEvent.click(screen.getByRole('button', { name: /^submit quiz$/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirm & submit quiz/i }));

    await waitFor(() => {
      expect(screen.getByText('Network interrupted')).toBeInTheDocument();
    });
    expect(screen.getByLabelText('Net Revenue Retention')).toBeChecked();
    expect(screen.getByLabelText('True')).toBeChecked();
    expect(screen.getByLabelText('Ignore churn completely')).toBeChecked();

    fireEvent.click(screen.getByRole('button', { name: /retry submission/i }));

    await waitFor(() => {
      expect(screen.getByText('Not Passed')).toBeInTheDocument();
      expect(screen.getByText('33%')).toBeInTheDocument();
    });
    expect(submitSpy).toHaveBeenCalledTimes(2);
  });

  it('disables quiz inputs and never submits for suspended learners', () => {
    const submitSpy = jest.spyOn(apiClient, 'submitLessonQuiz');
    render(
      <LessonQuizCard
        lessonId="les-quiz-1"
        courseSlug="seed-mastery"
        quiz={sampleQuiz}
        existingProgress={null}
        isSuspended
        onSubmissionSuccess={jest.fn()}
      />,
    );

    expect(screen.getByText(/quiz submission is disabled/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Net Revenue Retention')).toBeDisabled();
    const submitBtn = screen.getByRole('button', { name: /^submit quiz$/i });
    expect(submitBtn).toBeDisabled();
    fireEvent.click(submitBtn);
    expect(submitSpy).not.toHaveBeenCalled();
  });
});
