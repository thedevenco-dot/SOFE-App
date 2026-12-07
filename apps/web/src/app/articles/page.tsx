'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Search, X } from 'lucide-react';
import { apiClient, ApiArticle, ApiTopic, ApiClientError } from '../../lib/api-client';
import { Badge } from '../../components/ui/Badge';
import { Tabs, TabItem } from '../../components/ui/Tabs';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ArticleCard } from '../../components/cards/ArticleCard';
import { ApiStateView } from '../../components/ui/ApiStateView';

const DEFAULT_TOPIC_TABS: TabItem[] = [
  { id: 'all', label: 'All Playbooks' },
  { id: 'fundraising', label: 'Fundraising' },
  { id: 'strategy', label: 'Strategy' },
  { id: 'product', label: 'Product' },
];

export default function ArticlesPage() {
  const [topicTabs, setTopicTabs] = useState<TabItem[]>(DEFAULT_TOPIC_TABS);
  const [activeTopic, setActiveTopic] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');

  const [articles, setArticles] = useState<ApiArticle[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Load real topics from GET /api/v1/topics?isTab=true
  useEffect(() => {
    let mounted = true;
    apiClient
      .getTopics(true)
      .then((res) => {
        if (!mounted || !Array.isArray(res.data) || res.data.length === 0) return;
        setTopicTabs([
          { id: 'all', label: 'All Playbooks' },
          ...res.data.map((t: ApiTopic) => ({
            id: t.slug || t.id,
            label: t.name,
          })),
        ]);
      })
      .catch(() => {
        // Retain fallback topic tabs if topics endpoint is unreachable
      });
    return () => {
      mounted = false;
    };
  }, []);

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getArticles({
        topic: activeTopic !== 'all' ? activeTopic : undefined,
        q: activeQuery || undefined,
        limit: 12,
      });
      setArticles(res.data);
      setNextCursor(res.meta?.nextCursor || null);
      setTotalCount(res.meta?.total || res.data.length);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to load articles from API. Please verify the backend is running.');
      }
    } finally {
      setLoading(false);
    }
  }, [activeTopic, activeQuery]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const handleLoadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await apiClient.getArticles({
        topic: activeTopic !== 'all' ? activeTopic : undefined,
        q: activeQuery || undefined,
        cursor: nextCursor,
        limit: 12,
      });
      setArticles((prev) => [...prev, ...res.data]);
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
          <Badge variant="orange" size="sm">
            Startup World
          </Badge>
          <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
            Founder Essays & Case Analyses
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
          Non-Consensus Founder Playbooks
        </h1>
        <p
          style={{
            fontSize: '14px',
            color: 'var(--color-muted)',
            marginTop: '8px',
            lineHeight: 1.6,
          }}
        >
          Deep-dive analytical essays deconstructing market defensibility, term sheet negotiation,
          cap table economics, and high-velocity scaling.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          marginBottom: '32px',
          paddingBottom: '24px',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          {/* Topic Tabs */}
          <Tabs tabs={topicTabs} activeTab={activeTopic} onChange={(id) => setActiveTopic(id)} />

          {/* Search Box */}
          <form
            onSubmit={handleSearchSubmit}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '320px',
            }}
          >
            <Input
              type="text"
              placeholder="Search playbooks..."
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

        {/* Active Query Filter Pill */}
        {activeQuery && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
            <span style={{ color: 'var(--color-muted)' }}>Filtering essays by:</span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'rgba(255, 132, 41, 0.15)',
                color: 'var(--color-orange)',
                fontWeight: 600,
                fontSize: '12px',
              }}
            >
              "{activeQuery}"
              <button
                onClick={handleClearSearch}
                style={{ color: 'var(--color-orange)', display: 'flex', cursor: 'pointer' }}
              >
                <X size={13} />
              </button>
            </span>
            <span style={{ color: 'var(--color-muted)', fontSize: '12px' }}>
              ({totalCount} {totalCount === 1 ? 'article' : 'articles'})
            </span>
          </div>
        )}
      </div>

      {/* Article Grid States */}
      {loading ? (
        <ApiStateView type="loading" />
      ) : error ? (
        <ApiStateView
          type="error"
          title="Playbook Retrieval Error"
          message={error}
          retry={fetchArticles}
        />
      ) : articles.length === 0 ? (
        <ApiStateView
          type="empty"
          title="No Playbooks Found"
          message={
            activeQuery
              ? `No articles match "${activeQuery}". Try broadening your search or clearing the query.`
              : 'There are currently no published playbooks in this category.'
          }
          retry={handleClearSearch}
          actionText="Clear Filter"
        />
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: '24px',
            }}
          >
            {articles.map((article) => (
              <ArticleCard key={article.id || article.slug} article={article} />
            ))}
          </div>

          {/* Load More Button */}
          {nextCursor && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '48px' }}>
              <Button
                variant="secondary"
                size="md"
                onClick={handleLoadMore}
                isLoading={loadingMore}
              >
                Load Next Playbooks
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
