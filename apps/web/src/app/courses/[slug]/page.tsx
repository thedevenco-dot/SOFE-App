'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import {
  Clock,
  BookOpen,
  ChevronDown,
  Play,
  FileText,
  HelpCircle,
  Award,
  ArrowLeft,
} from 'lucide-react';
import { apiClient, ApiCourse, ApiClientError } from '../../../lib/api-client';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ApiStateView } from '../../../components/ui/ApiStateView';

export default function CourseDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [course, setCourse] = useState<ApiCourse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    setNotFound(false);

    apiClient
      .getCourseBySlug(slug)
      .then((res) => {
        if (!mounted) return;
        setCourse(res.data);
        if (res.data.modules && res.data.modules.length > 0) {
          const firstModId = res.data.modules[0].id || res.data.modules[0]._id || '0';
          setExpandedModules({ [firstModId]: true });
        }
      })
      .catch((err) => {
        if (!mounted) return;
        if (
          err instanceof ApiClientError &&
          (err.statusCode === 404 || err.code === 'COURSE_NOT_FOUND')
        ) {
          setNotFound(true);
        } else {
          setError(err instanceof Error ? err.message : 'Failed to retrieve course details');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [modId]: !prev[modId],
    }));
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '64px 16px' }}>
        <ApiStateView type="loading" />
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
            The requested course &ldquo;{slug}&rdquo; is not available in the active curriculum.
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
          retry={() => window.location.reload()}
        />
      </div>
    );
  }

  const categoryName =
    typeof course.categoryId === 'object' && course.categoryId?.name
      ? course.categoryId.name
      : 'Venture Strategy';

  const instructor =
    course.instructors && course.instructors.length > 0 ? course.instructors[0] : null;

  const totalLessons =
    course.stats?.lessonCount ||
    course.modules?.reduce((acc, m) => acc + (m.lessons?.length || 0), 0) ||
    0;

  const durationMin = course.stats?.totalDurationSec
    ? Math.round(course.stats.totalDurationSec / 60)
    : 0;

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
              onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--color-orange)')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--color-muted)')}
            >
              <ArrowLeft size={14} />
              <span>Back to Disciplines</span>
            </Link>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '40px',
              alignItems: 'center',
            }}
          >
            {/* Left Column: Title, Instructor, Description */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Badge variant={course.level === 'advanced' ? 'gold' : 'orange'} size="sm">
                  {course.level} Level
                </Badge>
                <Badge variant="slate" size="sm">
                  {categoryName}
                </Badge>
                {durationMin > 0 && (
                  <span
                    style={{
                      fontSize: '12px',
                      color: 'var(--color-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Clock size={13} color="var(--color-orange)" />
                    {durationMin}m Total
                  </span>
                )}
              </div>

              <h1
                className="font-heading"
                style={{
                  fontSize: 'clamp(2rem, 3.6vw, 3rem)',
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

              {course.description && (
                <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.6 }}>
                  {course.description}
                </p>
              )}

              {/* Instructor Capsule */}
              {instructor && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '10px 16px',
                    backgroundColor: 'var(--color-navy-deep)',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--color-border)',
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
                    <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                      {instructor.title}
                    </span>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', paddingTop: '8px' }}>
                <Link href="/login">
                  <Button size="lg" variant="primary">
                    Sign In to Enroll →
                  </Button>
                </Link>
                <Link href="/learn/zero-to-one-foundations/les-1">
                  <Button
                    size="lg"
                    variant="secondary"
                    iconLeft={<Play size={16} fill="currentColor" />}
                  >
                    Preview Classroom
                  </Button>
                </Link>
              </div>
            </div>

            {/* Right Column: Track Architecture Stats Card */}
            <Card
              variant="elevated"
              style={{
                backgroundColor: 'var(--color-slate)',
                border: '1px solid var(--color-border-raised)',
                padding: '28px',
                display: 'flex',
                flexDirection: 'column',
                gap: '18px',
                maxWidth: '460px',
                marginLeft: 'auto',
                width: '100%',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Award size={18} color="var(--color-gold)" />
                <h3
                  className="font-heading"
                  style={{ fontSize: '18px', color: 'var(--color-cream)', fontWeight: 700 }}
                >
                  Curriculum Architecture
                </h3>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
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
                  <strong style={{ color: 'var(--color-cream)' }}>
                    {course.modules?.length || 0}
                  </strong>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid var(--color-border)',
                    paddingBottom: '8px',
                  }}
                >
                  <span>Lessons</span>
                  <strong style={{ color: 'var(--color-cream)' }}>{totalLessons} Sessions</strong>
                </div>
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
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Access</span>
                  <strong style={{ color: 'var(--color-success)' }}>
                    {course.priceInr === 0 || course.pricing?.isFree
                      ? 'Full Access'
                      : `₹${course.priceInr}`}
                  </strong>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Curriculum Syllabus Accordion Section */}
      <section className="container" style={{ paddingTop: '48px' }}>
        <div style={{ maxWidth: '880px', margin: '0 auto' }}>
          <div style={{ marginBottom: '28px' }}>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '6px' }}>
              Syllabus Breakdown
            </span>
            <h2 className="font-heading" style={{ fontSize: '26px', color: 'var(--color-cream)' }}>
              Course Modules & Lessons
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--color-muted)', marginTop: '4px' }}>
              Structured step-by-step masterclasses with video lessons, discussion frameworks, and
              quizzes.
            </p>
          </div>

          {course.modules && course.modules.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {course.modules.map((module) => {
                const modId = module.id || module._id || String(module.order);
                const isExpanded = !!expandedModules[modId];
                return (
                  <div
                    key={modId}
                    style={{
                      backgroundColor: 'var(--color-slate-card)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-lg)',
                      overflow: 'hidden',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleModule(modId)}
                      style={{
                        width: '100%',
                        padding: '16px 20px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        textAlign: 'left',
                        cursor: 'pointer',
                        backgroundColor: isExpanded ? 'rgba(255, 255, 255, 0.02)' : 'transparent',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <BookOpen size={16} color="var(--color-orange)" />
                        <h3
                          className="font-heading"
                          style={{ fontSize: '16px', color: 'var(--color-cream)', fontWeight: 600 }}
                        >
                          {module.title}
                        </h3>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                          {module.lessons?.length || 0} lessons
                        </span>
                        <ChevronDown
                          size={16}
                          color="var(--color-orange)"
                          style={{
                            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 0.2s ease',
                          }}
                        />
                      </div>
                    </button>

                    {isExpanded && module.lessons && module.lessons.length > 0 && (
                      <div
                        style={{
                          borderTop: '1px solid var(--color-border)',
                          padding: '12px 20px 16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                          backgroundColor: 'var(--color-navy-deep)',
                        }}
                      >
                        {module.lessons.map((lesson) => (
                          <div
                            key={lesson.id || lesson._id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '10px 14px',
                              backgroundColor: 'var(--color-slate-card)',
                              borderRadius: 'var(--radius-md)',
                              border: '1px solid var(--color-border-subtle)',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span
                                style={{
                                  width: '24px',
                                  height: '24px',
                                  borderRadius: '50%',
                                  backgroundColor: 'rgba(255, 132, 41, 0.15)',
                                  color: 'var(--color-orange)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '11px',
                                  flexShrink: 0,
                                }}
                              >
                                {lesson.type === 'video' ? (
                                  <Play size={10} fill="currentColor" />
                                ) : lesson.type === 'quiz' ? (
                                  <HelpCircle size={11} />
                                ) : (
                                  <FileText size={11} />
                                )}
                              </span>
                              <span
                                style={{
                                  fontSize: '13px',
                                  color: 'var(--color-cream)',
                                  fontWeight: 500,
                                }}
                              >
                                {lesson.title}
                              </span>
                              {lesson.isFreePreview && (
                                <Badge variant="gold" size="sm">
                                  Free Preview
                                </Badge>
                              )}
                            </div>

                            {lesson.durationSec ? (
                              <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                                {Math.round(lesson.durationSec / 60)} min
                              </span>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <Card style={{ padding: '32px', textAlign: 'center' }}>
              <p style={{ color: 'var(--color-muted)', fontSize: '13px' }}>
                Curriculum outline for this course has not been published yet.
              </p>
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}
