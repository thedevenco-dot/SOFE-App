'use client';

import React from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, BookOpen, Compass, Play, RefreshCw } from 'lucide-react';
import type { ApiContinueLearningData, ApiCourse, ApiEnrollment } from '../../lib/api-client';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';
import { SkeletonCard } from '../ui/Skeleton';
import { CourseCard } from '../cards/CourseCard';

export interface ContinueAndEnrollmentsSectionProps {
  continueData: ApiContinueLearningData | null;
  continueLoading: boolean;
  continueError: string | null;
  onRetryContinue: () => void;

  enrollments: ApiEnrollment[];
  enrollmentsLoading: boolean;
  enrollmentsError: string | null;
  onRetryEnrollments: () => void;

  catalogCourses: ApiCourse[];
  catalogLoading: boolean;
  catalogError: string | null;
}

function getCourseFromEnrollment(enrollment: ApiEnrollment): ApiCourse | null {
  if (enrollment.courseId && typeof enrollment.courseId === 'object') {
    return enrollment.courseId;
  }
  return null;
}

function getLessonIdFromEnrollment(enrollment: ApiEnrollment): string | null {
  const ref = enrollment.progress?.lastLessonId;
  if (!ref) return null;
  if (typeof ref === 'string') return ref;
  const maybeStatus = (ref as { status?: string }).status;
  if (maybeStatus && maybeStatus !== 'published') return null;
  return ref.id || ref._id || null;
}

export function ContinueAndEnrollmentsSection({
  continueData,
  continueLoading,
  continueError,
  onRetryContinue,
  enrollments,
  enrollmentsLoading,
  enrollmentsError,
  onRetryEnrollments,
  catalogCourses,
  catalogLoading,
  catalogError,
}: ContinueAndEnrollmentsSectionProps) {
  // Resolve course details for /courses/continue using enrolled or catalog courses
  const matchedCourse = React.useMemo(() => {
    if (!continueData?.courseId) return null;
    for (const enr of enrollments) {
      const c = getCourseFromEnrollment(enr);
      if (c && (c.id === continueData.courseId || c._id === continueData.courseId)) {
        return c;
      }
    }
    return (
      catalogCourses.find(
        (c) => c.id === continueData.courseId || c._id === continueData.courseId,
      ) || null
    );
  }, [continueData, enrollments, catalogCourses]);

  const continueLessonId = continueData?.lesson?.id || continueData?.lesson?._id;
  const continueHref =
    matchedCourse?.slug && continueLessonId
      ? `/learn/${matchedCourse.slug}/${continueLessonId}`
      : matchedCourse?.slug
        ? `/courses/${matchedCourse.slug}`
        : '/courses';

  const continuePercent = continueData?.progress?.percent ?? 0;

  const enrolledCourseIds = React.useMemo(() => {
    const ids = new Set<string>();
    for (const e of enrollments) {
      if (typeof e.courseId === 'string') {
        ids.add(e.courseId);
      } else if (e.courseId) {
        if (e.courseId.id) ids.add(e.courseId.id);
        if (e.courseId._id) ids.add(e.courseId._id);
      }
    }
    return ids;
  }, [enrollments]);

  const recommendedCourses = React.useMemo(
    () =>
      catalogCourses.filter(
        (c) => !enrolledCourseIds.has(c.id) && !(c._id && enrolledCourseIds.has(c._id)),
      ),
    [catalogCourses, enrolledCourseIds],
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '36px', marginBottom: '40px' }}>
      {/* CONTINUE LEARNING */}
      <section aria-label="Continue Learning">
        {continueLoading ? (
          <SkeletonCard lines={3} />
        ) : continueError ? (
          <Card
            style={{
              padding: '22px 24px',
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid rgba(255, 92, 92, 0.35)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <AlertCircle size={18} color="var(--color-error)" />
              <div>
                <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Could not load resume session
                </p>
                <p style={{ fontSize: '12px', color: 'var(--color-muted)' }}>{continueError}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              iconLeft={<RefreshCw size={14} />}
              onClick={onRetryContinue}
            >
              Retry
            </Button>
          </Card>
        ) : continueData?.lesson ? (
          <Card
            variant="elevated"
            style={{
              padding: '28px',
              background: 'linear-gradient(135deg, #10273d 0%, #0d2033 100%)',
              border: '1px solid var(--color-border-accent)',
              borderRadius: 'var(--radius-2xl)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '24px',
            }}
          >
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: '1 1 320px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <Badge variant="orange" size="sm" dot>
                  Continue Learning
                </Badge>
                {matchedCourse?.title && (
                  <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                    {matchedCourse.title}
                  </span>
                )}
              </div>

              <h2
                className="font-heading"
                style={{
                  fontSize: 'clamp(1.35rem, 2.4vw, 1.85rem)',
                  fontWeight: 700,
                  color: 'var(--color-cream)',
                  lineHeight: 1.25,
                }}
              >
                {continueData.lesson.title}
              </h2>

              <div
                style={{ maxWidth: '380px', display: 'flex', flexDirection: 'column', gap: '6px' }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: 'var(--color-muted)',
                  }}
                >
                  <span>Lesson Progress</span>
                  <span style={{ color: 'var(--color-orange)' }}>{continuePercent}%</span>
                </div>
                <ProgressBar value={continuePercent} size="md" color="orange" />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Link href={continueHref}>
                <Button variant="primary" size="md" iconRight={<Play size={15} fill="#031320" />}>
                  {matchedCourse?.slug ? 'Resume Lesson' : 'View Courses'}
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <Card
            style={{
              padding: '26px 28px',
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-2xl)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '20px',
            }}
          >
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '540px' }}
            >
              <Badge variant="gold" size="sm">
                Start Learning
              </Badge>
              <h2
                className="font-heading"
                style={{ fontSize: '22px', color: 'var(--color-cream)' }}
              >
                Begin Your First SOFE Track
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.55 }}>
                You do not have an active lesson in progress yet. Explore published disciplines to
                enroll and start tracking real progress.
              </p>
            </div>
            <Link href="/courses">
              <Button variant="primary" size="md" iconRight={<Compass size={15} />}>
                Explore Curriculum
              </Button>
            </Link>
          </Card>
        )}
      </section>

      {/* ENROLLED COURSES */}
      <section aria-label="Enrolled Courses">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '18px',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '4px' }}>
              Enrolled Curriculum
            </span>
            <h2 className="font-heading" style={{ fontSize: '22px', color: 'var(--color-cream)' }}>
              Your Active Courses
            </h2>
          </div>
          <Link href="/courses">
            <Button variant="ghost" size="sm" iconRight={<ArrowRight size={14} />}>
              Browse All Courses
            </Button>
          </Link>
        </div>

        {enrollmentsLoading ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: '20px',
            }}
          >
            <SkeletonCard lines={3} />
            <SkeletonCard lines={3} />
          </div>
        ) : enrollmentsError ? (
          <Card
            style={{
              padding: '24px',
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid rgba(255, 92, 92, 0.35)',
              borderRadius: 'var(--radius-xl)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div
              style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', maxWidth: '620px' }}
            >
              <AlertCircle
                size={18}
                color="var(--color-error)"
                style={{ marginTop: '2px', flexShrink: 0 }}
              />
              <div>
                <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Unable to load enrolled courses
                </p>
                <p
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-muted)',
                    marginTop: '3px',
                    lineHeight: 1.5,
                  }}
                >
                  {enrollmentsError}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              iconLeft={<RefreshCw size={14} />}
              onClick={onRetryEnrollments}
            >
              Retry Enrollments
            </Button>
          </Card>
        ) : enrollments.length === 0 ? (
          <Card
            style={{
              padding: '32px 24px',
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-xl)',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <BookOpen size={24} color="var(--color-gold)" />
            <h3 className="font-heading" style={{ fontSize: '18px', color: 'var(--color-cream)' }}>
              No Active Course Enrollments
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--color-muted)', maxWidth: '460px' }}>
              When you enroll in a SOFE course, your progress percentage and last accessed lesson
              will appear here.
            </p>
            <Link href="/courses" style={{ marginTop: '6px' }}>
              <Button variant="primary" size="sm">
                Browse Courses
              </Button>
            </Link>
          </Card>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
              gap: '20px',
            }}
          >
            {enrollments.map((enrollment) => {
              const course = getCourseFromEnrollment(enrollment);
              const savedLessonId = getLessonIdFromEnrollment(enrollment);
              const matchesContinueCourse = Boolean(
                course &&
                continueData?.courseId &&
                (course.id === continueData.courseId || course._id === continueData.courseId),
              );
              const fallbackContinueLessonId = matchesContinueCourse ? continueLessonId : null;
              const lessonId = savedLessonId || fallbackContinueLessonId || null;
              const percent = enrollment.progress?.percent ?? 0;

              if (!course) {
                return (
                  <Card
                    key={enrollment.id || enrollment._id || String(enrollment.courseId)}
                    style={{
                      padding: '20px',
                      backgroundColor: 'var(--color-slate-card)',
                      border: '1px solid var(--color-border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <Badge variant="orange" size="sm">
                      {enrollment.status}
                    </Badge>
                    <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-cream)' }}>
                      Enrolled Course
                    </p>
                    <ProgressBar value={percent} showLabel size="sm" color="orange" />
                  </Card>
                );
              }

              return (
                <div key={enrollment.id || enrollment._id || course.id || course.slug}>
                  <CourseCard course={course} progressPercent={percent} showProgress />
                  {course.slug && (
                    <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'flex-end' }}>
                      {lessonId ? (
                        <Link
                          href={`/learn/${encodeURIComponent(course.slug)}/${encodeURIComponent(lessonId)}`}
                        >
                          <Button variant="ghost" size="sm" iconRight={<Play size={12} />}>
                            {savedLessonId &&
                            typeof enrollment.progress?.lastLessonId === 'object' &&
                            enrollment.progress.lastLessonId?.title
                              ? `Resume: ${enrollment.progress.lastLessonId.title}`
                              : fallbackContinueLessonId || percent > 0
                                ? 'Continue Course'
                                : 'Start Learning'}
                          </Button>
                        </Link>
                      ) : (
                        <Link href={`/courses/${encodeURIComponent(course.slug)}`}>
                          <Button variant="ghost" size="sm" iconRight={<ArrowRight size={12} />}>
                            Open Course
                          </Button>
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* CATALOG RECOMMENDATIONS (Real public courses, never mocked) */}
      {(catalogLoading || recommendedCourses.length > 0 || catalogError) && (
        <section aria-label="Published Disciplines">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '18px',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <span className="eyebrow" style={{ display: 'block', marginBottom: '4px' }}>
                Curriculum Catalog
              </span>
              <h2
                className="font-heading"
                style={{ fontSize: '22px', color: 'var(--color-cream)' }}
              >
                Explore Published Courses
              </h2>
            </div>
            <Link href="/courses">
              <Button variant="ghost" size="sm" iconRight={<ArrowRight size={14} />}>
                View Catalog
              </Button>
            </Link>
          </div>

          {catalogLoading ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: '20px',
              }}
            >
              <SkeletonCard lines={3} />
              <SkeletonCard lines={3} />
            </div>
          ) : catalogError ? (
            <Card
              style={{
                padding: '18px 20px',
                backgroundColor: 'var(--color-slate-card)',
                border: '1px solid var(--color-border)',
              }}
            >
              <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                Unable to load course catalog: {catalogError}
              </p>
            </Card>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
                gap: '20px',
              }}
            >
              {recommendedCourses.slice(0, 3).map((course) => (
                <CourseCard key={course.id || course.slug} course={course} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
