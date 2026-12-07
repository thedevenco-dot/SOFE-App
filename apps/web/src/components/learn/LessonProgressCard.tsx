'use client';

import React from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, CheckCircle2, Clock, RefreshCw, ShieldAlert } from 'lucide-react';
import type {
  ApiEnrollmentProgressSummary,
  ApiLessonProgress,
  LessonType,
} from '../../lib/api-client';
import { formatDuration } from '../../lib/utils';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';

export interface LessonProgressCardProps {
  lessonType: LessonType;
  progress: ApiLessonProgress | null;
  enrollmentProgress: ApiEnrollmentProgressSummary | null;
  isEnrolled: boolean;
  courseCompleted?: boolean;
  isSuspended: boolean;
  saving: boolean;
  saveError: string | null;
  lastSavedAt: number | null;
  onMarkComplete?: () => void;
  onRetrySave?: () => void;
  nextLessonHref?: string | null;
  nextLessonTitle?: string | null;
}

export function LessonProgressCard({
  lessonType,
  progress,
  enrollmentProgress,
  isEnrolled,
  courseCompleted = false,
  isSuspended,
  saving,
  saveError,
  lastSavedAt,
  onMarkComplete,
  onRetrySave,
  nextLessonHref,
  nextLessonTitle,
}: LessonProgressCardProps) {
  const isCompleted = progress?.status === 'completed';
  const percent = typeof progress?.percent === 'number' ? progress.percent : 0;
  const watchedSec = typeof progress?.watchedSec === 'number' ? progress.watchedSec : 0;
  const canManuallyComplete =
    (lessonType === 'reading' || lessonType === 'resource') && !isCompleted;

  return (
    <Card
      aria-label="Lesson progress"
      style={{
        padding: '18px 22px',
        backgroundColor: 'var(--color-slate-card)',
        border: isCompleted
          ? '1px solid rgba(61, 214, 140, 0.35)'
          : '1px solid var(--color-border)',
        borderRadius: 'var(--radius-xl)',
        marginBottom: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <Badge variant={isCompleted ? 'emerald' : percent > 0 ? 'orange' : 'slate'} size="sm">
            {isCompleted ? 'Completed' : percent > 0 ? 'In Progress' : 'Not Started'}
          </Badge>

          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-cream)' }}>
            {percent}%
          </span>

          {lessonType === 'video' && watchedSec > 0 && (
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
              Saved position: {formatDuration(watchedSec)}
            </span>
          )}

          {typeof progress?.quizScore === 'number' && (
            <span style={{ fontSize: '12px', color: 'var(--color-gold)', fontWeight: 600 }}>
              Latest Quiz Score: {progress.quizScore}%
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {saving && (
            <span role="status" style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
              Saving progress...
            </span>
          )}
          {!saving && !saveError && lastSavedAt && (
            <span role="status" style={{ fontSize: '12px', color: 'var(--color-success)' }}>
              Progress saved
            </span>
          )}
          {isEnrolled && enrollmentProgress && (
            <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
              Course:{' '}
              <strong style={{ color: 'var(--color-cream)' }}>{enrollmentProgress.percent}%</strong>{' '}
              ({enrollmentProgress.completedLessonCount} completed)
            </span>
          )}
          {courseCompleted && (
            <Badge variant="emerald" size="sm">
              Course Completed
            </Badge>
          )}
        </div>
      </div>

      <ProgressBar value={percent} size="sm" color={isCompleted ? 'success' : 'orange'} />

      {saveError && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            padding: '10px 12px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'rgba(255, 92, 92, 0.12)',
            border: '1px solid rgba(255, 92, 92, 0.35)',
            fontSize: '12px',
            color: '#ff9c9c',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>Failed to save progress: {saveError}</span>
          </div>
          {onRetrySave && !isSuspended && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={saving}
              iconLeft={<RefreshCw size={13} />}
              onClick={onRetrySave}
            >
              Retry Save
            </Button>
          )}
        </div>
      )}

      {(canManuallyComplete || (isCompleted && nextLessonHref)) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            paddingTop: '4px',
          }}
        >
          {canManuallyComplete && onMarkComplete ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <Button
                type="button"
                variant="primary"
                size="sm"
                isLoading={saving}
                disabled={isSuspended || saving}
                iconLeft={<CheckCircle2 size={15} />}
                onClick={onMarkComplete}
              >
                Mark Lesson as Completed
              </Button>
              {isSuspended && (
                <span
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-orange)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <ShieldAlert size={13} />
                  Disabled in read-only mode (ACCOUNT_SUSPENDED)
                </span>
              )}
            </div>
          ) : (
            <span
              style={{
                fontSize: '12px',
                color: 'var(--color-success)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={14} />
              Lesson completed
            </span>
          )}

          {isCompleted && nextLessonHref && nextLessonTitle && (
            <Link href={nextLessonHref}>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                iconRight={<ArrowRight size={14} />}
              >
                Next: {nextLessonTitle}
              </Button>
            </Link>
          )}
        </div>
      )}
    </Card>
  );
}
