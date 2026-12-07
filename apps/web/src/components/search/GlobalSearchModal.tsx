'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, BookOpen, FileText, Library, ChevronRight, Sparkles, Play } from 'lucide-react';
import { apiClient, ApiSearchResults } from '../../lib/api-client';

export interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GlobalSearchModal({ isOpen, onClose }: GlobalSearchModalProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ApiSearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResults(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiClient.search(query.trim(), 'all');
        setResults(res.data);
      } catch {
        // offline or fallback
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  const handleSelect = (url: string) => {
    onClose();
    router.push(url);
  };

  const hasResults =
    results &&
    ((results.courses && results.courses.length > 0) ||
      (results.articles && results.articles.length > 0) ||
      (results.books && results.books.length > 0) ||
      (results.videos && results.videos.length > 0));

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '80px 16px 24px',
        backgroundColor: 'rgba(3, 19, 32, 0.82)',
        backdropFilter: 'blur(8px)',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '640px',
          backgroundColor: 'var(--color-slate)',
          border: '1px solid var(--color-border-raised)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-elevated)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '75vh',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '16px 20px',
            borderBottom: '1px solid var(--color-border)',
            gap: '12px',
          }}
        >
          <Search size={20} color="var(--color-orange)" style={{ flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search disciplines, courses, essays, books..."
            style={{
              flex: 1,
              backgroundColor: 'transparent',
              border: 'none',
              outline: 'none',
              fontSize: '16px',
              fontFamily: 'var(--font-body)',
              color: 'var(--color-cream)',
            }}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              style={{
                color: 'var(--color-muted)',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <X size={16} />
            </button>
          )}
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              color: 'var(--color-muted)',
              backgroundColor: 'rgba(255, 255, 255, 0.06)',
              padding: '3px 8px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--color-border)',
            }}
          >
            ESC
          </span>
        </div>

        {/* Results Viewport */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          {loading && (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--color-muted)' }}>
              <div
                style={{
                  width: '24px',
                  height: '24px',
                  border: '2px solid var(--color-orange)',
                  borderRightColor: 'transparent',
                  borderRadius: '50%',
                  margin: '0 auto 8px',
                  animation: 'spin 0.8s linear infinite',
                }}
              />
              <span style={{ fontSize: '13px' }}>Searching SOFE Operating System...</span>
            </div>
          )}

          {!loading && !query && (
            <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--color-muted)' }}>
              <Sparkles size={28} color="var(--color-gold)" style={{ margin: '0 auto 12px' }} />
              <p style={{ fontSize: '14px', color: 'var(--color-cream)', fontWeight: 500 }}>
                Explore Founder Knowledge
              </p>
              <p style={{ fontSize: '12px', marginTop: '4px' }}>
                Type a topic like "Product Market Fit", "Venture Capital", or "Hiring"
              </p>
            </div>
          )}

          {!loading && query && !hasResults && (
            <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--color-muted)' }}>
              <p style={{ fontSize: '14px', color: 'var(--color-cream)' }}>
                No direct matches found for "{query}"
              </p>
              <p style={{ fontSize: '12px', marginTop: '6px' }}>
                Try searching for related keywords or browse our catalog.
              </p>
            </div>
          )}

          {!loading && results && (
            <>
              {/* Courses */}
              {results.courses && results.courses.length > 0 && (
                <div>
                  <span className="eyebrow" style={{ display: 'block', marginBottom: '8px' }}>
                    Courses ({results.courses.length})
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {results.courses.map((c) => {
                      const instructorName =
                        c.instructors && c.instructors.length > 0
                          ? c.instructors[0].name
                          : 'SOFE Faculty';
                      const durationStr = c.stats?.durationSec
                        ? `${Math.round(c.stats.durationSec / 60)}m`
                        : 'Curriculum Track';
                      return (
                        <div
                          key={c.id || c.slug}
                          onClick={() => handleSelect(`/courses/${c.slug}`)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '10px 14px',
                            borderRadius: 'var(--radius-md)',
                            backgroundColor: 'var(--color-slate-card)',
                            border: '1px solid var(--color-border)',
                            cursor: 'pointer',
                            transition: 'background-color 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = 'var(--color-slate-raised)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'var(--color-slate-card)';
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <BookOpen size={16} color="var(--color-orange)" />
                            <div>
                              <p
                                style={{
                                  fontSize: '14px',
                                  fontWeight: 600,
                                  color: 'var(--color-cream)',
                                }}
                              >
                                {c.title}
                              </p>
                              <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                                {instructorName} · {durationStr}
                              </span>
                            </div>
                          </div>
                          <ChevronRight size={16} color="var(--color-muted)" />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Articles */}
              {results.articles && results.articles.length > 0 && (
                <div>
                  <span className="eyebrow" style={{ display: 'block', marginBottom: '8px' }}>
                    Articles ({results.articles.length})
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {results.articles.map((a) => {
                      const authorName =
                        typeof a.authorId === 'object' && a.authorId?.name
                          ? a.authorId.name
                          : 'SOFE Fellow';
                      const readTime = a.readTimeMin ? `${a.readTimeMin}m read` : '5m read';
                      return (
                        <div
                          key={a.id || a.slug}
                          onClick={() => handleSelect(`/articles/${a.slug}`)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '10px 14px',
                            borderRadius: 'var(--radius-md)',
                            backgroundColor: 'var(--color-slate-card)',
                            border: '1px solid var(--color-border)',
                            cursor: 'pointer',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = 'var(--color-slate-raised)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'var(--color-slate-card)';
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <FileText size={16} color="var(--color-gold)" />
                            <div>
                              <p
                                style={{
                                  fontSize: '14px',
                                  fontWeight: 600,
                                  color: 'var(--color-cream)',
                                }}
                              >
                                {a.title}
                              </p>
                              <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                                {readTime} · {authorName}
                              </span>
                            </div>
                          </div>
                          <ChevronRight size={16} color="var(--color-muted)" />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Books */}
              {results.books && results.books.length > 0 && (
                <div>
                  <span className="eyebrow" style={{ display: 'block', marginBottom: '8px' }}>
                    Books ({results.books.length})
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {results.books.map((b) => (
                      <div
                        key={b.id || b.slug}
                        onClick={() => handleSelect('/books')}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 14px',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--color-slate-card)',
                          border: '1px solid var(--color-border)',
                          cursor: 'pointer',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'var(--color-slate-raised)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'var(--color-slate-card)';
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <Library size={16} color="var(--color-success)" />
                          <div>
                            <p
                              style={{
                                fontSize: '14px',
                                fontWeight: 600,
                                color: 'var(--color-cream)',
                              }}
                            >
                              {b.title}
                            </p>
                            <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                              {b.author}
                            </span>
                          </div>
                        </div>
                        <ChevronRight size={16} color="var(--color-muted)" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Videos */}
              {results.videos && results.videos.length > 0 && (
                <div>
                  <span className="eyebrow" style={{ display: 'block', marginBottom: '8px' }}>
                    Videos ({results.videos.length})
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {results.videos.map((v) => (
                      <div
                        key={v.id || v.slug}
                        onClick={() =>
                          handleSelect(`/search?q=${encodeURIComponent(query)}&type=video`)
                        }
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 14px',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--color-slate-card)',
                          border: '1px solid var(--color-border)',
                          cursor: 'pointer',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'var(--color-slate-raised)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'var(--color-slate-card)';
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <Play size={16} color="var(--color-info)" />
                          <div>
                            <p
                              style={{
                                fontSize: '14px',
                                fontWeight: 600,
                                color: 'var(--color-cream)',
                              }}
                            >
                              {v.title}
                            </p>
                            {typeof v.durationSec === 'number' && v.durationSec > 0 && (
                              <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                                {Math.round(v.durationSec / 60)}m video
                              </span>
                            )}
                          </div>
                        </div>
                        <ChevronRight size={16} color="var(--color-muted)" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Helper */}
        <div
          style={{
            padding: '10px 20px',
            backgroundColor: 'var(--color-slate-card)',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '11px',
            color: 'var(--color-muted)',
          }}
        >
          <span>Press ESC to dismiss</span>
          <Link
            href={`/search?q=${encodeURIComponent(query)}`}
            onClick={onClose}
            style={{ color: 'var(--color-orange)', fontWeight: 600 }}
          >
            Full search page →
          </Link>
        </div>
      </div>
    </div>
  );
}
