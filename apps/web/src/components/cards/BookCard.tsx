'use client';

import React from 'react';
import Image from 'next/image';
import { BookOpen, ChevronRight } from 'lucide-react';
import { ApiBook } from '../../lib/api-client';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

export interface BookCardProps {
  book: ApiBook;
  onSelect?: (book: ApiBook) => void;
}

export function BookCard({ book, onSelect }: BookCardProps) {
  const title = book.title;
  const author = book.author;

  let summaryPreview = 'Essential strategic insights and frameworks for founders.';
  if (book.summaryJson?.coreHypothesis) {
    summaryPreview = book.summaryJson.coreHypothesis;
  } else if (typeof book.descriptionHtml === 'string' && book.descriptionHtml) {
    summaryPreview = book.descriptionHtml
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  let categoryName = 'Strategy';
  if (book.categoryId && typeof book.categoryId === 'object' && book.categoryId.name) {
    categoryName = book.categoryId.name;
  }

  const formatLabel = book.format === 'pdf' ? 'Full PDF Edition' : 'Executive Summary';

  const secondaryMeta =
    book.isFree === false && typeof book.priceInr === 'number' ? `₹${book.priceInr}` : 'Free';

  const coverUrl: string =
    typeof book.coverUrl === 'string' && book.coverUrl
      ? book.coverUrl
      : 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';

  return (
    <Card
      variant="interactive"
      onClick={() => onSelect?.(book)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '20px',
        gap: '16px',
        backgroundColor: 'var(--color-slate-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-xl)',
        height: '100%',
      }}
    >
      <div style={{ display: 'flex', gap: '16px' }}>
        {/* Book Cover (Aspect Ratio 2:3) */}
        <div
          style={{
            position: 'relative',
            width: '90px',
            height: '135px',
            flexShrink: 0,
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            backgroundColor: 'var(--color-navy-deep)',
            boxShadow:
              '0 6px 16px -2px rgba(0, 0, 0, 0.6), inset 2px 0 4px rgba(255, 255, 255, 0.1)',
            border: '1px solid var(--color-border-raised)',
          }}
        >
          <Image src={coverUrl} alt={title} fill sizes="90px" style={{ objectFit: 'cover' }} />
        </div>

        {/* Book Details */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Badge variant="gold" size="sm">
              {categoryName}
            </Badge>
            <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>{secondaryMeta}</span>
          </div>

          <h3
            className="font-heading"
            style={{
              fontSize: '17px',
              fontWeight: 700,
              color: 'var(--color-cream)',
              lineHeight: 1.3,
            }}
          >
            {title}
          </h3>

          <span style={{ fontSize: '12px', color: 'var(--color-muted)', fontWeight: 500 }}>
            by {author}
          </span>

          <span
            style={{
              fontSize: '11px',
              color: 'var(--color-orange)',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              marginTop: '4px',
            }}
          >
            <BookOpen size={12} />
            {formatLabel}
          </span>
        </div>
      </div>

      {/* Summary Excerpt */}
      <p
        style={{
          fontSize: '13px',
          color: 'var(--color-muted)',
          lineHeight: 1.55,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {summaryPreview}
      </p>

      {/* Card Action Footer */}
      <div
        style={{
          borderTop: '1px solid var(--color-border)',
          paddingTop: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>Founder Library</span>
        <button
          type="button"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '12px',
            fontWeight: 600,
            color: 'var(--color-orange)',
          }}
        >
          <span>Read Summary</span>
          <ChevronRight size={14} />
        </button>
      </div>
    </Card>
  );
}
