'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Bell, Check, CheckCheck, RefreshCw } from 'lucide-react';
import { AuthGuard } from '../../components/auth/AuthGuard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { SkeletonCard } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import { apiClient, isApiClientError, type ApiNotificationItem } from '../../lib/api-client';
import { useAuth } from '../../lib/auth-context';
import { getSafeRedirectPath } from '../../lib/utils';

function NotificationsContent() {
  const router = useRouter();
  const { isSuspended } = useAuth();
  const { showToast } = useToast();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [items, setItems] = useState<ApiNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(
    async (targetPage: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await apiClient.getNotifications({
          page: targetPage,
          limit: 20,
          unreadOnly: filter === 'unread' ? true : undefined,
        });
        const nextItems = Array.isArray(res.data) ? res.data : [];
        setItems((prev) => (append ? [...prev, ...nextItems] : nextItems));
        setHasMore(Boolean(res.meta?.hasMore));
        setPage(targetPage);
        if (typeof res.meta?.unreadCount === 'number') {
          setUnreadCount(res.meta.unreadCount);
        }
      } catch (err) {
        setError(
          isApiClientError(err) ? err.message : 'Unable to fetch notifications from backend.',
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filter],
  );

  useEffect(() => {
    void loadNotifications(1, false);
  }, [loadNotifications]);

  const handleMarkRead = async (id: string) => {
    if (isSuspended) return;
    try {
      await apiClient.markNotificationsRead({ ids: [id] });
      const nowIso = new Date().toISOString();
      setItems((prev) =>
        filter === 'unread'
          ? prev.filter((item) => item.id !== id)
          : prev.map((item) => (item.id === id ? { ...item, readAt: nowIso } : item)),
      );
      setUnreadCount((prev) => (typeof prev === 'number' ? Math.max(0, prev - 1) : prev));
    } catch (err) {
      showToast({
        title: 'Unable to mark notification read',
        description: isApiClientError(err) ? err.message : 'Please retry.',
        variant: 'error',
      });
    }
  };

  const handleMarkAllRead = async () => {
    if (isSuspended) return;
    setMarkingAll(true);
    try {
      await apiClient.markNotificationsRead({ all: true });
      const nowIso = new Date().toISOString();
      setItems((prev) =>
        filter === 'unread' ? [] : prev.map((item) => ({ ...item, readAt: item.readAt || nowIso })),
      );
      setUnreadCount(0);
      showToast({ title: 'All notifications marked as read', variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Unable to mark all as read',
        description: isApiClientError(err) ? err.message : 'Please retry.',
        variant: 'error',
      });
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div
      className="container"
      style={{ paddingTop: '32px', paddingBottom: '80px', maxWidth: '860px' }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <Badge variant="orange" size="sm">
              Inbox
            </Badge>
            {typeof unreadCount === 'number' && (
              <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                {unreadCount} unread
              </span>
            )}
          </div>
          <h1 className="font-heading" style={{ fontSize: '28px', color: 'var(--color-cream)' }}>
            Notifications
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Button
            type="button"
            variant={filter === 'all' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setFilter('all')}
          >
            All
          </Button>
          <Button
            type="button"
            variant={filter === 'unread' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setFilter('unread')}
          >
            Unread
          </Button>
          {typeof unreadCount === 'number' && unreadCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              isLoading={markingAll}
              disabled={isSuspended}
              iconLeft={<CheckCheck size={14} />}
              onClick={() => void handleMarkAllRead()}
            >
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      ) : error ? (
        <Card
          style={{
            padding: '28px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid rgba(255, 92, 92, 0.35)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <AlertCircle size={20} color="var(--color-error)" />
            <div>
              <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-cream)' }}>
                Failed to load notifications
              </p>
              <p style={{ fontSize: '12px', color: 'var(--color-muted)' }}>{error}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            iconLeft={<RefreshCw size={14} />}
            onClick={() => void loadNotifications(1, false)}
          >
            Retry
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <Card
          style={{
            padding: '44px 24px',
            textAlign: 'center',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <Bell size={24} color="var(--color-gold)" />
          <h2 className="font-heading" style={{ fontSize: '20px', color: 'var(--color-cream)' }}>
            {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
            You are all caught up on academy alerts and updates.
          </p>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {items.map((item) => {
            const isUnread = !item.readAt;
            const rawDeepLink = item.data?.deepLink;
            const safeLink =
              typeof rawDeepLink === 'string' && rawDeepLink.trim()
                ? getSafeRedirectPath(rawDeepLink, '')
                : '';

            return (
              <Card
                key={item.id}
                style={{
                  padding: '18px 20px',
                  backgroundColor: isUnread
                    ? 'rgba(255, 132, 41, 0.08)'
                    : 'var(--color-slate-card)',
                  border: isUnread
                    ? '1px solid rgba(255, 132, 41, 0.3)'
                    : '1px solid var(--color-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '16px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '4px',
                    }}
                  >
                    {isUnread && (
                      <Badge variant="orange" size="sm">
                        Unread
                      </Badge>
                    )}
                    <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                      {item.createdAt ? new Date(item.createdAt).toLocaleString() : item.type}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-cream)' }}>
                    {item.title}
                  </h3>
                  <p
                    style={{
                      fontSize: '13px',
                      color: 'var(--color-muted)',
                      marginTop: '4px',
                      lineHeight: 1.5,
                    }}
                  >
                    {item.body}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  {safeLink && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        if (isUnread) void handleMarkRead(item.id);
                        router.push(safeLink);
                      }}
                    >
                      Open
                    </Button>
                  )}
                  {isUnread && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isSuspended}
                      iconLeft={<Check size={14} />}
                      onClick={() => void handleMarkRead(item.id)}
                    >
                      Mark Read
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}

          {hasMore && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '8px' }}>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                isLoading={loadingMore}
                onClick={() => void loadNotifications(page + 1, true)}
              >
                Load More
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={null}>
      <AuthGuard>
        <NotificationsContent />
      </AuthGuard>
    </Suspense>
  );
}
