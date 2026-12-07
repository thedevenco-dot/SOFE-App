'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Bell, Check, CheckCheck, RefreshCw } from 'lucide-react';
import { apiClient, isApiClientError, type ApiNotificationItem } from '../../lib/api-client';
import { useAuth } from '../../lib/auth-context';
import { getSafeRedirectPath } from '../../lib/utils';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';
import { useToast } from '../ui/Toast';

export function NotificationBell() {
  const router = useRouter();
  const { isAuthenticated, isSuspended } = useAuth();
  const { showToast } = useToast();

  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState<number | null>(null);
  const [items, setItems] = useState<ApiNotificationItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await apiClient.getUnreadNotificationCount();
      if (typeof res.data?.count === 'number') {
        setUnreadCount(res.data.count);
      }
    } catch {
      setUnreadCount(null);
    }
  }, [isAuthenticated]);

  const fetchList = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingList(true);
    setListError(null);
    try {
      const res = await apiClient.getNotifications({ page: 1, limit: 8 });
      setItems(Array.isArray(res.data) ? res.data : []);
      if (typeof res.meta?.unreadCount === 'number') {
        setUnreadCount(res.meta.unreadCount);
      }
    } catch (err) {
      setListError(isApiClientError(err) ? err.message : 'Unable to load notifications right now.');
    } finally {
      setLoadingList(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(null);
      setItems([]);
      return;
    }
    void fetchUnreadCount();
  }, [isAuthenticated, fetchUnreadCount]);

  useEffect(() => {
    if (isOpen && isAuthenticated) {
      void fetchList();
    }
  }, [isOpen, isAuthenticated, fetchList]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleMarkOneRead = async (notification: ApiNotificationItem) => {
    if (isSuspended || notification.readAt || busyId) return;
    setBusyId(notification.id);
    try {
      await apiClient.markNotificationsRead({ ids: [notification.id] });
      const nowIso = new Date().toISOString();
      setItems((prev) =>
        prev.map((item) => (item.id === notification.id ? { ...item, readAt: nowIso } : item)),
      );
      setUnreadCount((prev) => (typeof prev === 'number' ? Math.max(0, prev - 1) : prev));
    } catch (err) {
      showToast({
        title: 'Could not mark notification read',
        description: isApiClientError(err) ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (isSuspended || markingAll) return;
    setMarkingAll(true);
    try {
      await apiClient.markNotificationsRead({ all: true });
      const nowIso = new Date().toISOString();
      setItems((prev) => prev.map((item) => ({ ...item, readAt: item.readAt || nowIso })));
      setUnreadCount(0);
      showToast({ title: 'All notifications marked as read', variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Unable to mark all as read',
        description: isApiClientError(err) ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setMarkingAll(false);
    }
  };

  const handleItemClick = async (notification: ApiNotificationItem) => {
    if (!notification.readAt) {
      await handleMarkOneRead(notification);
    }
    const rawDeepLink = notification.data?.deepLink;
    if (typeof rawDeepLink === 'string' && rawDeepLink.trim()) {
      const safeTarget = getSafeRedirectPath(rawDeepLink, '');
      if (safeTarget) {
        setIsOpen(false);
        router.push(safeTarget);
      }
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <button
        type="button"
        aria-label={
          typeof unreadCount === 'number' && unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
        aria-expanded={isOpen}
        aria-haspopup="true"
        onClick={() => setIsOpen((prev) => !prev)}
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '36px',
          height: '36px',
          borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--color-slate-raised)',
          border: '1px solid var(--color-border)',
          color: 'var(--color-cream)',
          cursor: 'pointer',
        }}
        title="Notifications"
      >
        <Bell size={16} />
        {typeof unreadCount === 'number' && unreadCount > 0 && (
          <span
            data-testid="unread-badge"
            style={{
              position: 'absolute',
              top: '-5px',
              right: '-5px',
              minWidth: '18px',
              height: '18px',
              padding: '0 4px',
              borderRadius: '999px',
              backgroundColor: 'var(--color-orange)',
              color: '#031320',
              fontSize: '10px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: 1,
            }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Notifications panel"
          style={{
            position: 'absolute',
            top: '44px',
            right: 0,
            width: 'min(360px, calc(100vw - 24px))',
            maxHeight: '460px',
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 'var(--radius-xl)',
            backgroundColor: 'var(--color-slate)',
            border: '1px solid var(--color-border-raised)',
            boxShadow: '0 20px 44px rgba(3, 19, 32, 0.75)',
            zIndex: 60,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '14px 16px',
              borderBottom: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-cream)' }}>
                Notifications
              </span>
              {typeof unreadCount === 'number' && unreadCount > 0 && (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    color: 'var(--color-orange)',
                    backgroundColor: 'rgba(255, 132, 41, 0.14)',
                    padding: '2px 7px',
                    borderRadius: 'var(--radius-pill)',
                  }}
                >
                  {unreadCount} unread
                </span>
              )}
            </div>
            {items.some((i) => !i.readAt) && !isSuspended && (
              <button
                type="button"
                disabled={markingAll}
                onClick={() => void handleMarkAllRead()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'var(--color-orange)',
                  cursor: markingAll ? 'wait' : 'pointer',
                }}
              >
                <CheckCheck size={13} />
                <span>{markingAll ? 'Updating...' : 'Mark all read'}</span>
              </button>
            )}
          </div>

          <div style={{ overflowY: 'auto', flex: 1, padding: '8px' }}>
            {loadingList ? (
              <div
                style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}
              >
                <Skeleton height="54px" />
                <Skeleton height="54px" />
              </div>
            ) : listError ? (
              <div
                style={{
                  padding: '20px 14px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <AlertCircle size={18} color="var(--color-error)" />
                <p style={{ fontSize: '12px', color: 'var(--color-muted)' }}>{listError}</p>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  iconLeft={<RefreshCw size={12} />}
                  onClick={() => void fetchList()}
                >
                  Retry
                </Button>
              </div>
            ) : items.length === 0 ? (
              <div style={{ padding: '28px 16px', textAlign: 'center' }}>
                <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  No notifications yet
                </p>
                <p style={{ fontSize: '12px', color: 'var(--color-muted)', marginTop: '4px' }}>
                  Streak alerts, new course drops, and milestones will appear here.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {items.map((item) => {
                  const isUnread = !item.readAt;
                  return (
                    <div
                      key={item.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: isUnread
                          ? 'rgba(255, 132, 41, 0.08)'
                          : 'var(--color-slate-card)',
                        border: isUnread
                          ? '1px solid rgba(255, 132, 41, 0.25)'
                          : '1px solid var(--color-border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '10px',
                        alignItems: 'flex-start',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => void handleItemClick(item)}
                        style={{
                          flex: 1,
                          minWidth: 0,
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {isUnread && (
                            <span
                              style={{
                                width: '6px',
                                height: '6px',
                                borderRadius: '50%',
                                backgroundColor: 'var(--color-orange)',
                                flexShrink: 0,
                              }}
                            />
                          )}
                          <span
                            style={{
                              fontSize: '13px',
                              fontWeight: isUnread ? 700 : 500,
                              color: 'var(--color-cream)',
                            }}
                          >
                            {item.title}
                          </span>
                        </div>
                        <p
                          style={{
                            fontSize: '12px',
                            color: 'var(--color-muted)',
                            marginTop: '3px',
                            lineHeight: 1.4,
                          }}
                        >
                          {item.body}
                        </p>
                      </button>

                      {isUnread && (
                        <button
                          type="button"
                          aria-label={`Mark ${item.title} as read`}
                          disabled={busyId === item.id}
                          onClick={() => void handleMarkOneRead(item)}
                          style={{
                            padding: '4px',
                            color: 'var(--color-orange)',
                            cursor: 'pointer',
                            flexShrink: 0,
                          }}
                          title="Mark read"
                        >
                          <Check size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div
            style={{
              padding: '10px 14px',
              borderTop: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-navy-deep)',
              textAlign: 'center',
            }}
          >
            <Link
              href="/notifications"
              onClick={() => setIsOpen(false)}
              style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-orange)' }}
            >
              View all notifications →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
