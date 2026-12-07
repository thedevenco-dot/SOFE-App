'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { ArrowLeft, Clock, Calendar } from 'lucide-react';
import { apiClient, ApiArticle, ApiClientError } from '../../../lib/api-client';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ApiStateView } from '../../../components/ui/ApiStateView';
import { SafeHtml } from '../../../components/ui/SafeHtml';

export default function ArticleDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [article, setArticle] = useState<ApiArticle | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    setNotFound(false);

    apiClient
      .getArticleBySlug(slug)
      .then((res) => {
        if (!mounted) return;
        setArticle(res.data);
      })
      .catch((err) => {
        if (!mounted) return;
        if (
          err instanceof ApiClientError &&
          (err.statusCode === 404 || err.code === 'ARTICLE_NOT_FOUND')
        ) {
          setNotFound(true);
        } else {
          setError(err instanceof Error ? err.message : 'Failed to retrieve article details');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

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
            Playbook Not Found
          </h1>
          <p
            style={{
              color: 'var(--color-muted)',
              marginTop: '8px',
              marginBottom: '24px',
              fontSize: '14px',
            }}
          >
            The requested article &ldquo;{slug}&rdquo; is not available in the library.
          </p>
          <Link href="/articles">
            <Button variant="primary">Return to Playbooks</Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="container" style={{ padding: '64px 16px' }}>
        <ApiStateView
          type="error"
          title="Unable to Load Playbook"
          message={error || 'An unexpected error occurred while communicating with the API.'}
          retry={() => window.location.reload()}
        />
      </div>
    );
  }

  const topicName =
    typeof article.primaryTopicId === 'object' && article.primaryTopicId?.name
      ? article.primaryTopicId.name
      : 'Venture Strategy';

  const author = typeof article.authorId === 'object' && article.authorId ? article.authorId : null;

  const readTimeStr = article.readTimeMin ? `${article.readTimeMin} min read` : '8 min read';
  const publishedDateStr = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Published';

  return (
    <div style={{ paddingTop: '32px', paddingBottom: '96px' }}>
      <article className="container" style={{ maxWidth: '780px', margin: '0 auto' }}>
        {/* Breadcrumb Navigation */}
        <div style={{ marginBottom: '24px' }}>
          <Link
            href="/articles"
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
            <span>All Playbooks</span>
          </Link>
        </div>

        {/* Editorial Header */}
        <header
          style={{ display: 'flex', flexDirection: 'column', gap: '18px', marginBottom: '36px' }}
        >
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <Badge variant="orange" size="sm">
              {topicName}
            </Badge>
            <span
              style={{
                fontSize: '12px',
                color: 'var(--color-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <Clock size={12} color="var(--color-orange)" />
              {readTimeStr}
            </span>
            <span style={{ color: 'var(--color-border)' }}>·</span>
            <span
              style={{
                fontSize: '12px',
                color: 'var(--color-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <Calendar size={12} />
              {publishedDateStr}
            </span>
          </div>

          <h1
            className="font-heading"
            style={{
              fontSize: 'clamp(2.25rem, 4.2vw, 3.25rem)',
              fontWeight: 700,
              color: 'var(--color-cream)',
              lineHeight: 1.18,
            }}
          >
            {article.title}
          </h1>

          {article.excerpt && (
            <p
              style={{
                fontSize: 'clamp(1.05rem, 1.8vw, 1.25rem)',
                color: 'var(--color-cream-muted)',
                lineHeight: 1.6,
                fontStyle: 'italic',
              }}
            >
              {article.excerpt}
            </p>
          )}

          {/* Author Capsule */}
          {author && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                paddingTop: '16px',
                borderTop: '1px solid var(--color-border)',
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
                {author.avatarUrl ? (
                  <Image
                    src={author.avatarUrl}
                    alt={author.name}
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
                      fontSize: '14px',
                    }}
                  >
                    {author.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  {author.name}
                </span>
                {author.title && (
                  <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                    {author.title}
                  </span>
                )}
              </div>
            </div>
          )}
        </header>

        {/* Cover Image (Backend coverUrl) */}
        {article.coverUrl && /^https?:\/\//i.test(article.coverUrl) && (
          <div
            style={{
              marginBottom: '36px',
              borderRadius: 'var(--radius-xl)',
              overflow: 'hidden',
              border: '1px solid var(--color-border-raised)',
              backgroundColor: 'var(--color-slate-card)',
              aspectRatio: '16 / 9',
              position: 'relative',
            }}
          >
            <img
              src={article.coverUrl}
              alt={article.coverAlt || article.title}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          </div>
        )}

        {/* Article Body (Sanitized bodyHtml) */}
        <div
          style={{
            borderBottom: '1px solid var(--color-border)',
            paddingBottom: '48px',
          }}
        >
          {article.bodyHtml ? (
            <SafeHtml html={article.bodyHtml} />
          ) : (
            <p style={{ color: 'var(--color-muted)', fontSize: '16px', lineHeight: 1.8 }}>
              {article.excerpt || 'Full article content is not available.'}
            </p>
          )}
        </div>

        {/* Back Link Footer */}
        <div style={{ marginTop: '36px' }}>
          <Link
            href="/articles"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '14px',
              color: 'var(--color-orange)',
              fontWeight: 600,
            }}
          >
            <ArrowLeft size={16} />
            <span>Return to all founder playbooks</span>
          </Link>
        </div>
      </article>
    </div>
  );
}
