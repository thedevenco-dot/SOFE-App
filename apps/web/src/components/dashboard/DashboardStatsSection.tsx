'use client';

import React from 'react';
import { Award, Clock, Flame, RefreshCw, Sparkles, TrendingUp, AlertCircle } from 'lucide-react';
import type { UserStatsResponseDto } from '../../lib/api-client';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';
import { SkeletonCard } from '../ui/Skeleton';

export interface DashboardStatsSectionProps {
  stats: UserStatsResponseDto | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function DashboardStatsSection({
  stats,
  loading,
  error,
  onRetry,
}: DashboardStatsSectionProps) {
  if (loading) {
    return (
      <div
        aria-label="Loading learning statistics"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '16px',
          marginBottom: '36px',
        }}
      >
        <SkeletonCard lines={2} />
        <SkeletonCard lines={2} />
        <SkeletonCard lines={2} />
        <SkeletonCard lines={2} />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <Card
        variant="default"
        style={{
          padding: '20px 24px',
          marginBottom: '36px',
          border: '1px solid rgba(255, 92, 92, 0.35)',
          backgroundColor: 'var(--color-slate-card)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <AlertCircle size={20} color="var(--color-error)" />
          <div>
            <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-cream)' }}>
              Unable to load learning statistics
            </p>
            <p style={{ fontSize: '12px', color: 'var(--color-muted)', marginTop: '2px' }}>
              {error || 'Statistics endpoint did not return data.'}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          iconLeft={<RefreshCw size={14} />}
          onClick={onRetry}
        >
          Retry Stats
        </Button>
      </Card>
    );
  }

  const { progressRing, practiceStats, achievementsSummary, learningTimeChart } = stats;
  const maxChartMinutes = Math.max(10, ...learningTimeChart.map((d) => d.minutes));

  return (
    <section aria-label="Learning Statistics" style={{ marginBottom: '40px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '16px',
        }}
      >
        {/* Active Streak */}
        <Card
          style={{
            padding: '20px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-xl)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: 'var(--color-muted)', fontWeight: 600 }}>
              Active Streak
            </span>
            <Flame size={16} color="var(--color-orange)" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--color-cream)' }}>
            {practiceStats.currentStreak}{' '}
            <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-muted)' }}>
              {practiceStats.currentStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
          <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
            Longest streak: {practiceStats.longestStreak} days
          </span>
        </Card>

        {/* Verified Study Time */}
        <Card
          style={{
            padding: '20px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-xl)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: 'var(--color-muted)', fontWeight: 600 }}>
              Study Time Logged
            </span>
            <Clock size={16} color="var(--color-gold)" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--color-cream)' }}>
            {progressRing.hoursWatched}{' '}
            <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-muted)' }}>
              hrs
            </span>
          </div>
          <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
            {practiceStats.quizzesCompleted} quizzes completed
            {practiceStats.quizzesCompleted > 0 ? ` · ${practiceStats.avgScorePercent}% avg` : ''}
          </span>
        </Card>

        {/* Course Completion */}
        <Card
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: 'var(--color-muted)', fontWeight: 600 }}>
              Curriculum Progress
            </span>
            <TrendingUp size={16} color="var(--color-success)" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--color-cream)' }}>
            {progressRing.percent}%
          </div>
          <ProgressBar value={progressRing.percent} size="sm" color="orange" />
          <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
            {progressRing.completedCourses} of {progressRing.totalCourses} enrolled courses finished
          </span>
        </Card>

        {/* Points & Achievements */}
        <Card
          style={{
            padding: '20px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-xl)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: 'var(--color-muted)', fontWeight: 600 }}>
              Academy Points
            </span>
            <Sparkles size={16} color="var(--color-gold)" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--color-cream)' }}>
            {practiceStats.totalPoints}
          </div>
          {achievementsSummary.totalCount > 0 ? (
            <span
              style={{
                fontSize: '11px',
                color: 'var(--color-muted)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Award size={12} color="var(--color-gold)" />
              {achievementsSummary.unlockedCount}/{achievementsSummary.totalCount} milestones
              unlocked
            </span>
          ) : (
            <Badge variant="slate" size="sm">
              Verified Ledger
            </Badge>
          )}
        </Card>
      </div>

      {/* 7-Day Activity Bars (only if returned by API) */}
      {learningTimeChart.length > 0 && (
        <Card
          style={{
            marginTop: '16px',
            padding: '18px 22px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-xl)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '14px',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-cream)' }}>
              7-Day Study Activity
            </span>
            <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
              Minutes logged per day
            </span>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${learningTimeChart.length}, minmax(0, 1fr))`,
              gap: '10px',
              alignItems: 'end',
              height: '76px',
            }}
          >
            {learningTimeChart.map((day) => {
              const heightPct =
                day.minutes > 0
                  ? Math.max(14, Math.round((day.minutes / maxChartMinutes) * 100))
                  : 6;
              return (
                <div
                  key={day.dateKey}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px',
                    height: '100%',
                    justifyContent: 'flex-end',
                  }}
                  title={`${day.dayLabel}: ${day.minutes} min`}
                >
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '32px',
                      height: `${Math.round((heightPct / 100) * 48)}px`,
                      borderRadius: 'var(--radius-xs)',
                      backgroundColor:
                        day.minutes > 0 ? 'var(--color-orange)' : 'rgba(255, 255, 255, 0.08)',
                      transition: 'height 0.25s ease',
                    }}
                  />
                  <span style={{ fontSize: '10px', color: 'var(--color-muted)' }}>
                    {day.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </section>
  );
}
