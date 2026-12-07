'use client';

import React from 'react';
import { BookOpen } from 'lucide-react';
import { Card } from '../ui/Card';
import { SafeHtml } from '../ui/SafeHtml';

export interface LessonReadingViewProps {
  bodyHtml?: string;
}

export function LessonReadingView({ bodyHtml }: LessonReadingViewProps) {
  const hasHtml = Boolean(bodyHtml && bodyHtml.trim().length > 0);

  return (
    <Card
      style={{
        padding: '28px',
        backgroundColor: 'var(--color-slate-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-xl)',
        marginBottom: '24px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
        <BookOpen size={16} color="var(--color-orange)" />
        <span className="eyebrow">Lesson Reading</span>
      </div>

      {hasHtml ? (
        <SafeHtml
          html={bodyHtml!}
          style={{
            fontSize: '15px',
            color: 'var(--color-cream-muted)',
            lineHeight: 1.75,
          }}
        />
      ) : (
        <p style={{ fontSize: '14px', color: 'var(--color-muted)' }}>
          Reading content for this lesson has not been published yet.
        </p>
      )}
    </Card>
  );
}
