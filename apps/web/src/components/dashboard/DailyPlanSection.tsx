'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Circle, ListChecks, RefreshCw } from 'lucide-react';
import { apiClient, isApiClientError, type ApiDailyPlan } from '../../lib/api-client';
import { useAuth } from '../../lib/auth-context';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';
import { SkeletonCard } from '../ui/Skeleton';
import { useToast } from '../ui/Toast';

export interface DailyPlanSectionProps {
  plan: ApiDailyPlan | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onPlanUpdated: (nextPlan: ApiDailyPlan) => void;
  onTaskToggledSuccess?: () => void;
}

export function DailyPlanSection({
  plan,
  loading,
  error,
  onRetry,
  onPlanUpdated,
  onTaskToggledSuccess,
}: DailyPlanSectionProps) {
  const { isSuspended } = useAuth();
  const { showToast } = useToast();
  const [pendingTaskIds, setPendingTaskIds] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  const handleToggleTask = async (taskId: string, nextDone: boolean) => {
    if (isSuspended || !plan || pendingTaskIds[taskId]) return;

    setPendingTaskIds((prev) => ({ ...prev, [taskId]: true }));
    setActionError(null);

    try {
      const response = await apiClient.toggleDailyPlanTask(taskId, nextDone, plan.dateKey);
      onPlanUpdated(response.data);
      onTaskToggledSuccess?.();
      showToast({
        title: nextDone ? 'Task marked complete' : 'Task marked incomplete',
        variant: 'success',
      });
    } catch (err) {
      const msg = isApiClientError(err)
        ? err.message
        : 'Unable to update task right now. Please try again.';
      setActionError(msg);
      showToast({
        title: 'Task update failed',
        description: msg,
        variant: 'error',
      });
    } finally {
      setPendingTaskIds((prev) => {
        const next = { ...prev };
        delete next[taskId];
        return next;
      });
    }
  };

  if (loading) {
    return <SkeletonCard lines={4} />;
  }

  if (error) {
    return (
      <Card
        style={{
          padding: '24px',
          backgroundColor: 'var(--color-slate-card)',
          border: '1px solid rgba(255, 92, 92, 0.35)',
          borderRadius: 'var(--radius-xl)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <AlertCircle size={18} color="var(--color-error)" />
          <h2 className="font-heading" style={{ fontSize: '20px', color: 'var(--color-cream)' }}>
            Daily Learning Plan
          </h2>
        </div>
        <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>{error}</p>
        <div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            iconLeft={<RefreshCw size={14} />}
            onClick={onRetry}
          >
            Retry Daily Plan
          </Button>
        </div>
      </Card>
    );
  }

  const items = plan?.items || [];
  const completedCount = plan?.completedCount ?? items.filter((i) => i.done).length;
  const totalCount = items.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <Card
      style={{
        padding: '24px',
        backgroundColor: 'var(--color-slate-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-xl)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <ListChecks size={18} color="var(--color-orange)" />
            <h2 className="font-heading" style={{ fontSize: '20px', color: 'var(--color-cream)' }}>
              Today&apos;s Learning Plan
            </h2>
          </div>
          {plan?.dateKey && (
            <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
              Schedule for {plan.dateKey}
            </span>
          )}
        </div>

        <Badge
          variant={completedCount === totalCount && totalCount > 0 ? 'emerald' : 'orange'}
          size="sm"
        >
          {completedCount}/{totalCount} Done
        </Badge>
      </div>

      {totalCount > 0 && <ProgressBar value={progressPercent} size="sm" color="orange" />}

      {actionError && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 12px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'rgba(255, 92, 92, 0.14)',
            border: '1px solid rgba(255, 92, 92, 0.35)',
            color: '#ff9c9c',
            fontSize: '12px',
          }}
        >
          <AlertCircle size={14} style={{ flexShrink: 0 }} />
          <span>{actionError}</span>
        </div>
      )}

      {items.length === 0 ? (
        <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
          No daily plan tasks were returned for today.
        </p>
      ) : (
        <ul
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            listStyle: 'none',
            padding: 0,
            margin: 0,
          }}
        >
          {items.map((item) => {
            const isPending = Boolean(pendingTaskIds[item.id]);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={item.done}
                  disabled={isPending || isSuspended}
                  title={isSuspended ? 'Disabled in read-only suspended mode' : undefined}
                  onClick={() => void handleToggleTask(item.id, !item.done)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: item.done
                      ? 'rgba(61, 214, 140, 0.08)'
                      : 'var(--color-navy-deep)',
                    border: item.done
                      ? '1px solid rgba(61, 214, 140, 0.3)'
                      : '1px solid var(--color-border)',
                    cursor: isSuspended ? 'not-allowed' : isPending ? 'wait' : 'pointer',
                    opacity: isSuspended || isPending ? 0.65 : 1,
                    textAlign: 'left',
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    {item.done ? (
                      <CheckCircle2
                        size={18}
                        color="var(--color-success)"
                        style={{ flexShrink: 0 }}
                      />
                    ) : (
                      <Circle size={18} color="var(--color-muted)" style={{ flexShrink: 0 }} />
                    )}
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: 500,
                        color: item.done ? 'var(--color-cream-muted)' : 'var(--color-cream)',
                        textDecoration: item.done ? 'line-through' : 'none',
                      }}
                    >
                      {item.label}
                    </span>
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--color-muted)', flexShrink: 0 }}>
                    {isPending ? 'Saving...' : item.key.replace('_', ' ')}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
