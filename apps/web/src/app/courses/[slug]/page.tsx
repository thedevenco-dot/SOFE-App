'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Lock,
  Play,
  ShieldAlert,
  Users,
  Star,
  Unlock,
} from 'lucide-react';
import {
  apiClient,
  isApiClientError,
  type ApiCourse,
  type ApiEnrollment,
  type ApiInstructor,
} from '../../../lib/api-client';
import { useAuth } from '../../../lib/auth-context';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ProgressBar } from '../../../components/ui/ProgressBar';
import { ApiStateView } from '../../../components/ui/ApiStateView';
import { SafeHtml } from '../../../components/ui/SafeHtml';
import { Skeleton, SkeletonCard } from '../../../components/ui/Skeleton';
import { useToast } from '../../../components/ui/Toast';
import { CourseCurriculumAccordion } from '../../../components/courses/CourseCurriculumAccordion';
import { resolveResumeLessonId, sortModulesAndLessons } from '../../../lib/learning-helpers';

function extractInstructors(course: ApiCourse): ApiInstructor[] {
  const results: ApiInstructor[] = [];
  if (Array.isArray(course.instructors)) {
    for (const inst of course.instructors) {
      if (inst && typeof inst === 'object' && 'name' in inst) {
        results.push(inst);
      }
    }
  }
  if (results.length === 0 && Array.isArray(course.instructorIds)) {
    for (const item of course.instructorIds) {
      if (typeof item === 'object' && item !== null && 'name' in item) {
        results.push(item);
      }
    }
  }
  return results;
}

function findMatchingEnrollment(
  enrollments: ApiEnrollment[],
  course: ApiCourse,
): ApiEnrollment | null {
  for (const enrollment of enrollments) {
    if (enrollment.status !== 'active' && enrollment.status !== 'completed') {
      continue;
    }
    const ref = enrollment.courseId;
    if (typeof ref === 'string') {
      if ((course.id && ref === course.id) || (course._id && ref === course._id)) {
        return enrollment;
      }
    } else if (ref && typeof ref === 'object') {
      const idMatches =
        (Boolean(course.id) && (ref.id === course.id || ref._id === course.id)) ||
        (Boolean(course._id) && (ref._id === course._id || ref.id === course._id));
      const slugMatches = Boolean(course.slug) && ref.slug === course.slug;
      if (idMatches || slugMatches) {
        return enrollment;
      }
    }
  }
  return null;
}

function formatPriceInr(priceInr: number): string {
  if (priceInr === 0) return 'Free Access';
  return `₹${priceInr.toLocaleString('en-IN')}`;
}

export default function CourseDetailPage() {
  const params = useParams();
  const slug = typeof params?.slug === 'string' ? params.slug : '';
  const { isAuthenticated, isSuspended, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [course, setCourse] = useState<ApiCourse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState<boolean>(false);

  const [enrollment, setEnrollment] = useState<ApiEnrollment | null>(null);
  const [enrollmentLoading, setEnrollmentLoading] = useState<boolean>(false);
  const [enrollmentLookupError, setEnrollmentLookupError] = useState<string | null>(null);

  const [enrolling, setEnrolling] = useState<boolean>(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [justEnrolled, setJustEnrolled] = useState<boolean>(false);

  const loadCourse = useCallback(async () => {
    if (!slug) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setNotFound(false);

    try {
      const res = await apiClient.getCourseBySlug(slug);
      setCourse(res.data);
    } catch (err) {
      if (isApiClientError(err) && (err.isNotFound || err.code === 'COURSE_NOT_FOUND')) {
        setNotFound(true);
      } else {
        setError(
          isApiClientError(err)
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Failed to retrieve course details.',
        );
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadCourse();
  }, [loadCourse]);

  const loadEnrollment = useCallback(async () => {
    if (!isAuthenticated || authLoading || !course) {
      return;
    }

    setEnrollmentLoading(true);
    setEnrollmentLookupError(null);

    try {
      const res = await apiClient.getEnrollments();
      const list = Array.isArray(res.data) ? res.data : [];
      setEnrollment(findMatchingEnrollment(list, course));
    } catch (err) {
      setEnrollmentLookupError(
        isApiClientError(err) ? err.message : 'Unable to verify your enrollment status right now.',
      );
    } finally {
      setEnrollmentLoading(false);
    }
  }, [isAuthenticated, authLoading, course]);

  useEffect(() => {
    if (!isAuthenticated) {
      setEnrollment(null);
      setEnrollmentLookupError(null);
      return;
    }
    if (!authLoading && course) {
      void loadEnrollment();
    }
  }, [isAuthenticated, authLoading, course, loadEnrollment]);

  const handleEnrollFree = async () => {
    if (!course || enrolling || isSuspended || course.priceInr > 0) return;

    setEnrolling(true);
    setEnrollError(null);

    try {
      const courseIdentifier = course.id || course._id || course.slug;
      const res = await apiClient.enrollCourse(courseIdentifier);
      setEnrollment(res.data);
      setJustEnrolled(true);
      showToast({
        title: 'Enrolled successfully!',
        description: `You now have full access to ${course.title}.`,
        variant: 'success',
      });
    } catch (err) {
      const msg = isApiClientError(err)
        ? err.message
        : 'Unable to enroll in this course right now. Please try again.';
      setEnrollError(msg);
      showToast({
        title: 'Enrollment failed',
        description: msg,
        variant: 'error',
      });
    } finally {
      setEnrolling(false);
    }
  };

  const instructors = useMemo(() => (course ? extractInstructors(course) : []), [course]);

  if (loading) {
    return (
      <div
        className="container"
        role="status"
        aria-label="Loading course details"
        style={{ padding: '48px 16px', display: 'flex', flexDirection: 'column', gap: '28px' }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '28px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <Skeleton width="180px" height="20px" />
            <Skeleton width="85%" height="44px" />
            <Skeleton width="100%" height="72px" />
            <Skeleton width="240px" height="44px" />
          </div>
          <SkeletonCard lines={4} />
        </div>
        <SkeletonCard lines={4} />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="container" style={{ padding: '80px 16px', textAlign: 'center' }}>
        <Card
          variant="elevated"
          style={{ padding: '48px 32px', maxWidth: '520px', margin: '0 auto' }}
        >
          <h1 className="font-heading" style={{ fontSize: '24px', color: 'var(--color-cream)' }}>
            Course Not Found
          </h1>
          <p
            style={{
              color: 'var(--color-muted)',
              marginTop: '8px',
              marginBottom: '24px',
              fontSize: '14px',
            }}
          >
            The requested course &ldquo;{slug}&rdquo; is not available in the published curriculum.
          </p>
          <Link href="/courses">
            <Button variant="primary">Return to Catalog</Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="container" style={{ padding: '64px 16px' }}>
        <ApiStateView
          type="error"
          title="Unable to Load Course Details"
          message={error || 'An unexpected error occurred while communicating with the API.'}
          retry={() => void loadCourse()}
        />
      </div>
    );
  }

  const categoryName =
    typeof course.categoryId === 'object' && course.categoryId?.name
      ? course.categoryId.name
      : null;

  const modules = sortModulesAndLessons(course.modules || []);
  const totalLessons =
    typeof course.stats?.lessonCount === 'number'
      ? course.stats.lessonCount
      : modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0);
  const previewLessonsCount = modules.reduce(
    (acc, mod) => acc + (mod.lessons || []).filter((l) => l.isFreePreview).length,
    0,
  );
  const durationMin =
    course.stats?.durationSec && course.stats.durationSec > 0
      ? Math.max(1, Math.round(course.stats.durationSec / 60))
      : null;
  const enrolledCount =
    typeof course.stats?.enrolledCount === 'number' ? course.stats.enrolledCount : null;
  const hasRatings =
    typeof course.stats?.ratingAvg === 'number' &&
    typeof course.stats?.ratingCount === 'number' &&
    course.stats.ratingCount > 0;

  const isPaidCourse = course.priceInr > 0;
  const isEnrolled = Boolean(enrollment);
  const enrollmentPercent = enrollment?.progress?.percent ?? 0;
  const completedLessonsCount = enrollment?.progress?.completedLessonCount ?? 0;
  const isCompletedEnrollment = enrollment?.status === 'completed';

  const { lessonId: targetLessonId } = resolveResumeLessonId(
    modules,
    enrollment?.progress?.lastLessonId,
    isEnrolled,
  );

  return (
    <div style={{ paddingTop: '28px', paddingBottom: '80px' }}>
      {/* Course Hero Header */}
      <section
        style={{
          borderBottom: '1px solid var(--color-border)',
          backgroundColor: 'var(--color-slate-card)',
          paddingBottom: '48px',
          background: 'linear-gradient(180deg, #10273d 0%, #0d2033 100%)',
        }}
      >
        <div className="container">
          {/* Breadcrumb Back Link */}
          <div style={{ marginBottom: '20px' }}>
            <Link
              href="/courses"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '13px',
                color: 'var(--color-muted)',
                transition: 'color 0.15s ease',
              }}
            >
              <ArrowLeft size={14} />
              <span>Back to Catalog</span>
            </Link>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
              gap: '36px',
              alignItems: 'start',
            }}
          >
            {/* Left Column: Course Info, Instructors, Enrollment CTA */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <Badge variant={course.level === 'advanced' ? 'gold' : 'orange'} size="sm">
                  {course.level} Level
                </Badge>
                {categoryName && (
                  <Badge variant="slate" size="sm">
                    {categoryName}
                  </Badge>
                )}
                {durationMin !== null && (
                  <span
                    style={{
                      fontSize: '12px',
                      color: 'var(--color-muted)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Clock size={13} color="var(--color-orange)" />
                    {durationMin}m Total
                  </span>
                )}
                {enrolledCount !== null && (
                  <span
                    style={{
                      fontSize: '12px',
                      color: 'var(--color-muted)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Users size={13} color="var(--color-orange)" />
                    {enrolledCount} {enrolledCount === 1 ? 'learner' : 'learners'}
                  </span>
                )}
                {hasRatings && course.stats && (
                  <span
                    style={{
                      fontSize: '12px',
                      color: 'var(--color-gold)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Star size={13} fill="currentColor" />
                    {course.stats.ratingAvg?.toFixed(1)} ({course.stats.ratingCount})
                  </span>
                )}
              </div>

              <h1
                className="font-heading"
                style={{
                  fontSize: 'clamp(1.9rem, 3.4vw, 2.9rem)',
                  fontWeight: 700,
                  color: 'var(--color-cream)',
                  lineHeight: 1.18,
                }}
              >
                {course.title}
              </h1>

              {course.subtitle && (
                <p
                  style={{ fontSize: '15px', color: 'var(--color-cream-muted)', lineHeight: 1.55 }}
                >
                  {course.subtitle}
                </p>
              )}

              {course.descriptionHtml && (
                <SafeHtml
                  html={course.descriptionHtml}
                  style={{ fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.6 }}
                />
              )}

              {course.tags && course.tags.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {course.tags.map((tag) => (
                    <Badge key={tag} variant="slate" size="sm">
                      #{tag}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Instructors */}
              {instructors.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                  {instructors.map((instructor, idx) => (
                    <div
                      key={instructor.id || instructor._id || `${instructor.name}-${idx}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '10px 16px',
                        backgroundColor: 'var(--color-navy-deep)',
                        borderRadius: 'var(--radius-lg)',
                        border: '1px solid var(--color-border)',
                        minWidth: '240px',
                        maxWidth: '420px',
                      }}
                    >
                      <div
                        style={{
                          position: 'relative',
                          width: '40px',
                          height: '40px',
                          borderRadius: '50%',
                          overflow: 'hidden',
                          backgroundColor: 'var(--color-slate-raised)',
                          border: '1px solid var(--color-border-raised)',
                          flexShrink: 0,
                        }}
                      >
                        {instructor.avatarUrl ? (
                          <Image
                            src={instructor.avatarUrl}
                            alt={instructor.name}
                            fill
                            sizes="40px"
                            style={{ objectFit: 'cover' }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              height: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: 'var(--color-orange)',
                              color: '#031320',
                              fontWeight: 700,
                            }}
                          >
                            {instructor.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span
                          style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}
                        >
                          {instructor.name}
                        </span>
                        {instructor.title && (
                          <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                            {instructor.title}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Suspended Read-Only Notice */}
              {isSuspended && (
                <div
                  role="status"
                  aria-label="Suspended account course notice"
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'rgba(255, 132, 41, 0.12)',
                    border: '1px solid rgba(255, 132, 41, 0.4)',
                  }}
                >
                  <ShieldAlert
                    size={17}
                    color="var(--color-orange)"
                    style={{ flexShrink: 0, marginTop: '2px' }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span
                      style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-orange)' }}
                    >
                      Read-Only Mode · Account Suspended
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--color-cream)' }}>
                      You can review course details and curriculum in read-only mode. Enrollment and
                      progress updates are disabled (ACCOUNT_SUSPENDED).
                    </span>
                  </div>
                </div>
              )}

              {/* Enrollment Lookup Notice */}
              {enrollmentLookupError && (
                <div
                  role="alert"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'rgba(255, 92, 92, 0.12)',
                    border: '1px solid rgba(255, 92, 92, 0.35)',
                    fontSize: '12px',
                    color: '#ff9c9c',
                  }}
                >
                  <span>{enrollmentLookupError}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => void loadEnrollment()}
                  >
                    Retry
                  </Button>
                </div>
              )}

              {/* Enrollment Action Error */}
              {enrollError && (
                <div
                  role="alert"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'rgba(255, 92, 92, 0.14)',
                    border: '1px solid rgba(255, 92, 92, 0.4)',
                    color: '#ff9c9c',
                    fontSize: '13px',
                  }}
                >
                  <AlertCircle size={15} style={{ flexShrink: 0 }} />
                  <span>{enrollError}</span>
                </div>
              )}

              {/* Enrollment Status & Primary CTA */}
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '4px' }}
              >
                {!isAuthenticated ? (
                  <div
                    style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}
                  >
                    <Link href={`/login?next=${encodeURIComponent(`/courses/${slug}`)}`}>
                      <Button size="lg" variant="primary">
                        Sign In to Enroll
                      </Button>
                    </Link>
                    {previewLessonsCount > 0 && (
                      <a href="#syllabus">
                        <Button size="lg" variant="secondary">
                          View Syllabus ({previewLessonsCount} Free{' '}
                          {previewLessonsCount === 1 ? 'Preview' : 'Previews'})
                        </Button>
                      </a>
                    )}
                  </div>
                ) : enrollmentLoading ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Skeleton width="220px" height="44px" borderRadius="var(--radius-md)" />
                  </div>
                ) : isEnrolled && enrollment ? (
                  <Card
                    style={{
                      padding: '18px 20px',
                      backgroundColor: 'var(--color-navy-deep)',
                      border: '1px solid rgba(61, 214, 140, 0.35)',
                      borderRadius: 'var(--radius-xl)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      maxWidth: '540px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CheckCircle2 size={17} color="var(--color-success)" />
                        <Badge variant={isCompletedEnrollment ? 'emerald' : 'orange'} size="sm">
                          {isCompletedEnrollment ? 'Completed' : 'Enrolled'}
                        </Badge>
                        <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                          {completedLessonsCount}{' '}
                          {completedLessonsCount === 1 ? 'lesson' : 'lessons'} completed
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: '13px',
                          fontWeight: 700,
                          color: isCompletedEnrollment
                            ? 'var(--color-success)'
                            : 'var(--color-orange)',
                        }}
                      >
                        {enrollmentPercent}%
                      </span>
                    </div>

                    <ProgressBar
                      value={enrollmentPercent}
                      size="sm"
                      color={isCompletedEnrollment ? 'success' : 'orange'}
                    />

                    {justEnrolled && (
                      <p
                        role="status"
                        style={{
                          fontSize: '13px',
                          fontWeight: 600,
                          color: 'var(--color-success)',
                        }}
                      >
                        Enrolled successfully! Your access is active for all published modules.
                      </p>
                    )}

                    {targetLessonId ? (
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <Link
                          href={`/learn/${encodeURIComponent(course.slug)}/${encodeURIComponent(targetLessonId)}`}
                        >
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            iconRight={<Play size={14} fill="#031320" />}
                          >
                            {enrollmentPercent > 0 ? 'Resume Course' : 'Start Course'}
                          </Button>
                        </Link>
                      </div>
                    ) : (
                      <p style={{ fontSize: '12px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
                        Your enrollment is active. Published lessons will appear in the syllabus
                        below once added.
                      </p>
                    )}
                  </Card>
                ) : isPaidCourse ? (
                  <Card
                    style={{
                      padding: '16px 18px',
                      backgroundColor: 'var(--color-navy-deep)',
                      border: '1px solid var(--color-border-raised)',
                      borderRadius: 'var(--radius-lg)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      maxWidth: '520px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <Lock size={15} color="var(--color-gold)" />
                      <span
                        style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-cream)' }}
                      >
                        Paid Track · {formatPriceInr(course.priceInr)}
                      </span>
                      {course.compareAtPriceInr && course.compareAtPriceInr > course.priceInr && (
                        <span
                          style={{
                            fontSize: '12px',
                            color: 'var(--color-muted)',
                            textDecoration: 'line-through',
                          }}
                        >
                          {formatPriceInr(course.compareAtPriceInr)}
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: '12px', color: 'var(--color-muted)', lineHeight: 1.55 }}>
                      Online checkout for paid courses is not yet available on web.{' '}
                      {previewLessonsCount > 0
                        ? `${previewLessonsCount} free-preview ${previewLessonsCount === 1 ? 'lesson is' : 'lessons are'} listed in the syllabus below.`
                        : 'Enrollments must be completed through an approved payment order.'}
                    </p>
                  </Card>
                ) : (
                  <div
                    style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}
                  >
                    <Button
                      type="button"
                      size="lg"
                      variant="primary"
                      isLoading={enrolling}
                      disabled={isSuspended || enrolling}
                      onClick={() => void handleEnrollFree()}
                    >
                      Enroll Free & Start Learning
                    </Button>
                    <a href="#syllabus">
                      <Button type="button" size="lg" variant="secondary">
                        Explore Syllabus
                      </Button>
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Cover Image & Curriculum Architecture Card */}
            <Card
              variant="elevated"
              style={{
                backgroundColor: 'var(--color-slate)',
                border: '1px solid var(--color-border-raised)',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '18px',
                maxWidth: '460px',
                marginLeft: 'auto',
                width: '100%',
              }}
            >
              {course.thumbnailUrl && (
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '16 / 9',
                    borderRadius: 'var(--radius-lg)',
                    overflow: 'hidden',
                    backgroundColor: 'var(--color-navy-deep)',
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <Image
                    src={course.thumbnailUrl}
                    alt={course.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 420px"
                    style={{ objectFit: 'cover' }}
                  />
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Award size={18} color="var(--color-gold)" />
                <h2
                  className="font-heading"
                  style={{ fontSize: '18px', color: 'var(--color-cream)', fontWeight: 700 }}
                >
                  Course Summary
                </h2>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '11px',
                  fontSize: '13px',
                  color: 'var(--color-muted)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid var(--color-border)',
                    paddingBottom: '8px',
                  }}
                >
                  <span>Modules</span>
                  <strong style={{ color: 'var(--color-cream)' }}>{modules.length}</strong>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid var(--color-border)',
                    paddingBottom: '8px',
                  }}
                >
                  <span>Published Lessons</span>
                  <strong style={{ color: 'var(--color-cream)' }}>
                    {totalLessons} {totalLessons === 1 ? 'Session' : 'Sessions'}
                  </strong>
                </div>
                {previewLessonsCount > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      borderBottom: '1px solid var(--color-border)',
                      paddingBottom: '8px',
                    }}
                  >
                    <span>Free Previews</span>
                    <strong
                      style={{
                        color: 'var(--color-gold)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                    >
                      <Unlock size={13} />
                      {previewLessonsCount} {previewLessonsCount === 1 ? 'Lesson' : 'Lessons'}
                    </strong>
                  </div>
                )}
                {categoryName && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      borderBottom: '1px solid var(--color-border)',
                      paddingBottom: '8px',
                    }}
                  >
                    <span>Discipline</span>
                    <strong style={{ color: 'var(--color-orange)' }}>{categoryName}</strong>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Access</span>
                  <strong
                    style={{ color: isPaidCourse ? 'var(--color-gold)' : 'var(--color-success)' }}
                  >
                    {formatPriceInr(course.priceInr)}
                  </strong>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Curriculum Syllabus Accordion Section */}
      <section id="syllabus" className="container" style={{ paddingTop: '48px' }}>
        <div style={{ maxWidth: '880px', margin: '0 auto' }}>
          <div style={{ marginBottom: '28px' }}>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '6px' }}>
              Syllabus Breakdown
            </span>
            <h2 className="font-heading" style={{ fontSize: '26px', color: 'var(--color-cream)' }}>
              Course Modules & Lessons
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--color-muted)', marginTop: '4px' }}>
              {isEnrolled
                ? 'All published modules and lessons below are unlocked by your active enrollment.'
                : 'Enroll to unlock all sessions, or look for Free Preview badges below.'}
            </p>
          </div>

          <CourseCurriculumAccordion
            courseSlug={course.slug}
            modules={modules}
            isEnrolled={isEnrolled}
            isAuthenticated={isAuthenticated}
            isPaidCourse={isPaidCourse}
          />
        </div>
      </section>
    </div>
  );
}
