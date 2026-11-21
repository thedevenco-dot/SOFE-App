'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Play, Flame, Award, Compass, FileText, Library, ArrowRight } from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { MOCK_LEARNER_USER, MOCK_COURSES } from '../../data/mock-data';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { CourseCard } from '../../components/cards/CourseCard';

export default function DashboardPage() {
  const { user, sofeUser } = useAuth();
  const learner = MOCK_LEARNER_USER;

  const displayName = user?.displayName || sofeUser?.name || learner.name;
  const firstName = displayName.split(' ')[0] || 'Founder';

  const continueCourse = learner.enrolledCourses[0];
  const recommendedCourses = MOCK_COURSES.filter(
    (c) => !learner.enrolledCourses.some((ec) => ec.courseSlug === c.slug),
  );

  return (
    <div className="container" style={{ paddingTop: '32px', paddingBottom: '80px' }}>
      {/* 1. PERSONALIZED WELCOME BAR */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '20px',
          marginBottom: '32px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Badge variant="orange" size="sm">
              Active Founder Cohort
            </Badge>
            <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
              Winter 2026 Edition
            </span>
          </div>
          <h1
            className="font-heading"
            style={{
              fontSize: 'clamp(1.85rem, 3.2vw, 2.5rem)',
              fontWeight: 700,
              color: 'var(--color-cream)',
            }}
          >
            Welcome back, {firstName}
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
            Your founder operating curriculum is active. Pick up where you left off.
          </p>
        </div>

        {/* Streak & Milestone Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid var(--color-border)',
              padding: '8px 16px',
              borderRadius: 'var(--radius-pill)',
            }}
          >
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 132, 41, 0.15)',
                color: 'var(--color-orange)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Flame size={16} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-cream)' }}>
                {learner.currentStreakDays} Day Streak
              </span>
              <span style={{ fontSize: '10px', color: 'var(--color-muted)' }}>Habit Active</span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid var(--color-border)',
              padding: '8px 16px',
              borderRadius: 'var(--radius-pill)',
            }}
            className="desktop-stat-badge"
          >
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: 'rgba(217, 144, 69, 0.15)',
                color: 'var(--color-gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Award size={16} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-cream)' }}>
                {learner.totalHoursLearned}h Completed
              </span>
              <span style={{ fontSize: '10px', color: 'var(--color-muted)' }}>Verified Time</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. CONTINUE LEARNING HERO BANNER */}
      {continueCourse && (
        <Card
          variant="elevated"
          style={{
            marginBottom: '40px',
            padding: '28px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border-accent)',
            borderRadius: 'var(--radius-2xl)',
            position: 'relative',
            overflow: 'hidden',
            background: 'linear-gradient(135deg, #10273d 0%, #0d2033 100%)',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '28px',
              alignItems: 'center',
            }}
          >
            {/* Left Info */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Badge variant="orange" size="sm" dot>
                  Active Syllabus
                </Badge>
                <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                  Current Lesson: {continueCourse.lastLessonTitle}
                </span>
              </div>

              <h2
                className="font-heading"
                style={{
                  fontSize: 'clamp(1.4rem, 2.5vw, 1.85rem)',
                  fontWeight: 700,
                  color: 'var(--color-cream)',
                  lineHeight: 1.25,
                }}
              >
                {continueCourse.courseTitle}
              </h2>

              <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
                Mastering value propositions, non-consensus discovery, and founder-led market
                validation.
              </p>

              {/* Progress Track */}
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '360px' }}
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
                  <span>Curriculum Progress</span>
                  <span style={{ color: 'var(--color-orange)' }}>
                    {continueCourse.progressPercent}%
                  </span>
                </div>
                <ProgressBar value={continueCourse.progressPercent} size="md" color="orange" />
              </div>

              {/* Resume Action */}
              <div style={{ marginTop: '8px' }}>
                <Link href={`/learn/${continueCourse.courseSlug}/${continueCourse.lastLessonId}`}>
                  <Button variant="primary" size="md" iconRight={<Play size={16} fill="#031320" />}>
                    Resume Classroom Session
                  </Button>
                </Link>
              </div>
            </div>

            {/* Right Interactive Preview Thumbnail */}
            <div
              style={{
                position: 'relative',
                aspectRatio: '16/9',
                borderRadius: 'var(--radius-xl)',
                overflow: 'hidden',
                backgroundColor: 'var(--color-navy-deep)',
                border: '1px solid var(--color-border-raised)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <Image
                src="https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&w=800&q=80"
                alt="Active Session Preview"
                fill
                sizes="(max-width: 768px) 100vw, 500px"
                style={{ objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, transparent 40%, rgba(6,30,48,0.85) 100%)',
                  display: 'flex',
                  alignItems: 'flex-end',
                  padding: '16px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--color-orange)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#031320',
                    }}
                  >
                    <Play size={14} fill="#031320" style={{ marginLeft: '2px' }} />
                  </div>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-cream)' }}>
                    Lesson 1 · Foundations of Value Creation
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* 3. WORKSPACE SHORTCUT TILES */}
      <div style={{ marginBottom: '40px' }}>
        <span className="eyebrow" style={{ display: 'block', marginBottom: '10px' }}>
          Quick Navigation
        </span>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px',
          }}
        >
          <Link href="/courses">
            <Card
              variant="interactive"
              style={{
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'rgba(255, 132, 41, 0.15)',
                  color: 'var(--color-orange)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Compass size={18} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Browse Disciplines
                </span>
                <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                  All masterclasses
                </span>
              </div>
            </Card>
          </Link>

          <Link href="/articles">
            <Card
              variant="interactive"
              style={{
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'rgba(61, 214, 140, 0.15)',
                  color: 'var(--color-success)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FileText size={18} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Founder Essays
                </span>
                <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                  Case studies & notes
                </span>
              </div>
            </Card>
          </Link>

          <Link href="/books">
            <Card
              variant="interactive"
              style={{
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'rgba(76, 155, 232, 0.15)',
                  color: 'var(--color-info)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Library size={18} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Startup Library
                </span>
                <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                  Distilled books
                </span>
              </div>
            </Card>
          </Link>

          <Link href="/profile">
            <Card
              variant="interactive"
              style={{
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'rgba(217, 144, 69, 0.15)',
                  color: 'var(--color-gold)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Award size={18} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Credentials & Progress
                </span>
                <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                  Profile settings
                </span>
              </div>
            </Card>
          </Link>
        </div>
      </div>

      {/* 4. ENROLLED CURRICULUM */}
      <div style={{ marginBottom: '48px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
          }}
        >
          <div>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '6px' }}>
              Enrolled Curriculum
            </span>
            <h2 className="font-heading" style={{ fontSize: '22px', color: 'var(--color-cream)' }}>
              Active Founder Courses
            </h2>
          </div>
          <Link href="/courses">
            <Button variant="ghost" size="sm" iconRight={<ArrowRight size={14} />}>
              Explore More
            </Button>
          </Link>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '24px',
          }}
        >
          {learner.enrolledCourses.map((ec) => {
            const fullCourse = MOCK_COURSES.find((c) => c.slug === ec.courseSlug);
            if (!fullCourse) return null;
            return (
              <CourseCard
                key={ec.courseSlug}
                course={{ ...fullCourse, progressPercent: ec.progressPercent }}
                showProgress
              />
            );
          })}
        </div>
      </div>

      {/* 5. RECOMMENDED DISCIPLINES */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
          }}
        >
          <div>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '6px' }}>
              Recommended Next
            </span>
            <h2 className="font-heading" style={{ fontSize: '22px', color: 'var(--color-cream)' }}>
              Advanced Founder Disciplines
            </h2>
          </div>
          <Link href="/courses">
            <Button variant="ghost" size="sm" iconRight={<ArrowRight size={14} />}>
              View All
            </Button>
          </Link>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '24px',
          }}
        >
          {recommendedCourses.slice(0, 3).map((c) => (
            <CourseCard key={c.id || c.slug} course={c} />
          ))}
        </div>
      </div>
    </div>
  );
}
