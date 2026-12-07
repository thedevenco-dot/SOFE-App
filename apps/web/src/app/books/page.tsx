'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Search, X } from 'lucide-react';
import { apiClient, ApiBook, ApiClientError } from '../../lib/api-client';
import { Badge } from '../../components/ui/Badge';
import { BookCard } from '../../components/cards/BookCard';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ApiStateView } from '../../components/ui/ApiStateView';
import { SafeHtml } from '../../components/ui/SafeHtml';

export default function BooksPage() {
  const [books, setBooks] = useState<ApiBook[]>([]);
  const [selectedBook, setSelectedBook] = useState<ApiBook | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getBooks({
        q: activeQuery || undefined,
        limit: 12,
      });
      setBooks(res.data);
      setNextCursor(res.meta?.nextCursor || null);
      setTotalCount(res.meta?.total || res.data.length);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to load books from API. Please verify the backend is running.');
      }
    } finally {
      setLoading(false);
    }
  }, [activeQuery]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const handleLoadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await apiClient.getBooks({
        q: activeQuery || undefined,
        cursor: nextCursor,
        limit: 12,
      });
      setBooks((prev) => [...prev, ...res.data]);
      setNextCursor(res.meta?.nextCursor || null);
    } catch {
      // pagination error
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveQuery(searchQuery.trim());
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setActiveQuery('');
  };

  return (
    <div className="container" style={{ paddingTop: '36px', paddingBottom: '80px' }}>
      {/* Header */}
      <div style={{ maxWidth: '780px', marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <Badge variant="gold" size="sm">
            Startup Library
          </Badge>
          <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
            Curated Reading List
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
          The Canon of Enduring Strategy
        </h1>
        <p
          style={{
            fontSize: '14px',
            color: 'var(--color-muted)',
            marginTop: '8px',
            lineHeight: 1.6,
          }}
        >
          Distilled executive summaries of foundational books every founder must internalize.
          Spanning defensibility, product-market fit, fundraising, and company culture.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          marginBottom: '28px',
          paddingBottom: '20px',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
          Showing <strong>{books.length}</strong> of <strong>{totalCount}</strong> curated volumes
        </span>

        {/* Search Input */}
        <form
          onSubmit={handleSearchSubmit}
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '320px',
          }}
        >
          <Input
            placeholder="Search volumes or authors..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search size={16} />}
            iconRight={
              searchQuery ? (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  style={{ color: 'var(--color-muted)', display: 'flex' }}
                >
                  <X size={15} />
                </button>
              ) : undefined
            }
          />
        </form>
      </div>

      {/* State Rendering */}
      {loading ? (
        <ApiStateView type="loading" />
      ) : error ? (
        <ApiStateView
          type="error"
          title="Executive Library Unavailable"
          message={error}
          retry={fetchBooks}
          actionText="Retry Fetching Books"
        />
      ) : books.length > 0 ? (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: '24px',
            }}
          >
            {books.map((book) => (
              <BookCard
                key={book.id || book.slug}
                book={book}
                onSelect={(b) => setSelectedBook(b as ApiBook)}
              />
            ))}
          </div>

          {nextCursor && (
            <div style={{ textAlign: 'center', marginTop: '48px' }}>
              <Button
                variant="secondary"
                size="md"
                onClick={handleLoadMore}
                isLoading={loadingMore}
              >
                Load More Books
              </Button>
            </div>
          )}
        </>
      ) : (
        <ApiStateView
          type="empty"
          title="No Published Books Found"
          message={
            activeQuery
              ? `No volumes matched your search "${activeQuery}".`
              : 'There are currently no books published in the database.'
          }
          retry={handleClearSearch}
          actionText="Clear Search"
        />
      )}

      {/* Summary Modal for Selected Book */}
      {selectedBook && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(3, 19, 32, 0.82)',
            backdropFilter: 'blur(8px)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
          onClick={() => setSelectedBook(null)}
        >
          <div
            style={{
              backgroundColor: 'var(--color-slate)',
              border: '1px solid var(--color-border-raised)',
              borderRadius: 'var(--radius-xl)',
              maxWidth: '640px',
              width: '100%',
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: '32px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              boxShadow: 'var(--shadow-elevated)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}
            >
              <div>
                <Badge variant="gold" size="sm">
                  {selectedBook.format === 'pdf' ? 'Full PDF Edition' : 'Executive Summary'}
                </Badge>
                <h2
                  className="font-heading"
                  style={{
                    fontSize: '22px',
                    color: 'var(--color-cream)',
                    fontWeight: 700,
                    marginTop: '8px',
                  }}
                >
                  {selectedBook.title}
                </h2>
                <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                  By {selectedBook.author}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBook(null)}
                style={{
                  color: 'var(--color-muted)',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {selectedBook.summaryJson?.coreHypothesis && (
              <div
                style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--color-slate-card)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <span
                  style={{
                    display: 'block',
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: 'var(--color-gold)',
                    marginBottom: '6px',
                  }}
                >
                  Core Thesis
                </span>
                <p style={{ fontSize: '14px', color: 'var(--color-cream)', lineHeight: 1.6 }}>
                  {selectedBook.summaryJson.coreHypothesis}
                </p>
              </div>
            )}

            {Array.isArray(selectedBook.summaryJson?.keyTakeaways) &&
              selectedBook.summaryJson.keyTakeaways.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: 'var(--color-orange)',
                    }}
                  >
                    Key Takeaways
                  </span>
                  <ul
                    style={{
                      paddingLeft: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      fontSize: '14px',
                      color: 'var(--color-cream-muted)',
                      lineHeight: 1.6,
                    }}
                  >
                    {selectedBook.summaryJson.keyTakeaways.map((takeaway, idx) => (
                      <li key={idx}>{takeaway}</li>
                    ))}
                  </ul>
                </div>
              )}

            {selectedBook.descriptionHtml && (
              <SafeHtml
                html={selectedBook.descriptionHtml}
                style={{ fontSize: '14px', color: 'var(--color-cream)', lineHeight: 1.65 }}
              />
            )}

            {!selectedBook.summaryJson?.coreHypothesis &&
              !selectedBook.summaryJson?.keyTakeaways?.length &&
              !selectedBook.descriptionHtml && (
                <p style={{ fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.65 }}>
                  No summary text published yet.
                </p>
              )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
                paddingTop: '8px',
              }}
            >
              {selectedBook.fileUrl && /^https?:\/\//i.test(selectedBook.fileUrl) && (
                <a href={selectedBook.fileUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="primary" size="sm">
                    Open Resource
                  </Button>
                </a>
              )}
              <Button variant="secondary" size="sm" onClick={() => setSelectedBook(null)}>
                Close Summary
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
