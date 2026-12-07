'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  FolderOpen,
  HelpCircle,
  Lock,
  Menu,
  Play,
  ShieldAlert,
  Unlock,
  X,
} from 'lucide-react';
import { AuthGuard } from '../../../../components/auth/AuthGuard';
import { LessonProgressCard } from '../../../../components/learn/LessonProgressCard';
import { LessonQuizCard } from '../../../../components/learn/LessonQuizCard';
import { LessonReadingView } from '../../../../components/learn/LessonReadingView';
import { LessonResourcesList } from '../../../../components/learn/LessonResourcesList';
import {
  LessonVideoPlayer,
  type LessonVideoProgressEvent,
} from '../../../../components/learn/LessonVideoPlayer';
import { ApiStateView } from '../../../../components/ui/ApiStateView';
import { Badge } from '../../../../components/ui/Badge';
import { Button } from '../../../../components/ui/Button';
import { Card } from '../../../../components/ui/Card';
import { Skeleton, SkeletonCard } from '../../../../components/ui/Skeleton';
import {
  apiClient,
  isApiClientError,
  type ApiCourse,
  type ApiCourseCurriculum,
  type ApiCourseResourceItem,
  type ApiCurriculumLesson,
  type ApiEnrollment,
  type ApiEnrollmentProgressSummary,
  type ApiLessonDetailResponse,
  type ApiLessonProgress,
  type ApiLessonQuizSubmissionResponse,
  type LessonProgressUpdate,
  type LessonType,
} from '../../../../lib/api-client';
import { useAuth } from '../../../../lib/auth-context';
import {
  getEntityId,
  resolveAdjacentLessons,
  sortModulesAndLessons,
  toNonNegativeInt,
  clampPercent,
} from '../../../../lib/learning-helpers';

function getLessonIcon(type: LessonType) {
  switch (type) {
    case 'video':
      return <Play size={12} fill="currentColor" />;
    case 'quiz':
      return <HelpCircle size={12} />;
    case 'resource':
      return <FolderOpen size={12} />;
    case 'reading':
    default:
      return <FileText size={12} />;
  }
}

function formatDuration(durationSec?: number): string | null {
  if (!durationSec || durationSec <= 0) return null;
  const mins = Math.max(1, Math.round(durationSec / 60));
  return `${mins} min`;
}

function matchesCourse(course: ApiCourse, courseId: string): boolean {
  return (
    (Boolean(course.id) && course.id === courseId) ||
    (Boolean(course._id) && course._id === courseId)
  );
}

function ClassroomContent() {
  const params = useParams();
  const courseSlug = typeof params?.courseSlug === 'string' ? params.courseSlug : '';
  const lessonId = typeof params?.lessonId === 'string' ? params.lessonId : '';
  const { isAuthenticated, isSuspended, loading: authLoading } = useAuth();

  const [course, setCourse] = useState<ApiCourse | null>(null);
  const [lessonDetail, setLessonDetail] = useState<ApiLessonDetailResponse | null>(null);
  const [lessonProgress, setLessonProgress] = useState<ApiLessonProgress | null>(null);
  const [enrollmentProgress, setEnrollmentProgress] = useState<ApiEnrollmentProgressSummary | null>(
    null,
  );
  const [courseCompleted, setCourseCompleted] = useState<boolean>(false);
  const [curriculum, setCurriculum] = useState<ApiCourseCurriculum | null>(null);
  const [courseResources, setCourseResources] = useState<ApiCourseResourceItem[]>([]);
  const [resourcesRestricted, setResourcesRestricted] = useState<boolean>(false);
  const [isEnrolled, setIsEnrolled] = useState<boolean>(false);

  const [savingProgress, setSavingProgress] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [errorState, setErrorState] = useState<{
    kind: 'not_found' | 'course_mismatch' | 'enrollment_required' | 'error';
    message: string;
  } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  const activeLessonKeyRef = useRef<string>('');
  const inFlightSaveRef = useRef<boolean>(false);
  const pendingSaveRef = useRef<LessonProgressUpdate | null>(null);
  const lastFailedPayloadRef = useRef<LessonProgressUpdate | null>(null);
  const courseIdRef = useRef<string>('');
  const isEnrolledRef = useRef<boolean>(false);

  const loadLessonData = useCallback(async () => {
    if (!courseSlug || !lessonId) {
      setErrorState({
        kind: 'not_found',
        message: 'Course or lesson identifier is missing from the URL.',
      });
      setLoading(false);
      return;
    }

    if (authLoading || !isAuthenticated) {
      return;
    }

    const requestKey = `${courseSlug}:${lessonId}`;
    activeLessonKeyRef.current = requestKey;
    inFlightSaveRef.current = false;
    pendingSaveRef.current = null;
    lastFailedPayloadRef.current = null;

    setLoading(true);
    setErrorState(null);
    setCourse(null);
    setLessonDetail(null);
    setLessonProgress(null);
    setEnrollmentProgress(null);
    setCourseCompleted(false);
    setCurriculum(null);
    setCourseResources([]);
    setResourcesRestricted(false);
    setIsEnrolled(false);
    setSaveError(null);
    setLastSavedAt(null);

    let loadedCourse: ApiCourse;
    try {
      const courseRes = await apiClient.getCourseBySlug(courseSlug);
      if (activeLessonKeyRef.current !== requestKey) return;
      loadedCourse = courseRes.data;
      setCourse(loadedCourse);
    } catch (err) {
      if (activeLessonKeyRef.current !== requestKey) return;
      if (isApiClientError(err) && (err.isNotFound || err.code === 'COURSE_NOT_FOUND')) {
        setErrorState({
          kind: 'not_found',
          message: `The course "${courseSlug}" was not found or is not published.`,
        });
      } else {
        setErrorState({
          kind: 'error',
          message: isApiClientError(err)
            ? err.message
            : 'Unable to load course details from the backend.',
        });
      }
      setLoading(false);
      return;
    }

    try {
      const lessonRes = await apiClient.getLesson(lessonId);
      if (activeLessonKeyRef.current !== requestKey) return;
      const detail = lessonRes.data;

      if (!matchesCourse(loadedCourse, detail.lesson.courseId)) {
        setErrorState({
          kind: 'course_mismatch',
          message: 'This lesson does not belong to the requested course.',
        });
        setLoading(false);
        return;
      }

      setLessonDetail(detail);
      setLessonProgress(detail.progress || null);

      const resolvedCourseId = loadedCourse.id || loadedCourse._id || loadedCourse.slug;
      courseIdRef.current = resolvedCourseId;

      const [resourcesResult, enrollmentsResult] = await Promise.allSettled([
        apiClient.getCourseResources(resolvedCourseId),
        apiClient.getEnrollments(),
      ]);
      if (activeLessonKeyRef.current !== requestKey) return;

      if (resourcesResult.status === 'fulfilled') {
        const rawList = resourcesResult.value.data?.resources || [];
        setCourseResources(rawList);
      } else if (
        isApiClientError(resourcesResult.reason) &&
        resourcesResult.reason.isEnrollmentRequired
      ) {
        setResourcesRestricted(true);
      }

      let matchedEnrollment: ApiEnrollment | null = null;
      if (enrollmentsResult.status === 'fulfilled') {
        const list = Array.isArray(enrollmentsResult.value.data)
          ? enrollmentsResult.value.data
          : [];
        matchedEnrollment =
          list.find((e) => {
            if (e.status !== 'active' && e.status !== 'completed') return false;
            if (typeof e.courseId === 'string') {
              return matchesCourse(loadedCourse, e.courseId);
            }
            if (e.courseId && typeof e.courseId === 'object') {
              return (
                e.courseId.slug === loadedCourse.slug ||
                (e.courseId.id ? matchesCourse(loadedCourse, e.courseId.id) : false) ||
                (e.courseId._id ? matchesCourse(loadedCourse, e.courseId._id) : false)
              );
            }
            return false;
          }) || null;
      }

      const enrolled = Boolean(matchedEnrollment);
      isEnrolledRef.current = enrolled;
      setIsEnrolled(enrolled);

      if (matchedEnrollment) {
        setCourseCompleted(matchedEnrollment.status === 'completed');
        if (matchedEnrollment.progress) {
          setEnrollmentProgress({
            completedLessonCount: matchedEnrollment.progress.completedLessonCount ?? 0,
            percent: matchedEnrollment.progress.percent ?? 0,
            lastAccessedAt: matchedEnrollment.progress.lastAccessedAt,
            lastLessonId:
              typeof matchedEnrollment.progress.lastLessonId === 'string'
                ? matchedEnrollment.progress.lastLessonId
                : getEntityId(matchedEnrollment.progress.lastLessonId) || undefined,
          });
        }

        // Only call enrollment-protected /curriculum endpoint for enrolled learners.
        // Preview learners use public course outline data from getCourseBySlug.
        try {
          const curriculumRes = await apiClient.getCourseCurriculum(resolvedCourseId);
          if (activeLessonKeyRef.current === requestKey) {
            setCurriculum(curriculumRes.data);
          }
        } catch {
          // Fall back gracefully to public course outline if curriculum fails
        }
      }
    } catch (err) {
      if (activeLessonKeyRef.current !== requestKey) return;
      if (isApiClientError(err)) {
        if (err.isEnrollmentRequired) {
          setErrorState({
            kind: 'enrollment_required',
            message: err.message || 'Enrollment is required to access this lesson.',
          });
        } else if (err.isNotFound) {
          setErrorState({
            kind: 'not_found',
            message: err.message || 'Lesson not found or not published.',
          });
        } else {
          setErrorState({
            kind: 'error',
            message: err.message,
          });
        }
      } else {
        setErrorState({
          kind: 'error',
          message: 'Unable to load lesson content right now.',
        });
      }
    } finally {
      if (activeLessonKeyRef.current === requestKey) {
        setLoading(false);
      }
    }
  }, [courseSlug, lessonId, authLoading, isAuthenticated]);

  useEffect(() => {
    void loadLessonData();
  }, [loadLessonData]);

  const refreshCurriculumIfEnrolled = useCallback(async (requestKey: string) => {
    if (!isEnrolledRef.current || !courseIdRef.current) return;
    try {
      const curriculumRes = await apiClient.getCourseCurriculum(courseIdRef.current);
      if (activeLessonKeyRef.current === requestKey) {
        setCurriculum(curriculumRes.data);
      }
    } catch {
      // Ignore non-blocking curriculum refresh failures
    }
  }, []);

  const persistProgress = useCallback(
    async (payload: LessonProgressUpdate) => {
      if (!lessonDetail?.lesson || isSuspended) return;
      if (lessonDetail.lesson.type === 'quiz') {
        // Backend rejects direct completion on quiz lessons; quizzes update progress via /quiz/submit.
        return;
      }

      const targetLessonId = lessonDetail.lesson._id || lessonDetail.lesson.id || lessonId;
      const requestKey = `${courseSlug}:${lessonId}`;

      const normalized: LessonProgressUpdate = {
        watchedSec: toNonNegativeInt(payload.watchedSec),
        percent: clampPercent(payload.percent),
        completed: Boolean(payload.completed),
      };

      if (inFlightSaveRef.current) {
        const prevPending = pendingSaveRef.current;
        pendingSaveRef.current = {
          watchedSec: normalized.watchedSec,
          percent: prevPending
            ? Math.max(prevPending.percent, normalized.percent)
            : normalized.percent,
          completed: Boolean(prevPending?.completed || normalized.completed),
        };
        return;
      }

      inFlightSaveRef.current = true;
      setSavingProgress(true);
      setSaveError(null);

      try {
        const res = await apiClient.updateLessonProgress(targetLessonId, normalized);
        if (activeLessonKeyRef.current !== requestKey) return;

        lastFailedPayloadRef.current = null;
        setLessonProgress(res.data.progress);
        if (res.data.enrollmentProgress) {
          setEnrollmentProgress(res.data.enrollmentProgress);
        }
        setCourseCompleted(Boolean(res.data.courseCompleted));
        setLastSavedAt(Date.now());
        void refreshCurriculumIfEnrolled(requestKey);
      } catch (err) {
        if (activeLessonKeyRef.current !== requestKey) return;
        if (isApiClientError(err) && err.isSuspended) {
          pendingSaveRef.current = null;
          lastFailedPayloadRef.current = null;
          setSaveError(err.message || 'Suspended accounts cannot save progress.');
        } else {
          lastFailedPayloadRef.current = normalized;
          setSaveError(
            isApiClientError(err) ? err.message : 'Network error while saving lesson progress.',
          );
        }
      } finally {
        inFlightSaveRef.current = false;
        if (activeLessonKeyRef.current === requestKey) {
          setSavingProgress(false);
        }

        const nextQueued = pendingSaveRef.current;
        pendingSaveRef.current = null;
        if (nextQueued && activeLessonKeyRef.current === requestKey && !isSuspended) {
          void persistProgress(nextQueued);
        }
      }
    },
    [lessonDetail, lessonId, courseSlug, isSuspended, refreshCurriculumIfEnrolled],
  );

  const handleVideoProgressCheckpoint = useCallback(
    (event: LessonVideoProgressEvent) => {
      void persistProgress({
        watchedSec: event.watchedSec,
        percent: event.percent,
        completed: event.completed,
      });
    },
    [persistProgress],
  );

  const handleMarkReadingComplete = useCallback(() => {
    if (isSuspended || !lessonDetail?.lesson || lessonDetail.lesson.type === 'quiz') return;
    void persistProgress({
      watchedSec: toNonNegativeInt(lessonProgress?.watchedSec ?? 0),
      percent: 100,
      completed: true,
    });
  }, [isSuspended, lessonDetail, lessonProgress?.watchedSec, persistProgress]);

  const handleRetrySave = useCallback(() => {
    if (isSuspended || !lastFailedPayloadRef.current) return;
    void persistProgress(lastFailedPayloadRef.current);
  }, [isSuspended, persistProgress]);

  const handleQuizSubmissionSuccess = useCallback(
    (submission: ApiLessonQuizSubmissionResponse) => {
      const requestKey = `${courseSlug}:${lessonId}`;
      setLessonProgress(submission.progress);
      if (submission.enrollmentProgress) {
        setEnrollmentProgress(submission.enrollmentProgress);
      }
      setCourseCompleted(Boolean(submission.courseCompleted));
      setSaveError(null);
      setLastSavedAt(Date.now());
      void refreshCurriculumIfEnrolled(requestKey);
    },
    [courseSlug, lessonId, refreshCurriculumIfEnrolled],
  );

  const effectiveModules = useMemo(() => {
    if (isEnrolled && curriculum?.modules?.length) {
      return sortModulesAndLessons(curriculum.modules);
    }
    return sortModulesAndLessons(course?.modules || []);
  }, [isEnrolled, curriculum, course]);

  const resolvedLessonId = lessonDetail?.lesson?._id || lessonDetail?.lesson?.id || lessonId;

  const navigation = useMemo(
    () => resolveAdjacentLessons(effectiveModules, resolvedLessonId, isEnrolled),
    [effectiveModules, resolvedLessonId, isEnrolled],
  );

  const curriculumLessonStatusMap = useMemo(() => {
    const map = new Map<string, ApiCurriculumLesson>();
    if (!curriculum?.modules) return map;
    for (const mod of curriculum.modules) {
      for (const les of mod.lessons || []) {
        map.set(les.id, les);
      }
    }
    return map;
  }, [curriculum]);

  if (loading) {
    return (
      <div
        className="container"
        role="status"
        aria-label="Loading lesson"
        style={{ padding: '40px 16px', display: 'flex', flexDirection: 'column', gap: '24px' }}
      >
        <Skeleton width="260px" height="24px" />
        <div style={{ width: '100%', aspectRatio: '16 / 9', maxHeight: '420px' }}>
          <Skeleton width="100%" height="100%" borderRadius="var(--radius-xl)" />
        </div>
        <SkeletonCard lines={4} />
      </div>
    );
  }

  if (errorState?.kind === 'enrollment_required') {
    return (
      <div className="container" style={{ padding: '64px 16px' }}>
        <Card
          variant="elevated"
          style={{
            maxWidth: '540px',
            margin: '0 auto',
            padding: '36px 28px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: 'rgba(217, 144, 69, 0.14)',
              color: 'var(--color-gold)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Lock size={22} />
          </div>
          <Badge variant="gold" size="sm">
            Enrollment Required
          </Badge>
          <h1 className="font-heading" style={{ fontSize: '24px', color: 'var(--color-cream)' }}>
            Lesson Locked
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.6 }}>
            {errorState.message}
          </p>
          <Link href={`/courses/${encodeURIComponent(courseSlug)}`}>
            <Button variant="primary" size="md">
              Go to Course &amp; Enroll
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (errorState?.kind === 'not_found' || errorState?.kind === 'course_mismatch') {
    return (
      <div className="container" style={{ padding: '64px 16px' }}>
        <Card
          variant="elevated"
          style={{
            maxWidth: '540px',
            margin: '0 auto',
            padding: '36px 28px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <h1 className="font-heading" style={{ fontSize: '24px', color: 'var(--color-cream)' }}>
            {errorState.kind === 'course_mismatch'
              ? 'Lesson Does Not Belong to Course'
              : 'Lesson Not Found'}
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.6 }}>
            {errorState.message}
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
            {course ? (
              <Link href={`/courses/${encodeURIComponent(courseSlug)}`}>
                <Button variant="primary" size="md">
                  Return to Course Syllabus
                </Button>
              </Link>
            ) : (
              <Link href="/courses">
                <Button variant="primary" size="md">
                  Browse Courses
                </Button>
              </Link>
            )}
          </div>
        </Card>
      </div>
    );
  }

  if (errorState?.kind === 'error' || !course || !lessonDetail) {
    return (
      <div className="container" style={{ padding: '64px 16px' }}>
        <ApiStateView
          type="error"
          title="Unable to Load Lesson"
          message={errorState?.message || 'An unexpected error occurred loading this lesson.'}
          retry={() => void loadLessonData()}
        />
      </div>
    );
  }

  const { lesson, quiz } = lessonDetail;
  const durationLabel = formatDuration(lesson.durationSec);
  const previousLessonHref = navigation.previousLesson
    ? `/learn/${encodeURIComponent(course.slug)}/${encodeURIComponent(navigation.previousLesson.lessonId)}`
    : null;
  const nextLessonHref = navigation.nextLesson
    ? `/learn/${encodeURIComponent(course.slug)}/${encodeURIComponent(navigation.nextLesson.lessonId)}`
    : null;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: 'calc(100vh - var(--header-height))',
        backgroundColor: 'var(--color-navy)',
      }}
    >
      {/* Top Classroom Breadcrumb & Status Bar */}
      <div
        style={{
          borderBottom: '1px solid var(--color-border)',
          backgroundColor: 'var(--color-slate-card)',
          padding: '12px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <Link
            href={`/courses/${encodeURIComponent(course.slug)}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '13px',
              color: 'var(--color-muted)',
              flexShrink: 0,
            }}
          >
            <ArrowLeft size={14} />
            <span className="desktop-back-text">Course Syllabus</span>
          </Link>
          <span style={{ color: 'var(--color-border-subtle)' }}>|</span>
          <span
            className="font-heading"
            style={{
              fontSize: '15px',
              fontWeight: 700,
              color: 'var(--color-cream)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {course.title}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          {lesson.isFreePreview && !isEnrolled && (
            <Badge variant="gold" size="sm">
              Free Preview
            </Badge>
          )}
          {isSuspended && (
            <Badge variant="orange" size="sm">
              Read-Only Mode
            </Badge>
          )}
          <button
            type="button"
            aria-label="Toggle curriculum panel"
            onClick={() => setSidebarOpen((prev) => !prev)}
            style={{
              display: 'none',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--color-slate-raised)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-cream)',
              fontSize: '13px',
              cursor: 'pointer',
            }}
            className="mobile-curriculum-btn"
          >
            {sidebarOpen ? <X size={15} /> : <Menu size={15} />}
            <span>Syllabus</span>
          </button>
        </div>
      </div>

      {/* Main Classroom Workspace */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {/* Left Viewport: Player, Progress, Content & Navigation */}
        <main
          style={{
            flex: 1,
            padding: '28px clamp(16px, 3vw, 40px) 64px',
            maxWidth: '1040px',
            margin: '0 auto',
            width: '100%',
            overflowY: 'auto',
          }}
        >
          {/* Lesson Header */}
          <div style={{ marginBottom: '20px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
                marginBottom: '8px',
              }}
            >
              {navigation.currentModule && (
                <span className="eyebrow">{navigation.currentModule.title}</span>
              )}
              <Badge variant="slate" size="sm">
                {lesson.type}
              </Badge>
              {durationLabel && (
                <span
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-muted)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Clock size={12} color="var(--color-orange)" />
                  {durationLabel}
                </span>
              )}
              {navigation.currentPosition > 0 && (
                <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                  Session {navigation.currentPosition} of {navigation.totalPublishedLessons}
                </span>
              )}
            </div>

            <h1
              className="font-heading"
              style={{
                fontSize: 'clamp(1.5rem, 2.7vw, 2.1rem)',
                fontWeight: 700,
                color: 'var(--color-cream)',
                lineHeight: 1.25,
              }}
            >
              {lesson.title}
            </h1>
          </div>

          {isSuspended && (
            <div
              role="status"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 14px',
                marginBottom: '20px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(255, 132, 41, 0.1)',
                border: '1px solid rgba(255, 132, 41, 0.35)',
                fontSize: '12px',
                color: 'var(--color-cream)',
              }}
            >
              <ShieldAlert size={15} color="var(--color-orange)" style={{ flexShrink: 0 }} />
              <span>
                Suspended account read-only session. Reading and resource viewing are available;
                progress writes and quiz submissions are disabled.
              </span>
            </div>
          )}

          {/* Type-Specific Lesson Body */}
          {lesson.type === 'video' && (
            <LessonVideoPlayer
              lessonId={resolvedLessonId}
              title={lesson.title}
              playbackId={lesson.video?.mux?.playbackId}
              muxStatus={lesson.video?.mux?.status}
              posterUrl={course.thumbnailUrl}
              initialWatchedSec={lessonProgress?.watchedSec ?? 0}
              initialPercent={lessonProgress?.percent ?? 0}
              initialCompleted={lessonProgress?.status === 'completed'}
              saveDisabled={isSuspended}
              onProgressCheckpoint={handleVideoProgressCheckpoint}
            />
          )}

          {/* Persistent Lesson Progress Summary & Controls */}
          <LessonProgressCard
            lessonType={lesson.type}
            progress={lessonProgress}
            enrollmentProgress={enrollmentProgress}
            isEnrolled={isEnrolled}
            courseCompleted={courseCompleted}
            isSuspended={isSuspended}
            saving={savingProgress}
            saveError={saveError}
            lastSavedAt={lastSavedAt}
            onMarkComplete={
              lesson.type === 'reading' || lesson.type === 'resource'
                ? handleMarkReadingComplete
                : undefined
            }
            onRetrySave={lastFailedPayloadRef.current ? handleRetrySave : undefined}
            nextLessonHref={nextLessonHref}
            nextLessonTitle={navigation.nextLesson?.lesson.title || null}
          />

          {lesson.type === 'reading' && <LessonReadingView bodyHtml={lesson.reading?.bodyHtml} />}

          {lesson.type === 'quiz' && (
            <LessonQuizCard
              lessonId={resolvedLessonId}
              courseSlug={course.slug}
              quiz={quiz}
              existingProgress={lessonProgress}
              isSuspended={isSuspended}
              onSubmissionSuccess={handleQuizSubmissionSuccess}
              nextLessonHref={nextLessonHref}
              nextLessonTitle={navigation.nextLesson?.lesson.title || null}
            />
          )}

          {/* Reading notes if attached on non-reading lesson */}
          {lesson.type !== 'reading' && lesson.reading?.bodyHtml && (
            <LessonReadingView bodyHtml={lesson.reading.bodyHtml} />
          )}

          {/* Real Resources Section */}
          <LessonResourcesList
            lessonId={resolvedLessonId}
            lessonResources={lesson.resource?.resources}
            courseResources={courseResources}
            resourcesRestricted={resourcesRestricted}
          />

          {/* Previous / Next Curriculum Navigation */}
          <nav
            aria-label="Lesson navigation"
            style={{
              marginTop: '28px',
              paddingTop: '22px',
              borderTop: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'stretch',
              justifyContent: 'space-between',
              gap: '14px',
              flexWrap: 'wrap',
            }}
          >
            {previousLessonHref && navigation.previousLesson ? (
              <Link
                href={previousLessonHref}
                style={{
                  flex: '1 1 240px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-lg)',
                  backgroundColor: 'var(--color-slate-card)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-cream)',
                }}
              >
                <ArrowLeft size={16} color="var(--color-orange)" style={{ flexShrink: 0 }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                  <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                    Previous Lesson
                  </span>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {navigation.previousLesson.lesson.title}
                  </span>
                </div>
              </Link>
            ) : (
              <div
                style={{
                  flex: '1 1 240px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-lg)',
                  backgroundColor: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--color-border-subtle)',
                  color: 'var(--color-muted)',
                  fontSize: '12px',
                }}
              >
                <span>Start of Accessible Course Lessons</span>
              </div>
            )}

            {nextLessonHref && navigation.nextLesson ? (
              <Link
                href={nextLessonHref}
                style={{
                  flex: '1 1 240px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  textAlign: 'right',
                  gap: '10px',
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-lg)',
                  backgroundColor: 'var(--color-slate-card)',
                  border: '1px solid rgba(255, 132, 41, 0.35)',
                  color: 'var(--color-cream)',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                  <span style={{ fontSize: '11px', color: 'var(--color-orange)' }}>
                    Next Lesson
                  </span>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {navigation.nextLesson.lesson.title}
                  </span>
                </div>
                <ArrowRight size={16} color="var(--color-orange)" style={{ flexShrink: 0 }} />
              </Link>
            ) : navigation.nextLockedLesson ? (
              <div
                style={{
                  flex: '1 1 240px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-lg)',
                  backgroundColor: 'rgba(217, 144, 69, 0.08)',
                  border: '1px solid rgba(217, 144, 69, 0.3)',
                  fontSize: '12px',
                  color: 'var(--color-cream)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <Lock size={14} color="var(--color-gold)" style={{ flexShrink: 0 }} />
                  <span>
                    Next lesson ({navigation.nextLockedLesson.lesson.title}) requires enrollment.
                  </span>
                </div>
                <Link href={`/courses/${encodeURIComponent(course.slug)}`}>
                  <Button type="button" variant="secondary" size="sm">
                    Enroll
                  </Button>
                </Link>
              </div>
            ) : (
              <Link
                href={`/courses/${encodeURIComponent(course.slug)}`}
                style={{
                  flex: '1 1 240px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '8px',
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-lg)',
                  backgroundColor: 'var(--color-slate-card)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-cream)',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                <span>End of Syllabus · Return to Course Overview</span>
                <ArrowRight size={14} color="var(--color-orange)" />
              </Link>
            )}
          </nav>
        </main>

        {/* Right Syllabus Context Panel */}
        <aside
          aria-label="Course curriculum"
          style={{
            width: '330px',
            backgroundColor: 'var(--color-slate-card)',
            borderLeft: '1px solid var(--color-border)',
            padding: '24px 20px',
            overflowY: 'auto',
            flexShrink: 0,
          }}
          className={`classroom-curriculum-panel ${sidebarOpen ? 'open' : ''}`}
        >
          <div style={{ marginBottom: '18px' }}>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '4px' }}>
              Course Outline
            </span>
            <h2
              className="font-heading"
              style={{ fontSize: '17px', color: 'var(--color-cream)', fontWeight: 700 }}
            >
              {course.title}
            </h2>
            {isEnrolled && enrollmentProgress ? (
              <p style={{ fontSize: '11px', color: 'var(--color-muted)', marginTop: '4px' }}>
                {enrollmentProgress.percent}% complete · {enrollmentProgress.completedLessonCount}{' '}
                {enrollmentProgress.completedLessonCount === 1 ? 'lesson' : 'lessons'} finished
              </p>
            ) : !isEnrolled ? (
              <p style={{ fontSize: '11px', color: 'var(--color-gold)', marginTop: '4px' }}>
                Preview mode — enroll on the course page to unlock all lessons.
              </p>
            ) : null}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {effectiveModules.map((mod, mIdx) => {
              const modId = getEntityId(mod as { id?: string; _id?: string }) || String(mIdx);
              return (
                <div key={modId} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      color: 'var(--color-gold)',
                      fontWeight: 700,
                    }}
                  >
                    {mod.title}
                  </span>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {(mod.lessons || []).map((les) => {
                      const lesId = getEntityId(les as { id?: string; _id?: string });
                      const isCurrent = lesId === resolvedLessonId;
                      const canOpen = Boolean(lesId) && (isEnrolled || Boolean(les.isFreePreview));
                      const dur = formatDuration(les.durationSec);
                      const progEntry = curriculumLessonStatusMap.get(lesId);
                      const isLessonDone =
                        isCurrent && lessonProgress
                          ? lessonProgress.status === 'completed'
                          : progEntry?.status === 'completed';

                      if (!canOpen) {
                        return (
                          <div
                            key={lesId || les.title}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '8px',
                              padding: '8px 12px',
                              borderRadius: 'var(--radius-md)',
                              color: 'var(--color-muted)',
                              fontSize: '12px',
                              opacity: 0.75,
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                minWidth: 0,
                              }}
                            >
                              <Lock size={12} style={{ flexShrink: 0 }} />
                              <span
                                style={{
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {les.title}
                              </span>
                            </div>
                            {dur && <span style={{ fontSize: '10px', flexShrink: 0 }}>{dur}</span>}
                          </div>
                        );
                      }

                      return (
                        <Link
                          key={lesId}
                          href={`/learn/${encodeURIComponent(course.slug)}/${encodeURIComponent(lesId)}`}
                          onClick={() => setSidebarOpen(false)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            padding: '8px 12px',
                            borderRadius: 'var(--radius-md)',
                            backgroundColor: isCurrent ? 'rgba(255, 132, 41, 0.14)' : 'transparent',
                            border: isCurrent
                              ? '1px solid rgba(255, 132, 41, 0.35)'
                              : '1px solid transparent',
                            color: isCurrent ? 'var(--color-orange)' : 'var(--color-cream)',
                            fontSize: '12px',
                            fontWeight: isCurrent ? 600 : 400,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              minWidth: 0,
                            }}
                          >
                            <span
                              style={{
                                color: isLessonDone
                                  ? 'var(--color-success)'
                                  : isCurrent
                                    ? 'var(--color-orange)'
                                    : 'var(--color-muted)',
                                flexShrink: 0,
                              }}
                            >
                              {isLessonDone ? <CheckCircle2 size={13} /> : getLessonIcon(les.type)}
                            </span>
                            <span
                              style={{
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {les.title}
                            </span>
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              flexShrink: 0,
                            }}
                          >
                            {les.isFreePreview && !isEnrolled && (
                              <Unlock size={11} color="var(--color-gold)" />
                            )}
                            {dur && (
                              <span style={{ fontSize: '10px', color: 'var(--color-muted)' }}>
                                {dur}
                              </span>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      <style jsx global>{`
        @media (max-width: 1024px) {
          .mobile-curriculum-btn {
            display: inline-flex !important;
          }
          .classroom-curriculum-panel {
            position: fixed;
            top: var(--header-height);
            right: -350px;
            bottom: 0;
            z-index: 50;
            width: 310px !important;
            transition: right 0.25s cubic-bezier(0.16, 1, 0.3, 1);
            box-shadow: var(--shadow-elevated);
          }
          .classroom-curriculum-panel.open {
            right: 0 !important;
          }
        }
        @media (max-width: 640px) {
          .desktop-back-text {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}

export default function ClassroomPage() {
  return (
    <Suspense fallback={null}>
      <AuthGuard>
        <ClassroomContent />
      </AuthGuard>
    </Suspense>
  );
}
