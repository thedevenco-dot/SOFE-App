'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, X, Compass, FileText, Library, Sparkles, Play } from 'lucide-react';
import { apiClient, ApiSearchResults, ApiClientError } from '../../lib/api-client';
import { Badge } from '../../components/ui/Badge';
import { Tabs, TabItem } from '../../components/ui/Tabs';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { CourseCard } from '../../components/cards/CourseCard';
import { ArticleCard } from '../../components/cards/ArticleCard';
import { BookCard } from '../../components/cards/BookCard';
import { ApiStateView } from '../../components/ui/ApiStateView';

const SEARCH_TABS: TabItem[] = [
  { id: 'all', label: 'All Content' },
  { id: 'course', label: 'Courses' },
  { id: 'article', label: 'Playbooks' },
  { id: 'book', label: 'Books' },
  { id: 'video', label: 'Videos' },
];

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams?.get('q') || '';
  const initialType =
    (searchParams?.get('type') as 'all' | 'course' | 'article' | 'book' | 'video') || 'all';

  const [queryInput, setQueryInput] = useState(initialQuery);
  const [activeType, setActiveType] = useState<'all' | 'course' | 'article' | 'book' | 'video'>(
    initialType,
  );

  const [results, setResults] = useState<ApiSearchResults | null>(null);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialQuery.trim()) {
      setResults(null);
      setTotal(0);
      return;
    }

    let mounted = true;
    setLoading(true);
    setError(null);

    apiClient
      .search(initialQuery.trim(), activeType)
      .then((res) => {
        if (!mounted) return;
        setResults(res.data);
        setTotal(res.meta.total);
      })
      .catch((err) => {
        if (!mounted) return;
        if (err instanceof ApiClientError) {
          setError(err.message);
        } else {
          setError('Failed to perform search. Backend may be offline.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [initialQuery, activeType]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryInput.trim()) return;
    router.push(`/search?q=${encodeURIComponent(queryInput.trim())}&type=${activeType}`);
  };

  const handleTabChange = (typeId: string) => {
    const t = typeId as 'all' | 'course' | 'article' | 'book' | 'video';
    setActiveType(t);
    if (initialQuery) {
      router.push(`/search?q=${encodeURIComponent(initialQuery)}&type=${t}`);
    }
  };

  const handleClear = () => {
    setQueryInput('');
    router.push('/search');
  };

  return (
    <div className="container" style={{ paddingTop: '36px', paddingBottom: '80px' }}>
      {/* Header */}
      <div style={{ maxWidth: '780px', marginBottom: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <Badge variant="orange" size="sm">
            Universal Search
          </Badge>
          <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
            SOFE Knowledge Graph
          </span>
        </div>
        <h1
          className="font-heading"
          style={{
            fontSize: 'clamp(2rem, 3.8vw, 3rem)',
            fontWeight: 700,
            color: 'var(--color-cream)',
            lineHeight: 1.18,
          }}
        >
          Search Across the Operating System
        </h1>
        <p
          style={{
            fontSize: '14px',
            color: 'var(--color-muted)',
            marginTop: '8px',
            lineHeight: 1.6,
          }}
        >
          Query courses, founder playbooks, executive summaries, and instructional syllabus lessons
          in real time.
        </p>
      </div>

      {/* Search Input and Type Tabs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '32px' }}>
        <form onSubmit={handleSubmit} style={{ maxWidth: '640px', width: '100%' }}>
          <Input
            placeholder="Type search terms (e.g. dilution, counter-positioning, SAFE)..."
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            icon={<Search size={18} />}
            iconRight={
              queryInput ? (
                <button
                  type="button"
                  onClick={handleClear}
                  style={{ color: 'var(--color-muted)', display: 'flex', cursor: 'pointer' }}
                >
                  <X size={16} />
                </button>
              ) : undefined
            }
          />
        </form>

        <Tabs tabs={SEARCH_TABS} activeTab={activeType} onChange={handleTabChange} />
      </div>

      {/* Results Count Header */}
      {initialQuery && (
        <div style={{ marginBottom: '24px', fontSize: '13px', color: 'var(--color-muted)' }}>
          {loading ? (
            <span>Querying the SOFE curriculum for &ldquo;{initialQuery}&rdquo;...</span>
          ) : (
            <span>
              Found <strong>{total}</strong> {total === 1 ? 'match' : 'matches'} for &ldquo;
              {initialQuery}&rdquo;
            </span>
          )}
        </div>
      )}

      {/* Results Content */}
      {loading ? (
        <ApiStateView type="loading" />
      ) : error ? (
        <ApiStateView
          type="error"
          title="Search Service Unavailable"
          message={error}
          retry={() => {
            if (initialQuery) {
              router.push(`/search?q=${encodeURIComponent(initialQuery)}&type=${activeType}`);
            }
          }}
        />
      ) : !initialQuery ? (
        <Card
          variant="default"
          style={{
            padding: '48px 32px',
            textAlign: 'center',
            maxWidth: '560px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-xl)',
          }}
        >
          <Sparkles size={28} color="var(--color-orange)" style={{ margin: '0 auto 12px' }} />
          <h3 className="font-heading" style={{ fontSize: '18px', color: 'var(--color-cream)' }}>
            Enter a Search Query
          </h3>
          <p
            style={{
              fontSize: '13px',
              color: 'var(--color-muted)',
              marginTop: '6px',
              lineHeight: 1.55,
            }}
          >
            Discover specific course modules, tactical founder guides, or executive book summaries
            across the entire academy.
          </p>
        </Card>
      ) : total === 0 ? (
        <ApiStateView
          type="empty"
          title="No Matching Content Found"
          message={`No courses, playbooks, or books in the database matched "${initialQuery}". Try searching for broader terms like "dilution" or "strategy".`}
          retry={handleClear}
          actionText="Clear Query"
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
          {/* Courses Results */}
          {results?.courses && results.courses.length > 0 && (
            <div>
              <div
                style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}
              >
                <Compass size={18} color="var(--color-orange)" />
                <h2
                  className="font-heading"
                  style={{ fontSize: '20px', color: 'var(--color-cream)' }}
                >
                  Curriculum Courses ({results.courses.length})
                </h2>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                  gap: '24px',
                }}
              >
                {results.courses.map((course) => (
                  <CourseCard key={course.id || course.slug} course={course} />
                ))}
              </div>
            </div>
          )}

          {/* Articles Results */}
          {results?.articles && results.articles.length > 0 && (
            <div>
              <div
                style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}
              >
                <FileText size={18} color="var(--color-gold)" />
                <h2
                  className="font-heading"
                  style={{ fontSize: '20px', color: 'var(--color-cream)' }}
                >
                  Founder Playbooks ({results.articles.length})
                </h2>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                  gap: '24px',
                }}
              >
                {results.articles.map((article) => (
                  <ArticleCard key={article.id || article.slug} article={article} />
                ))}
              </div>
            </div>
          )}

          {/* Books Results */}
          {results?.books && results.books.length > 0 && (
            <div>
              <div
                style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}
              >
                <Library size={18} color="var(--color-success)" />
                <h2
                  className="font-heading"
                  style={{ fontSize: '20px', color: 'var(--color-cream)' }}
                >
                  Executive Books ({results.books.length})
                </h2>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                  gap: '24px',
                }}
              >
                {results.books.map((book) => (
                  <BookCard key={book.id || book.slug} book={book} />
                ))}
              </div>
            </div>
          )}

          {/* Videos Results */}
          {results?.videos && results.videos.length > 0 && (
            <div>
              <div
                style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}
              >
                <Play size={18} color="var(--color-info)" />
                <h2
                  className="font-heading"
                  style={{ fontSize: '20px', color: 'var(--color-cream)' }}
                >
                  Masterclass Videos ({results.videos.length})
                </h2>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                  gap: '24px',
                }}
              >
                {results.videos.map((video) => (
                  <Card
                    key={video.id || video.slug}
                    variant="interactive"
                    style={{
                      padding: '20px',
                      backgroundColor: 'var(--color-slate-card)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-xl)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <Badge variant="slate" size="sm">
                        Video Session
                      </Badge>
                      {typeof video.durationSec === 'number' && video.durationSec > 0 && (
                        <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                          {Math.round(video.durationSec / 60)}m
                        </span>
                      )}
                    </div>
                    <h3
                      className="font-heading"
                      style={{ fontSize: '17px', fontWeight: 700, color: 'var(--color-cream)' }}
                    >
                      {video.title}
                    </h3>
                    {video.description && (
                      <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
                        {video.description}
                      </p>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="container" style={{ padding: '64px 16px', color: 'var(--color-muted)' }}>
          Initializing search index...
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
