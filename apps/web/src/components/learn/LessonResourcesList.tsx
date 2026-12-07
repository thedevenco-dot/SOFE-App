'use client';

import React, { useMemo } from 'react';
import { Download, ExternalLink, FileText, FolderOpen } from 'lucide-react';
import type { ApiCourseResourceItem, ApiLessonResourceEntry } from '../../lib/api-client';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

export interface LessonResourcesListProps {
  lessonId: string;
  lessonResources?: ApiLessonResourceEntry[];
  courseResources: ApiCourseResourceItem[];
  resourcesRestricted?: boolean;
}

const SAFE_EXTERNAL_URL = /^https?:\/\/.+/i;

interface DisplayResource {
  key: string;
  title: string;
  url: string;
  kind: string;
  lessonTitle?: string;
  isCurrentLesson: boolean;
}

export function LessonResourcesList({
  lessonId,
  lessonResources,
  courseResources,
  resourcesRestricted = false,
}: LessonResourcesListProps) {
  const merged = useMemo<DisplayResource[]>(() => {
    const seen = new Set<string>();
    const list: DisplayResource[] = [];

    for (const item of lessonResources || []) {
      if (!SAFE_EXTERNAL_URL.test(item.url)) continue;
      const key = `${lessonId}:${item.url}:${item.title}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        key,
        title: item.title,
        url: item.url,
        kind: item.kind,
        isCurrentLesson: true,
      });
    }

    for (const item of courseResources) {
      if (!SAFE_EXTERNAL_URL.test(item.url)) continue;
      const key = `${item.lessonId}:${item.url}:${item.title}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        key,
        title: item.title,
        url: item.url,
        kind: item.kind,
        lessonTitle: item.lessonTitle,
        isCurrentLesson: item.lessonId === lessonId,
      });
    }

    return list;
  }, [lessonId, lessonResources, courseResources]);

  const currentLessonItems = merged.filter((r) => r.isCurrentLesson);
  const otherCourseItems = merged.filter((r) => !r.isCurrentLesson);

  return (
    <Card
      style={{
        padding: '24px',
        backgroundColor: 'var(--color-slate-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-xl)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
        <FolderOpen size={16} color="var(--color-orange)" />
        <h2 className="font-heading" style={{ fontSize: '18px', color: 'var(--color-cream)' }}>
          Resources & Downloads
        </h2>
      </div>

      {merged.length === 0 ? (
        <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
          {resourcesRestricted
            ? 'Course-wide downloadable resources require active course enrollment.'
            : 'No downloadable templates or external resources are attached to this lesson.'}
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {currentLessonItems.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <span className="eyebrow">Attached to This Lesson</span>
              {currentLessonItems.map((res) => (
                <a
                  key={res.key}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--color-navy-deep)',
                    border: '1px solid var(--color-border)',
                    color: 'var(--color-cream)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <FileText size={16} color="var(--color-orange)" style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: '13px', fontWeight: 600 }}>{res.title}</span>
                    <Badge variant="slate" size="sm">
                      {res.kind}
                    </Badge>
                  </div>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: 'var(--color-orange)',
                      flexShrink: 0,
                    }}
                  >
                    {res.kind === 'link' ? 'Open' : 'Download'}
                    {res.kind === 'link' ? <ExternalLink size={13} /> : <Download size={13} />}
                  </span>
                </a>
              ))}
            </div>
          )}

          {otherCourseItems.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <span className="eyebrow">Additional Course Resources</span>
              {otherCourseItems.map((res) => (
                <a
                  key={res.key}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--color-navy-deep)',
                    border: '1px solid var(--color-border-subtle)',
                    color: 'var(--color-cream)',
                  }}
                >
                  <div
                    style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ fontSize: '13px', fontWeight: 600 }}>{res.title}</span>
                      <Badge variant="slate" size="sm">
                        {res.kind}
                      </Badge>
                    </div>
                    {res.lessonTitle && (
                      <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                        From: {res.lessonTitle}
                      </span>
                    )}
                  </div>
                  <ExternalLink size={14} color="var(--color-muted)" style={{ flexShrink: 0 }} />
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
