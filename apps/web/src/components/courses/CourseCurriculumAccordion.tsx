'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  FileText,
  FolderOpen,
  HelpCircle,
  Lock,
  Play,
  Unlock,
} from 'lucide-react';
import type { ApiLessonOutline, ApiModuleOutline } from '../../lib/api-client';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

export interface CourseCurriculumAccordionProps {
  courseSlug: string;
  modules: ApiModuleOutline[];
  isEnrolled: boolean;
  isAuthenticated: boolean;
  isPaidCourse: boolean;
}

function getLessonIcon(type: ApiLessonOutline['type']) {
  switch (type) {
    case 'video':
      return <Play size={11} fill="currentColor" />;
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

export function CourseCurriculumAccordion({
  courseSlug,
  modules,
  isEnrolled,
  isAuthenticated,
  isPaidCourse,
}: CourseCurriculumAccordionProps) {
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => {
    if (modules.length === 0) return {};
    const firstModId = modules[0].id || modules[0]._id || String(modules[0].order);
    return { [firstModId]: true };
  });

  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [modId]: !prev[modId],
    }));
  };

  if (modules.length === 0) {
    return (
      <Card
        style={{
          padding: '36px 24px',
          textAlign: 'center',
          backgroundColor: 'var(--color-slate-card)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-xl)',
        }}
      >
        <p style={{ color: 'var(--color-muted)', fontSize: '14px' }}>
          Curriculum modules for this course have not been published yet.
        </p>
      </Card>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {modules.map((module, index) => {
        const modId = module.id || module._id || `${module.order}-${index}`;
        const isExpanded = Boolean(expandedModules[modId]);
        const lessons = module.lessons || [];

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
              aria-expanded={isExpanded}
              onClick={() => toggleModule(modId)}
              style={{
                width: '100%',
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                textAlign: 'left',
                cursor: 'pointer',
                backgroundColor: isExpanded ? 'rgba(255, 255, 255, 0.02)' : 'transparent',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                <BookOpen size={16} color="var(--color-orange)" style={{ flexShrink: 0 }} />
                <h3
                  className="font-heading"
                  style={{ fontSize: '16px', color: 'var(--color-cream)', fontWeight: 600 }}
                >
                  {module.title}
                </h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                  {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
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

            {isExpanded && (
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
                {lessons.length === 0 ? (
                  <p style={{ fontSize: '12px', color: 'var(--color-muted)', padding: '6px 0' }}>
                    No published lessons in this module yet.
                  </p>
                ) : (
                  lessons.map((lesson) => {
                    const lessonId = lesson.id || lesson._id || '';
                    const lessonKey = lessonId || `${modId}-${lesson.order}`;
                    const durationLabel = formatDuration(lesson.durationSec);
                    const isPreview = Boolean(lesson.isFreePreview);
                    const isUnlocked = isEnrolled || isPreview;
                    const lessonHref = lessonId
                      ? isEnrolled || (isPreview && isAuthenticated)
                        ? `/learn/${encodeURIComponent(courseSlug)}/${encodeURIComponent(lessonId)}`
                        : isPreview && !isAuthenticated
                          ? `/login?next=${encodeURIComponent(`/learn/${courseSlug}/${lessonId}`)}`
                          : null
                      : null;

                    const rowContent = (
                      <>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            flexWrap: 'wrap',
                            minWidth: 0,
                          }}
                        >
                          <span
                            style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              backgroundColor: isUnlocked
                                ? 'rgba(255, 132, 41, 0.15)'
                                : 'rgba(255, 255, 255, 0.06)',
                              color: isUnlocked ? 'var(--color-orange)' : 'var(--color-muted)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {getLessonIcon(lesson.type)}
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

                          <Badge variant="slate" size="sm">
                            {lesson.type}
                          </Badge>

                          {isPreview && (
                            <Badge variant="gold" size="sm">
                              Free Preview
                            </Badge>
                          )}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            flexShrink: 0,
                          }}
                        >
                          {durationLabel && (
                            <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                              {durationLabel}
                            </span>
                          )}

                          {isEnrolled ? (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                fontSize: '11px',
                                fontWeight: 600,
                                color: 'var(--color-success)',
                              }}
                            >
                              <CheckCircle2 size={13} />
                              Unlocked
                            </span>
                          ) : isPreview ? (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                fontSize: '11px',
                                fontWeight: 600,
                                color: 'var(--color-gold)',
                              }}
                            >
                              <Unlock size={13} />
                              {isAuthenticated ? 'Open Preview' : 'Sign In to Preview'}
                            </span>
                          ) : (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                fontSize: '11px',
                                fontWeight: 600,
                                color: 'var(--color-muted)',
                              }}
                            >
                              <Lock size={13} />
                              {isPaidCourse
                                ? 'Locked · Paid Track'
                                : 'Locked · Enrollment Required'}
                            </span>
                          )}
                        </div>
                      </>
                    );

                    const rowStyle: React.CSSProperties = {
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '10px',
                      padding: '12px 14px',
                      backgroundColor: 'var(--color-slate-card)',
                      borderRadius: 'var(--radius-md)',
                      border: isUnlocked
                        ? '1px solid rgba(255, 132, 41, 0.22)'
                        : '1px solid var(--color-border-subtle)',
                      opacity: isUnlocked ? 1 : 0.85,
                      textDecoration: 'none',
                    };

                    if (lessonHref) {
                      return (
                        <Link
                          key={lessonKey}
                          href={lessonHref}
                          data-testid={`lesson-row-${lessonKey}`}
                          style={rowStyle}
                        >
                          {rowContent}
                        </Link>
                      );
                    }

                    return (
                      <div key={lessonKey} data-testid={`lesson-row-${lessonKey}`} style={rowStyle}>
                        {rowContent}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
