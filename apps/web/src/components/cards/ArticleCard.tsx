'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Clock, ArrowUpRight } from 'lucide-react';
import { Article } from '../../data/mock-data';
import { ApiArticle } from '../../lib/api-client';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

export interface ArticleCardProps {
  article: Article | ApiArticle;
}

export function ArticleCard({ article }: ArticleCardProps) {
  const title = article.title;
  const slug = article.slug;
  const excerpt = article.excerpt || '';

  // Topic / Category
  let categoryName = 'Strategy';
  if ('category' in article && article.category) {
    categoryName = article.category;
  } else if ('primaryTopicId' in article && article.primaryTopicId) {
    if (typeof article.primaryTopicId === 'object' && article.primaryTopicId.name) {
      categoryName = article.primaryTopicId.name;
    }
  }

  // Read time
  let readTime = '8 min read';
  if ('readTime' in article && article.readTime) {
    readTime = article.readTime;
  } else if ('readTimeMin' in article && article.readTimeMin) {
    readTime = `${article.readTimeMin} min read`;
  }

  // Author
  let authorName = 'SOFE Fellow';
  let authorRole = 'Venture Research';
  let authorAvatar =
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80';

  if ('author' in article && article.author) {
    authorName = article.author.name;
    authorAvatar = article.author.avatar || authorAvatar;
    authorRole = article.author.role || authorRole;
  } else if ('authorId' in article && article.authorId) {
    if (typeof article.authorId === 'object' && article.authorId.name) {
      authorName = article.authorId.name;
      authorAvatar = article.authorId.avatarUrl || authorAvatar;
      authorRole = article.authorId.title || authorRole;
    }
  }

  return (
    <Card
      variant="interactive"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '16px',
        backgroundColor: 'var(--color-slate-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-xl)',
        padding: '24px',
        height: '100%',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Top Badges */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Badge variant="orange" size="sm">
            {categoryName}
          </Badge>
          <span
            style={{
              fontSize: '11px',
              color: 'var(--color-muted)',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Clock size={12} color="var(--color-orange)" />
            {readTime}
          </span>
        </div>

        {/* Title */}
        <Link href={`/articles/${slug}`}>
          <h3
            className="font-heading"
            style={{
              fontSize: '19px',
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

        {excerpt && (
          <p
            style={{
              fontSize: '13px',
              color: 'var(--color-muted)',
              lineHeight: 1.6,
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {excerpt}
          </p>
        )}
      </div>

      {/* Author & Read Action Footer */}
      <div
        style={{
          borderTop: '1px solid var(--color-border)',
          paddingTop: '14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              position: 'relative',
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              overflow: 'hidden',
              backgroundColor: 'var(--color-slate-raised)',
              border: '1px solid var(--color-border)',
            }}
          >
            <Image
              src={authorAvatar}
              alt={authorName}
              fill
              sizes="30px"
              style={{ objectFit: 'cover' }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-cream)' }}>
              {authorName}
            </span>
            <span style={{ fontSize: '10px', color: 'var(--color-muted)' }}>{authorRole}</span>
          </div>
        </div>

        <Link
          href={`/articles/${slug}`}
          style={{
            width: '32px',
            height: '32px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--color-slate-raised)',
            border: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-orange)',
            transition: 'all 0.15s ease',
          }}
          title="Read essay"
        >
          <ArrowUpRight size={16} />
        </Link>
      </div>
    </Card>
  );
}
