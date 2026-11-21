'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Play, Clock, BookOpen, ChevronRight } from 'lucide-react';
import { Course } from '../../data/mock-data';
import { ApiCourse } from '../../lib/api-client';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { ProgressBar } from '../ui/ProgressBar';

export interface CourseCardProps {
  course: Course | ApiCourse;
  showProgress?: boolean;
}

export function CourseCard({ course, showProgress = false }: CourseCardProps) {
  const title = course.title;
  const slug = course.slug;
  const subtitle = course.subtitle || '';
  const level = course.level || 'Foundational';

  // Category name
  let categoryName = 'Strategy';
  if ('category' in course && typeof course.category === 'string') {
    categoryName = course.category;
  } else if ('categoryId' in course && course.categoryId) {
    if (typeof course.categoryId === 'object' && course.categoryId.name) {
      categoryName = course.categoryId.name;
    }
  }

  // Instructor
  let instructorName = 'SOFE Faculty';
  let instructorRole = 'Practitioner Lead';
  let instructorAvatar =
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80';

  if ('instructor' in course && course.instructor) {
    instructorName = course.instructor.name;
    instructorRole = course.instructor.company || course.instructor.role;
    instructorAvatar = course.instructor.avatar || instructorAvatar;
  } else if ('instructors' in course && course.instructors && course.instructors.length > 0) {
    const inst = course.instructors[0];
    instructorName = inst.name;
    instructorRole = inst.title || 'Course Instructor';
    instructorAvatar = inst.avatarUrl || instructorAvatar;
  }

  // Duration & Lessons
  let durationStr = '6 Weeks · 18 Modules';
  let lessonCount = 18;
  if ('duration' in course && course.duration) {
    durationStr = course.duration;
  } else if ('stats' in course && course.stats) {
    const mins = course.stats.totalDurationSec ? Math.round(course.stats.totalDurationSec / 60) : 0;
    lessonCount = course.stats.lessonCount || 0;
    durationStr = mins > 0 ? `${lessonCount} Lessons · ${mins}m` : `${lessonCount} Lessons`;
  }

  // Thumbnail
  const thumbnail: string =
    'thumbnail' in course && typeof course.thumbnail === 'string'
      ? course.thumbnail
      : 'coverImageUrl' in course && typeof course.coverImageUrl === 'string'
        ? course.coverImageUrl
        : 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&w=800&q=80';

  const progressPercent = 'progressPercent' in course ? course.progressPercent : undefined;

  return (
    <Card
      variant="interactive"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        padding: 0,
        backgroundColor: 'var(--color-slate-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-xl)',
      }}
    >
      {/* 16:9 Thumbnail Header */}
      <Link
        href={`/courses/${slug}`}
        style={{
          position: 'relative',
          display: 'block',
          width: '100%',
          aspectRatio: '16/9',
          overflow: 'hidden',
          backgroundColor: 'var(--color-navy-deep)',
        }}
      >
        <Image
          src={thumbnail}
          alt={title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          style={{
            objectFit: 'cover',
            transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="course-card-thumb"
        />
        {/* Dark Vignette Overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(6,30,48,0.2) 0%, rgba(6,30,48,0.85) 100%)',
          }}
        />

        {/* Floating Category Pill */}
        <div
          style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            zIndex: 2,
          }}
        >
          <Badge variant="orange" size="sm">
            {categoryName}
          </Badge>
        </div>

        {/* Floating Level Pill */}
        <div
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            zIndex: 2,
          }}
        >
          <Badge
            variant={level === 'Executive' || level === 'advanced' ? 'gold' : 'slate'}
            size="sm"
          >
            {level}
          </Badge>
        </div>

        {/* Play Icon Hint on Hover */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2,
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 132, 41, 0.9)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#031320',
              boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
            }}
          >
            <Play size={18} fill="#031320" style={{ marginLeft: '2px' }} />
          </div>
        </div>
      </Link>

      {/* Card Content Body */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          justifyContent: 'space-between',
          padding: '20px',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {/* Metadata Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              fontSize: '12px',
              color: 'var(--color-muted)',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Clock size={13} color="var(--color-orange)" />
              {durationStr}
            </span>
            <span>·</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <BookOpen size={13} />
              {lessonCount} Lessons
            </span>
          </div>

          {/* Title */}
          <Link href={`/courses/${slug}`}>
            <h3
              className="font-heading"
              style={{
                fontSize: '18px',
                fontWeight: 700,
                color: 'var(--color-cream)',
                lineHeight: 1.35,
                transition: 'color 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--color-orange)')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--color-cream)')}
            >
              {title}
            </h3>
          </Link>

          {subtitle && (
            <p
              style={{
                fontSize: '13px',
                color: 'var(--color-muted)',
                lineHeight: 1.5,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {subtitle}
            </p>
          )}
        </div>

        {/* Progress or Instructor Footer */}
        <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '14px' }}>
          {showProgress && typeof progressPercent === 'number' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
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
                <span style={{ color: 'var(--color-orange)' }}>{progressPercent}%</span>
              </div>
              <ProgressBar value={progressPercent} size="sm" color="orange" />
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    position: 'relative',
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    overflow: 'hidden',
                    backgroundColor: 'var(--color-slate-raised)',
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <Image
                    src={instructorAvatar}
                    alt={instructorName}
                    fill
                    sizes="28px"
                    style={{ objectFit: 'cover' }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-cream)' }}>
                    {instructorName}
                  </span>
                  <span style={{ fontSize: '10px', color: 'var(--color-muted)' }}>
                    {instructorRole}
                  </span>
                </div>
              </div>

              <Link
                href={`/courses/${slug}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '2px',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--color-orange)',
                }}
              >
                <span>Syllabus</span>
                <ChevronRight size={14} />
              </Link>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
