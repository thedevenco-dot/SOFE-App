'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Search, X } from 'lucide-react';
import { apiClient, ApiCourse, ApiCategory, ApiClientError } from '../../lib/api-client';
import { Badge } from '../../components/ui/Badge';
import { Tabs, TabItem } from '../../components/ui/Tabs';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { CourseCard } from '../../components/cards/CourseCard';
import { ApiStateView } from '../../components/ui/ApiStateView';

export default function CoursesPage() {
  const [categories, setCategories] = useState<TabItem[]>([
    { id: 'all', label: 'All Disciplines' },
  ]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');

  const [courses, setCourses] = useState<ApiCourse[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Load Categories on mount
  useEffect(() => {
    let mounted = true;
    apiClient
      .getCourseCategories()
      .then((res) => {
        if (!mounted) return;
        const mappedTabs: TabItem[] = [
          { id: 'all', label: 'All Disciplines' },
          ...res.data.map((cat: ApiCategory) => ({
            id: cat.slug || cat.id,
            label: cat.name,
            count: cat.courseCount,
          })),
        ];
        setCategories(mappedTabs);
      })
      .catch(() => {
        // Fallback when backend is booting
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Fetch Courses
  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getCourses({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        q: activeQuery || undefined,
        limit: 12,
      });
      setCourses(res.data);
      setNextCursor(res.meta?.nextCursor || null);
      setTotalCount(res.meta?.total || res.data.length);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to load courses from API. Please verify the backend is running.');
      }
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, activeQuery]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // Load More pagination
  const handleLoadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await apiClient.getCourses({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        q: activeQuery || undefined,
        cursor: nextCursor,
        limit: 12,
      });
      setCourses((prev) => [...prev, ...res.data]);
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
      <div style={{ maxWidth: '800px', marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <Badge variant="orange" size="sm">
            Founder Curriculum
          </Badge>
          <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
            Practitioner-Led Syllabi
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
          Disciplines of Enduring Ventures
        </h1>
        <p
          style={{
            fontSize: '14px',
            color: 'var(--color-muted)',
            marginTop: '8px',
            lineHeight: 1.6,
          }}
        >
          Modular masterclasses engineering non-consensus strategies, venture economics, defensible
          architectures, and scale execution.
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
          {/* Category Tabs */}
          <Tabs
            tabs={categories}
            activeTab={selectedCategory}
            onChange={(id) => setSelectedCategory(id)}
          />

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
              placeholder="Search curriculum..."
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
            <span style={{ color: 'var(--color-muted)' }}>Filtering by:</span>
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
              ({totalCount} {totalCount === 1 ? 'match' : 'matches'})
            </span>
          </div>
        )}
      </div>

      {/* Course List States */}
      {loading ? (
        <ApiStateView type="loading" />
      ) : error ? (
        <ApiStateView
          type="error"
          title="Curriculum Retrieval Error"
          message={error}
          retry={fetchCourses}
        />
      ) : courses.length === 0 ? (
        <ApiStateView
          type="empty"
          title="No Courses Found"
          message={
            activeQuery
              ? `No masterclasses match "${activeQuery}". Try adjusting your keywords or clearing the filter.`
              : 'There are currently no published courses in this discipline.'
          }
          retry={handleClearSearch}
          actionText="Clear Search"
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
            {courses.map((course) => (
              <CourseCard key={course.id || course.slug} course={course} />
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
                Load Next Modules
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
