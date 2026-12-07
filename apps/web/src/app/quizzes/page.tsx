'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Flame,
  HelpCircle,
  History,
  Lock,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  apiClient,
  isApiClientError,
  type ApiPracticeAttemptHistoryItem,
  type ApiPracticeTodayResponse,
  type PublicQuizDto,
  type QuestionType,
  type QuizAttemptResultDto,
} from '../../lib/api-client';
import { useAuth } from '../../lib/auth-context';
import { ApiStateView } from '../../components/ui/ApiStateView';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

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

export default function QuizzesPage() {
  const { isAuthenticated, loading: authLoading, isSuspended, sofeUser } = useAuth();

  const [todayData, setTodayData] = useState<ApiPracticeTodayResponse | null>(null);
  const [history, setHistory] = useState<ApiPracticeAttemptHistoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string[]>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] = useState<QuizAttemptResultDto | null>(null);

  const resolvedTz = useMemo(() => {
    if (sofeUser?.timezone) return sofeUser.timezone;
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }, [sofeUser?.timezone]);

  const loadQuizzesData = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);

    try {
      const [todayRes, historyRes] = await Promise.all([
        apiClient.getPracticeToday(resolvedTz),
        apiClient.getPracticeHistory(10),
      ]);
      setTodayData(todayRes);
      setHistory(Array.isArray(historyRes) ? historyRes : []);
    } catch (err) {
      if (isApiClientError(err)) {
        setError(err.message);
      } else {
        setError('Unable to load daily diagnostic assessments. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, resolvedTz]);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      void loadQuizzesData();
    }
  }, [authLoading, isAuthenticated, loadQuizzesData]);

  const quickQuiz: PublicQuizDto | null = todayData?.quickQuiz ?? null;
  const questions = quickQuiz?.questions ?? [];

  const allQuestionsAnswered =
    questions.length > 0 && questions.every((q) => (selectedAnswers[q.id]?.length ?? 0) > 0);

  const handleSelectOption = (questionId: string, optionId: string, type: QuestionType) => {
    if (submitting || isSuspended) return;
    setSelectedAnswers((prev) => {
      const current = prev[questionId] ?? [];
      if (type === 'multi') {
        const exists = current.includes(optionId);
        return {
          ...prev,
          [questionId]: exists ? current.filter((id) => id !== optionId) : [...current, optionId],
        };
      }
      return { ...prev, [questionId]: [optionId] };
    });
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickQuiz || !allQuestionsAnswered || submitting || isSuspended) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const answersPayload = questions.map((q) => ({
        questionId: q.id,
        selectedOptionIds: selectedAnswers[q.id] ?? [],
      }));
      const result = await apiClient.submitQuiz(
        quickQuiz.id,
        { answers: answersPayload },
        resolvedTz,
      );
      setSubmissionResult(result);

      try {
        const refreshedHistory = await apiClient.getPracticeHistory(10);
        setHistory(Array.isArray(refreshedHistory) ? refreshedHistory : []);
      } catch {
        // Non-fatal history refresh failure after successful graded submission
      }
    } catch (err) {
      if (isApiClientError(err)) {
        setSubmitError(err.message);
      } else {
        setSubmitError('Failed to submit quiz answers. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetake = () => {
    setSelectedAnswers({});
    setSubmissionResult(null);
    setSubmitError(null);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--color-navy)',
        color: 'var(--color-cream)',
        padding: '36px 24px 80px',
      }}
    >
      <div style={{ maxWidth: '920px', margin: '0 auto' }}>
        <header style={{ marginBottom: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <HelpCircle size={16} color="var(--color-orange)" />
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: 'var(--color-orange)',
              }}
            >
              Daily Practice & Assessments
            </span>
          </div>
          <h1
            className="font-heading"
            style={{
              fontSize: 'clamp(28px, 4vw, 38px)',
              fontWeight: 700,
              color: 'var(--color-cream)',
              marginBottom: '10px',
            }}
          >
            Diagnostic Assessments
          </h1>
          <p style={{ fontSize: '15px', lineHeight: 1.6, color: 'var(--color-muted)' }}>
            Complete today&apos;s scheduled daily quick quiz or practice assessments inside your
            enrolled courses. Standalone assessments are served via your authenticated daily
            practice schedule.
          </p>
        </header>

        {authLoading ? (
          <ApiStateView type="loading" title="Checking learner session..." />
        ) : !isAuthenticated ? (
          <Card
            style={{
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '28px',
            }}
          >
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}
            >
              <Lock size={20} color="var(--color-orange)" />
              <h2 className="font-heading" style={{ fontSize: '22px', fontWeight: 700 }}>
                Sign in to access Daily Diagnostic Quizzes
              </h2>
            </div>
            <p
              style={{
                fontSize: '14px',
                lineHeight: 1.65,
                color: 'var(--color-cream-muted)',
                marginBottom: '20px',
              }}
            >
              Diagnostic assessments and practice attempt history are personalized to your SOFE
              learner profile and graded server-side. Sign in to load today&apos;s scheduled quiz,
              or browse courses for lesson-embedded assessments.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <Link href="/login?next=%2Fquizzes">
                <Button variant="primary" size="md">
                  Sign in to Continue
                </Button>
              </Link>
              <Link href="/courses">
                <Button variant="secondary" size="md">
                  Browse Courses
                </Button>
              </Link>
            </div>
          </Card>
        ) : loading ? (
          <ApiStateView type="loading" title="Loading today's diagnostic assessment..." />
        ) : error ? (
          <ApiStateView
            type="error"
            title="Unable to load assessments"
            message={error}
            retry={() => void loadQuizzesData()}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {todayData?.streak && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '16px 20px',
                  borderRadius: '14px',
                  backgroundColor: 'var(--color-slate-card)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Flame size={18} color="var(--color-orange)" />
                  <span style={{ fontSize: '14px', fontWeight: 600 }}>
                    Current Streak: {todayData.streak.current} day
                    {todayData.streak.current === 1 ? '' : 's'}
                  </span>
                </div>
                <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                  Schedule Date: {todayData.dateKey}
                </span>
              </div>
            )}

            {isSuspended && (
              <div
                role="alert"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  padding: '14px 18px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#fca5a5',
                  fontSize: '13px',
                  lineHeight: 1.5,
                }}
              >
                <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>Account Suspended (Read-Only):</strong> You can review your quiz history
                  and question prompts, but quiz submissions are disabled while your account is
                  suspended.
                </div>
              </div>
            )}

            {/* Today's Featured Quick Quiz */}
            {quickQuiz ? (
              <Card
                style={{
                  backgroundColor: 'var(--color-slate-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '16px',
                  padding: '28px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    marginBottom: '20px',
                  }}
                >
                  <div>
                    <Badge variant="orange" size="sm">
                      Today&apos;s Quick Quiz
                    </Badge>
                    <h2
                      className="font-heading"
                      style={{ fontSize: '24px', fontWeight: 700, marginTop: '8px' }}
                    >
                      {quickQuiz.title}
                    </h2>
                  </div>
                  <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                    Passing Score: {quickQuiz.passingScorePercent}% · {questions.length} Question
                    {questions.length === 1 ? '' : 's'}
                  </span>
                </div>

                {submissionResult ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div
                      style={{
                        padding: '18px 20px',
                        borderRadius: '12px',
                        border: submissionResult.passed
                          ? '1px solid rgba(34, 197, 94, 0.35)'
                          : '1px solid rgba(239, 68, 68, 0.35)',
                        backgroundColor: submissionResult.passed
                          ? 'rgba(34, 197, 94, 0.08)'
                          : 'rgba(239, 68, 68, 0.08)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {submissionResult.passed ? (
                          <CheckCircle2 size={22} color="#4ade80" />
                        ) : (
                          <XCircle size={22} color="#f87171" />
                        )}
                        <div>
                          <div style={{ fontSize: '16px', fontWeight: 700 }}>
                            {submissionResult.passed ? 'Assessment Passed' : 'Keep Reviewing'} —{' '}
                            {submissionResult.score}%
                          </div>
                          <div style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                            {submissionResult.correctQuestions} of {submissionResult.totalQuestions}{' '}
                            questions correct
                            {submissionResult.pointsAwarded > 0
                              ? ` · +${submissionResult.pointsAwarded} points awarded`
                              : ''}
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleRetake}
                        iconLeft={<RefreshCw size={14} />}
                      >
                        Retake Assessment
                      </Button>
                    </div>

                    {submissionResult.questionsResult?.map((res, idx) => {
                      const matchedQuestion = questions.find((q) => q.id === res.questionId);
                      return (
                        <div
                          key={res.questionId}
                          style={{
                            padding: '14px 16px',
                            borderRadius: '12px',
                            border: '1px solid var(--color-border)',
                            backgroundColor: 'rgba(255,255,255,0.02)',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              marginBottom: '6px',
                              fontSize: '14px',
                              fontWeight: 600,
                            }}
                          >
                            {res.isCorrect ? (
                              <CheckCircle2 size={16} color="#4ade80" />
                            ) : (
                              <XCircle size={16} color="#f87171" />
                            )}
                            <span>
                              Q{idx + 1}.{' '}
                              {matchedQuestion?.text || res.questionText || res.questionId}
                            </span>
                          </div>
                          {res.explanation && (
                            <p
                              style={{
                                fontSize: '13px',
                                color: 'var(--color-muted)',
                                lineHeight: 1.5,
                              }}
                            >
                              {res.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => void handleSubmitQuiz(e)}
                    style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
                  >
                    {questions.map((question, idx) => {
                      const picked = selectedAnswers[question.id] ?? [];
                      return (
                        <fieldset
                          key={question.id}
                          style={{
                            border: '1px solid var(--color-border)',
                            borderRadius: '12px',
                            padding: '16px',
                            margin: 0,
                          }}
                        >
                          <legend
                            style={{
                              fontSize: '11px',
                              fontWeight: 600,
                              color: 'var(--color-gold)',
                              padding: '0 6px',
                            }}
                          >
                            Question {idx + 1} · {getQuestionTypeLabel(question.type)}
                          </legend>
                          <p
                            style={{
                              fontSize: '15px',
                              fontWeight: 600,
                              color: 'var(--color-cream)',
                              marginBottom: '12px',
                              lineHeight: 1.5,
                            }}
                          >
                            {question.text}
                          </p>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {question.options.map((opt) => {
                              const isSelected = picked.includes(opt.id);
                              return (
                                <label
                                  key={opt.id}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    padding: '10px 14px',
                                    borderRadius: '10px',
                                    border: isSelected
                                      ? '1px solid var(--color-orange)'
                                      : '1px solid var(--color-border)',
                                    backgroundColor: isSelected
                                      ? 'rgba(255, 132, 41, 0.12)'
                                      : 'rgba(255, 255, 255, 0.02)',
                                    cursor: isSuspended ? 'not-allowed' : 'pointer',
                                    fontSize: '14px',
                                  }}
                                >
                                  <input
                                    type={question.type === 'multi' ? 'checkbox' : 'radio'}
                                    name={`question-${question.id}`}
                                    checked={isSelected}
                                    disabled={isSuspended || submitting}
                                    onChange={() =>
                                      handleSelectOption(question.id, opt.id, question.type)
                                    }
                                  />
                                  <span>{opt.text}</span>
                                </label>
                              );
                            })}
                          </div>
                        </fieldset>
                      );
                    })}

                    {submitError && (
                      <div
                        role="alert"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          color: '#fca5a5',
                          fontSize: '13px',
                        }}
                      >
                        <AlertCircle size={16} />
                        <span>{submitError}</span>
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        disabled={isSuspended || submitting || !allQuestionsAnswered}
                      >
                        {submitting ? 'Grading Answers...' : 'Submit Assessment'}
                      </Button>
                    </div>
                  </form>
                )}
              </Card>
            ) : (
              <Card
                style={{
                  backgroundColor: 'var(--color-slate-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '16px',
                  padding: '28px',
                }}
              >
                <h2
                  className="font-heading"
                  style={{ fontSize: '22px', fontWeight: 700, marginBottom: '10px' }}
                >
                  No Standalone Daily Quiz Scheduled
                </h2>
                <p
                  style={{
                    fontSize: '14px',
                    lineHeight: 1.65,
                    color: 'var(--color-cream-muted)',
                    marginBottom: '18px',
                  }}
                >
                  There is no published standalone Quick Quiz scheduled in today&apos;s practice
                  feed right now. Lesson-specific quizzes remain available directly inside your
                  enrolled courses.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                  <Link href="/courses">
                    <Button variant="primary" size="md" iconRight={<ArrowRight size={15} />}>
                      Explore Course Quizzes
                    </Button>
                  </Link>
                  <Link href="/dashboard">
                    <Button variant="secondary" size="md">
                      Go to Dashboard
                    </Button>
                  </Link>
                </div>
              </Card>
            )}

            {/* Recent Practice Quiz Attempts */}
            <Card
              style={{
                backgroundColor: 'var(--color-slate-card)',
                border: '1px solid var(--color-border)',
                borderRadius: '16px',
                padding: '24px',
              }}
            >
              <div
                style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}
              >
                <History size={18} color="var(--color-gold)" />
                <h2 className="font-heading" style={{ fontSize: '20px', fontWeight: 700 }}>
                  Recent Quiz Attempt History
                </h2>
              </div>

              {history.length === 0 ? (
                <p style={{ fontSize: '14px', color: 'var(--color-muted)' }}>
                  No practice quiz attempts recorded yet.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {history.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        padding: '12px 16px',
                        borderRadius: '10px',
                        border: '1px solid var(--color-border)',
                        backgroundColor: 'rgba(255, 255, 255, 0.02)',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: 600 }}>{item.quizTitle}</div>
                        <div style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                          {new Date(item.completedAt).toLocaleDateString()} · {item.quizKind}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Badge variant={item.passed ? 'orange' : 'slate'} size="sm">
                          {item.score}% · {item.passed ? 'Passed' : 'Attempted'}
                        </Badge>
                        {item.pointsAwarded > 0 && (
                          <span
                            style={{
                              fontSize: '12px',
                              color: 'var(--color-gold)',
                              fontWeight: 600,
                            }}
                          >
                            +{item.pointsAwarded} pts
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
