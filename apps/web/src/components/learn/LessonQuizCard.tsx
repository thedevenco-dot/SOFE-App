'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Lock,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  apiClient,
  isApiClientError,
  type ApiLessonProgress,
  type ApiLessonQuizSubmissionResponse,
  type ApiPublicQuiz,
  type QuestionType,
} from '../../lib/api-client';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export interface LessonQuizCardProps {
  lessonId: string;
  courseSlug: string;
  quiz?: ApiPublicQuiz;
  existingProgress: ApiLessonProgress | null;
  isSuspended: boolean;
  onSubmissionSuccess: (result: ApiLessonQuizSubmissionResponse) => void;
  nextLessonHref?: string | null;
  nextLessonTitle?: string | null;
}

function getQuestionTypeLabel(type: QuestionType): string {
  switch (type) {
    case 'true_false':
      return 'True / False';
    case 'multi':
      return 'Multiple Choice (Select all that apply)';
    case 'single':
    default:
      return 'Single Choice';
  }
}

export function LessonQuizCard({
  lessonId,
  courseSlug,
  quiz,
  existingProgress,
  isSuspended,
  onSubmissionSuccess,
  nextLessonHref,
  nextLessonTitle,
}: LessonQuizCardProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string[]>>({});
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmingSubmit, setConfirmingSubmit] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const submitLockRef = useRef<boolean>(false);

  const [submitError, setSubmitError] = useState<{
    kind: 'suspended' | 'enrollment' | 'validation' | 'network';
    message: string;
  } | null>(null);
  const [result, setResult] = useState<ApiLessonQuizSubmissionResponse | null>(null);

  useEffect(() => {
    setSelectedAnswers({});
    setValidationError(null);
    setConfirmingSubmit(false);
    setSubmitError(null);
    setResult(null);
    submitLockRef.current = false;
  }, [lessonId, quiz?.id]);

  const optionLabelLookup = useMemo(() => {
    const map = new Map<string, Map<string, string>>();
    for (const q of quiz?.questions || []) {
      const opts = new Map<string, string>();
      for (const o of q.options) {
        opts.set(o.id, o.text);
      }
      map.set(q.id, opts);
    }
    return map;
  }, [quiz]);

  const browserTz = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
    } catch {
      return undefined;
    }
  }, []);

  const unansweredCount = useMemo(() => {
    if (!quiz) return 0;
    return quiz.questions.filter((q) => {
      const sel = selectedAnswers[q.id] || [];
      if (q.type === 'multi') return sel.length === 0;
      return sel.length !== 1;
    }).length;
  }, [quiz, selectedAnswers]);

  const handleSelectSingle = (questionId: string, optionId: string) => {
    if (isSuspended || submitting || result) return;
    setValidationError(null);
    setConfirmingSubmit(false);
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: [optionId],
    }));
  };

  const handleToggleMulti = (questionId: string, optionId: string) => {
    if (isSuspended || submitting || result) return;
    setValidationError(null);
    setConfirmingSubmit(false);
    setSelectedAnswers((prev) => {
      const current = prev[questionId] || [];
      const exists = current.includes(optionId);
      const next = exists ? current.filter((id) => id !== optionId) : [...current, optionId];
      return {
        ...prev,
        [questionId]: next,
      };
    });
  };

  const handleRequestSubmit = () => {
    if (!quiz || isSuspended || submitting || result) return;
    setSubmitError(null);

    if (quiz.questions.length === 0) {
      setValidationError('This quiz does not contain any published questions.');
      return;
    }

    const firstUnanswered = quiz.questions.findIndex((q) => {
      const sel = selectedAnswers[q.id] || [];
      if (q.type === 'multi') return sel.length === 0;
      return sel.length !== 1;
    });

    if (firstUnanswered !== -1) {
      setValidationError(
        `Please answer all questions before submitting (${unansweredCount} remaining).`,
      );
      setConfirmingSubmit(false);
      return;
    }

    setValidationError(null);
    setConfirmingSubmit(true);
  };

  const handleConfirmSubmit = async () => {
    if (!quiz || isSuspended || submitting || submitLockRef.current) return;
    submitLockRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    const answers = quiz.questions.map((q) => ({
      questionId: q.id,
      selectedOptionIds: [...(selectedAnswers[q.id] || [])],
    }));

    try {
      const res = await apiClient.submitLessonQuiz(
        lessonId,
        {
          answers,
          quizId: quiz.id,
        },
        browserTz,
      );
      setResult(res.data);
      setConfirmingSubmit(false);
      onSubmissionSuccess(res.data);
    } catch (err) {
      if (isApiClientError(err)) {
        if (err.isSuspended) {
          setSubmitError({
            kind: 'suspended',
            message: err.message || 'Suspended accounts cannot submit quizzes.',
          });
          setConfirmingSubmit(false);
        } else if (err.isEnrollmentRequired) {
          setSubmitError({
            kind: 'enrollment',
            message: err.message || 'Enrollment is required to submit this quiz.',
          });
          setConfirmingSubmit(false);
        } else if (err.isValidationError) {
          setSubmitError({
            kind: 'validation',
            message: err.message,
          });
        } else {
          setSubmitError({
            kind: 'network',
            message: err.message,
          });
        }
      } else {
        setSubmitError({
          kind: 'network',
          message: 'Unable to submit quiz right now. Your answers have been preserved.',
        });
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleRetake = () => {
    if (isSuspended) return;
    setResult(null);
    setSubmitError(null);
    setValidationError(null);
    setConfirmingSubmit(false);
    setSelectedAnswers({});
  };

  return (
    <Card
      aria-label="Lesson quiz"
      style={{
        padding: '26px',
        backgroundColor: 'var(--color-slate-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-xl)',
        marginBottom: '24px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <HelpCircle size={17} color="var(--color-gold)" />
          <span className="eyebrow">Lesson Assessment</span>
        </div>
        {quiz && (
          <Badge variant="gold" size="sm">
            {quiz.questionCount} {quiz.questionCount === 1 ? 'Question' : 'Questions'} ·{' '}
            {quiz.passingScorePercent}% to Pass
          </Badge>
        )}
      </div>

      {!quiz ? (
        <p style={{ fontSize: '14px', color: 'var(--color-muted)' }}>
          Assessment questions for this quiz lesson are not available yet.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div>
            <h2 className="font-heading" style={{ fontSize: '20px', color: 'var(--color-cream)' }}>
              {quiz.title}
            </h2>
            <p style={{ fontSize: '12px', color: 'var(--color-muted)', marginTop: '4px' }}>
              Select your answers below. Grading is evaluated securely on the server after
              submission.
            </p>
          </div>

          {!result && existingProgress && existingProgress.status === 'completed' && (
            <div
              role="status"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(61, 214, 140, 0.12)',
                border: '1px solid rgba(61, 214, 140, 0.35)',
                fontSize: '12px',
                color: 'var(--color-cream)',
              }}
            >
              <CheckCircle2 size={15} color="var(--color-success)" style={{ flexShrink: 0 }} />
              <span>
                Previously completed
                {typeof existingProgress.quizScore === 'number'
                  ? ` with a saved score of ${existingProgress.quizScore}%`
                  : ''}
                . You may submit a new attempt if desired.
              </span>
            </div>
          )}

          {isSuspended && (
            <div
              role="status"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(255, 132, 41, 0.12)',
                border: '1px solid rgba(255, 132, 41, 0.35)',
                fontSize: '12px',
                color: 'var(--color-cream)',
              }}
            >
              <ShieldAlert size={15} color="var(--color-orange)" style={{ flexShrink: 0 }} />
              <span>
                Quiz submission is disabled while your account is suspended (read-only mode,
                ACCOUNT_SUSPENDED).
              </span>
            </div>
          )}

          {result ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                role="status"
                aria-label="Quiz grading result"
                style={{
                  padding: '18px',
                  borderRadius: 'var(--radius-lg)',
                  backgroundColor: result.passed
                    ? 'rgba(61, 214, 140, 0.1)'
                    : 'rgba(255, 132, 41, 0.1)',
                  border: result.passed
                    ? '1px solid rgba(61, 214, 140, 0.4)'
                    : '1px solid rgba(255, 132, 41, 0.4)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                  }}
                >
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}
                  >
                    {result.passed ? (
                      <CheckCircle2 size={20} color="var(--color-success)" />
                    ) : (
                      <XCircle size={20} color="var(--color-orange)" />
                    )}
                    <Badge variant={result.passed ? 'emerald' : 'orange'} size="sm">
                      {result.passed ? 'Passed' : 'Not Passed'}
                    </Badge>
                    <strong style={{ fontSize: '18px', color: 'var(--color-cream)' }}>
                      {result.score}%
                    </strong>
                    <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                      ({result.correctQuestions} of {result.totalQuestions} correct ·{' '}
                      {result.passingScorePercent}% required)
                    </span>
                  </div>
                  {result.pointsAwarded > 0 && (
                    <Badge variant="gold" size="sm">
                      +{result.pointsAwarded} pts awarded
                    </Badge>
                  )}
                </div>

                <p style={{ fontSize: '12px', color: 'var(--color-cream-muted)' }}>
                  Lesson status:{' '}
                  <strong>
                    {result.progress.status === 'completed' ? 'Completed' : 'In Progress'}
                  </strong>{' '}
                  ({result.progress.percent}%)
                  {result.enrollmentProgress &&
                    ` · Course progress: ${result.enrollmentProgress.percent}%`}
                  {result.courseCompleted && ' · Course Completed'}
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {result.questionsResult.map((qRes, idx) => {
                  const optMap = optionLabelLookup.get(qRes.questionId);
                  const selectedLabels = qRes.selectedOptionIds.map((id) => optMap?.get(id) || id);
                  const correctLabels = (qRes.correctOptionIds || []).map(
                    (id) => optMap?.get(id) || id,
                  );

                  return (
                    <div
                      key={qRes.questionId}
                      style={{
                        padding: '14px 16px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--color-navy-deep)',
                        border: qRes.isCorrect
                          ? '1px solid rgba(61, 214, 140, 0.3)'
                          : '1px solid rgba(255, 92, 92, 0.3)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <p
                          style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}
                        >
                          {idx + 1}. {qRes.questionText}
                        </p>
                        <Badge variant={qRes.isCorrect ? 'emerald' : 'slate'} size="sm">
                          {qRes.isCorrect ? 'Correct' : 'Incorrect'}
                        </Badge>
                      </div>

                      <p style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                        Your answer:{' '}
                        <span style={{ color: 'var(--color-cream)' }}>
                          {selectedLabels.length > 0 ? selectedLabels.join(', ') : 'None'}
                        </span>
                      </p>

                      {correctLabels.length > 0 && (
                        <p style={{ fontSize: '12px', color: 'var(--color-success)' }}>
                          Correct answer: {correctLabels.join(', ')}
                        </p>
                      )}

                      {qRes.explanation && (
                        <p
                          style={{
                            fontSize: '12px',
                            color: 'var(--color-cream-muted)',
                            marginTop: '2px',
                            lineHeight: 1.5,
                          }}
                        >
                          {qRes.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isSuspended}
                  iconLeft={<RefreshCw size={14} />}
                  onClick={handleRetake}
                >
                  Retake Quiz
                </Button>
                {result.passed && nextLessonHref && nextLessonTitle && (
                  <Link href={nextLessonHref}>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      iconRight={<ArrowRight size={14} />}
                    >
                      Next: {nextLessonTitle}
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (confirmingSubmit) {
                  void handleConfirmSubmit();
                } else {
                  handleRequestSubmit();
                }
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {quiz.questions.map((question, idx) => {
                  const selected = selectedAnswers[question.id] || [];
                  const isSupported =
                    question.type === 'single' ||
                    question.type === 'true_false' ||
                    question.type === 'multi';
                  const inputType = question.type === 'multi' ? 'checkbox' : 'radio';

                  return (
                    <fieldset
                      key={question.id}
                      disabled={isSuspended || submitting || !isSupported}
                      style={{
                        margin: 0,
                        padding: '16px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--color-navy-deep)',
                        border: '1px solid var(--color-border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <legend
                        style={{
                          fontSize: '14px',
                          fontWeight: 600,
                          color: 'var(--color-cream)',
                          padding: '0 4px',
                          marginBottom: '4px',
                        }}
                      >
                        {idx + 1}. {question.text}
                      </legend>
                      <span style={{ fontSize: '11px', color: 'var(--color-gold)' }}>
                        {getQuestionTypeLabel(question.type)}
                      </span>

                      {!isSupported ? (
                        <p style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                          Question format &ldquo;{question.type}&rdquo; is not supported.
                        </p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {question.options.map((opt) => {
                            const checked = selected.includes(opt.id);
                            return (
                              <label
                                key={opt.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '10px',
                                  padding: '10px 12px',
                                  borderRadius: 'var(--radius-sm)',
                                  backgroundColor: checked
                                    ? 'rgba(255, 132, 41, 0.14)'
                                    : 'var(--color-slate-card)',
                                  border: checked
                                    ? '1px solid rgba(255, 132, 41, 0.45)'
                                    : '1px solid var(--color-border)',
                                  cursor: isSuspended || submitting ? 'not-allowed' : 'pointer',
                                  fontSize: '13px',
                                  color: 'var(--color-cream)',
                                }}
                              >
                                <input
                                  type={inputType}
                                  name={`quiz-question-${question.id}`}
                                  value={opt.id}
                                  checked={checked}
                                  disabled={isSuspended || submitting}
                                  onChange={() =>
                                    question.type === 'multi'
                                      ? handleToggleMulti(question.id, opt.id)
                                      : handleSelectSingle(question.id, opt.id)
                                  }
                                  style={{ accentColor: 'var(--color-orange)' }}
                                />
                                <span>{opt.text}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </fieldset>
                  );
                })}
              </div>

              {validationError && (
                <div
                  role="alert"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'rgba(255, 132, 41, 0.12)',
                    border: '1px solid rgba(255, 132, 41, 0.35)',
                    fontSize: '12px',
                    color: 'var(--color-cream)',
                  }}
                >
                  <AlertCircle size={15} color="var(--color-orange)" style={{ flexShrink: 0 }} />
                  <span>{validationError}</span>
                </div>
              )}

              {submitError && (
                <div
                  role="alert"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'rgba(255, 92, 92, 0.12)',
                    border: '1px solid rgba(255, 92, 92, 0.35)',
                    fontSize: '12px',
                    color: '#ff9c9c',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {submitError.kind === 'enrollment' ? (
                      <Lock size={15} style={{ flexShrink: 0 }} />
                    ) : (
                      <AlertCircle size={15} style={{ flexShrink: 0 }} />
                    )}
                    <span>{submitError.message}</span>
                  </div>
                  {submitError.kind === 'enrollment' ? (
                    <Link href={`/courses/${encodeURIComponent(courseSlug)}`}>
                      <Button type="button" variant="secondary" size="sm">
                        Go to Course
                      </Button>
                    </Link>
                  ) : submitError.kind === 'network' && !isSuspended ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={submitting}
                      iconLeft={<RefreshCw size={13} />}
                      onClick={() => void handleConfirmSubmit()}
                    >
                      Retry Submission
                    </Button>
                  ) : null}
                </div>
              )}

              {confirmingSubmit ? (
                <div
                  role="region"
                  aria-label="Confirm quiz submission"
                  style={{
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'rgba(255, 132, 41, 0.08)',
                    border: '1px solid rgba(255, 132, 41, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: '13px', color: 'var(--color-cream)' }}>
                    Submit all {quiz.questions.length}{' '}
                    {quiz.questions.length === 1 ? 'answer' : 'answers'} for server grading?
                  </span>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={submitting}
                      onClick={() => setConfirmingSubmit(false)}
                    >
                      Review Answers
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      isLoading={submitting}
                      disabled={isSuspended || submitting}
                    >
                      Confirm &amp; Submit Quiz
                    </Button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={isSuspended || submitting || quiz.questions.length === 0}
                  >
                    Submit Quiz
                  </Button>
                </div>
              )}
            </form>
          )}
        </div>
      )}
    </Card>
  );
}
