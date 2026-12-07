'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, FileText, MapPin, User } from 'lucide-react';
import { AuthGuard } from '../../components/auth/AuthGuard';
import { ContinueAndEnrollmentsSection } from '../../components/dashboard/ContinueAndEnrollmentsSection';
import { DailyContentSection } from '../../components/dashboard/DailyContentSection';
import { DailyPlanSection } from '../../components/dashboard/DailyPlanSection';
import { DashboardStatsSection } from '../../components/dashboard/DashboardStatsSection';
import { VisionBoardSection } from '../../components/dashboard/VisionBoardSection';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import {
  apiClient,
  isApiClientError,
  type ApiContinueLearningData,
  type ApiCourse,
  type ApiDailyPlan,
  type ApiEnrollment,
  type ApiHomeDashboardResponse,
  type ApiQuoteItem,
  type ApiVisionBoardItem,
  type ApiWordItem,
  type BackendUser,
  type UserStatsResponseDto,
} from '../../lib/api-client';
import { useAuth } from '../../lib/auth-context';

function getErrorMessage(err: unknown, fallback: string): string {
  if (isApiClientError(err)) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function getProfileCompletion(sofeUser: BackendUser | null): {
  completedCount: number;
  totalCount: number;
  percent: number;
} {
  if (!sofeUser) {
    return { completedCount: 0, totalCount: 6, percent: 0 };
  }
  const checks = [
    Boolean(sofeUser.name && sofeUser.name !== 'Aspiring Founder'),
    Boolean(sofeUser.headline?.trim()),
    Boolean(sofeUser.bio?.trim()),
    Boolean(sofeUser.location?.trim()),
    Boolean(sofeUser.interests && sofeUser.interests.length > 0),
    Boolean(sofeUser.goals && sofeUser.goals.length > 0),
  ];
  const completedCount = checks.filter(Boolean).length;
  return {
    completedCount,
    totalCount: checks.length,
    percent: Math.round((completedCount / checks.length) * 100),
  };
}

function DashboardContent() {
  const { user, sofeUser, isAuthenticated, updateSofeUser } = useAuth();

  const browserTz = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
    } catch {
      return undefined;
    }
  }, []);

  // Identity & Home Payload
  const [homeData, setHomeData] = useState<ApiHomeDashboardResponse | null>(null);
  const [dailyContentError, setDailyContentError] = useState<string | null>(null);
  const [quotes, setQuotes] = useState<ApiQuoteItem[]>([]);
  const [words, setWords] = useState<ApiWordItem[]>([]);
  const [dailyContentLoading, setDailyContentLoading] = useState<boolean>(true);

  // /me/stats
  const [stats, setStats] = useState<UserStatsResponseDto | null>(null);
  const [statsLoading, setStatsLoading] = useState<boolean>(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  // /home/plan
  const [dailyPlan, setDailyPlan] = useState<ApiDailyPlan | null>(null);
  const [planLoading, setPlanLoading] = useState<boolean>(true);
  const [planError, setPlanError] = useState<string | null>(null);

  // /home/vision-board
  const [visionBoard, setVisionBoard] = useState<ApiVisionBoardItem[]>([]);
  const [visionLoading, setVisionLoading] = useState<boolean>(true);
  const [visionError, setVisionError] = useState<string | null>(null);

  // Learning Progress (/courses/continue, /enrollments, /courses)
  const [continueData, setContinueData] = useState<ApiContinueLearningData | null>(null);
  const [continueLoading, setContinueLoading] = useState<boolean>(true);
  const [continueError, setContinueError] = useState<string | null>(null);

  const [enrollments, setEnrollments] = useState<ApiEnrollment[]>([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState<boolean>(true);
  const [enrollmentsError, setEnrollmentsError] = useState<string | null>(null);

  const [catalogCourses, setCatalogCourses] = useState<ApiCourse[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError(null);
    try {
      const res = await apiClient.getMyStats();
      setStats(res);
    } catch (err) {
      setStatsError(getErrorMessage(err, 'Failed to fetch learning statistics.'));
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadDailyPlan = useCallback(async () => {
    setPlanLoading(true);
    setPlanError(null);
    try {
      const res = await apiClient.getDailyPlan({ tz: browserTz });
      setDailyPlan(res.data);
    } catch (err) {
      setPlanError(getErrorMessage(err, 'Failed to fetch daily learning plan.'));
    } finally {
      setPlanLoading(false);
    }
  }, [browserTz]);

  const loadVisionBoard = useCallback(async () => {
    setVisionLoading(true);
    setVisionError(null);
    try {
      const res = await apiClient.getVisionBoard();
      setVisionBoard(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setVisionError(getErrorMessage(err, 'Failed to load vision board items.'));
    } finally {
      setVisionLoading(false);
    }
  }, []);

  const loadDailyContent = useCallback(async () => {
    setDailyContentLoading(true);
    setDailyContentError(null);

    const [homeRes, quotesRes, wordsRes] = await Promise.allSettled([
      apiClient.getHomeDashboard(browserTz),
      apiClient.getQuotes(),
      apiClient.getWords(),
    ]);

    if (homeRes.status === 'fulfilled') {
      setHomeData(homeRes.value.data);
    } else {
      setDailyContentError(getErrorMessage(homeRes.reason, 'Failed to load daily summary.'));
    }

    if (quotesRes.status === 'fulfilled') {
      setQuotes(Array.isArray(quotesRes.value.data) ? quotesRes.value.data : []);
    }

    if (wordsRes.status === 'fulfilled') {
      setWords(Array.isArray(wordsRes.value.data) ? wordsRes.value.data : []);
    }

    setDailyContentLoading(false);
  }, [browserTz]);

  const loadContinue = useCallback(async () => {
    setContinueLoading(true);
    setContinueError(null);
    try {
      const res = await apiClient.getContinueLearning();
      setContinueData(res.data);
    } catch (err) {
      // Backend ContentModule (:slug) can shadow /courses/continue and return 404 NOT_FOUND;
      // fall back cleanly to /home continueLearning when /courses/continue returns 404.
      if (isApiClientError(err) && err.statusCode === 404) {
        setContinueData(null);
      } else {
        setContinueError(getErrorMessage(err, 'Failed to load resume lesson state.'));
      }
    } finally {
      setContinueLoading(false);
    }
  }, []);

  const loadEnrollments = useCallback(async () => {
    setEnrollmentsLoading(true);
    setEnrollmentsError(null);
    try {
      const res = await apiClient.getEnrollments();
      setEnrollments(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setEnrollmentsError(getErrorMessage(err, 'Failed to load enrolled courses from backend.'));
    } finally {
      setEnrollmentsLoading(false);
    }
  }, []);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const res = await apiClient.getCourses({ limit: 6 });
      setCatalogCourses(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setCatalogError(getErrorMessage(err, 'Failed to load published courses.'));
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    void Promise.allSettled([
      loadStats(),
      loadDailyPlan(),
      loadVisionBoard(),
      loadDailyContent(),
      loadContinue(),
      loadEnrollments(),
      loadCatalog(),
    ]);
  }, [
    isAuthenticated,
    loadStats,
    loadDailyPlan,
    loadVisionBoard,
    loadDailyContent,
    loadContinue,
    loadEnrollments,
    loadCatalog,
  ]);

  const displayName = sofeUser?.name || user?.displayName || 'Founder';
  const profileCompletion = useMemo(() => getProfileCompletion(sofeUser), [sofeUser]);

  const resolvedContinueData = useMemo<ApiContinueLearningData | null>(() => {
    if (continueData?.lesson) return continueData;
    const fallback = homeData?.continueLearning;
    if (!fallback) return null;
    return {
      courseId: fallback.courseId,
      lesson: {
        id: fallback.lessonId,
        _id: fallback.lessonId,
        title: fallback.lessonTitle,
        durationSec: fallback.durationSec,
      },
      progress: {
        percent: fallback.percent,
      },
    };
  }, [continueData, homeData?.continueLearning]);

  return (
    <div className="container" style={{ paddingTop: '32px', paddingBottom: '80px' }}>
      {/* A. WELCOME SECTION */}
      <section
        aria-label="Learner Welcome"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          alignItems: 'center',
          gap: '20px',
          marginBottom: '32px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Badge variant="orange" size="sm">
              Learner Workspace
            </Badge>
            {sofeUser?.isVerifiedFounder && (
              <Badge variant="emerald" size="sm" dot>
                Verified Founder
              </Badge>
            )}
            {sofeUser?.location && (
              <span
                style={{
                  fontSize: '12px',
                  color: 'var(--color-muted)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <MapPin size={12} />
                {sofeUser.location}
              </span>
            )}
          </div>

          <h1
            className="font-heading"
            style={{
              fontSize: 'clamp(1.85rem, 3.2vw, 2.5rem)',
              fontWeight: 700,
              color: 'var(--color-cream)',
              lineHeight: 1.2,
            }}
          >
            {homeData?.greeting || `Welcome back, ${displayName}`}
          </h1>

          <p style={{ fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.55 }}>
            {sofeUser?.headline ||
              'Track your active courses, daily study plan, and founder milestones.'}
          </p>
        </div>

        {/* Profile Completion Card (computed solely from backend User fields) */}
        <Card
          style={{
            padding: '18px 20px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-xl)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--color-cream)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {profileCompletion.percent === 100 ? (
                <CheckCircle2 size={15} color="var(--color-success)" />
              ) : (
                <User size={15} color="var(--color-orange)" />
              )}
              Profile Completion
            </span>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-orange)' }}>
              {profileCompletion.percent}%
            </span>
          </div>
          <ProgressBar
            value={profileCompletion.percent}
            size="sm"
            color={profileCompletion.percent === 100 ? 'success' : 'orange'}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
              {profileCompletion.completedCount} of {profileCompletion.totalCount} profile fields
              set
            </span>
            <Link href="/profile">
              <Button variant="ghost" size="sm" iconRight={<ArrowRight size={12} />}>
                {profileCompletion.percent === 100 ? 'View Profile' : 'Complete Profile'}
              </Button>
            </Link>
          </div>
        </Card>
      </section>

      {/* D. LEARNING STATISTICS (/me/stats) */}
      <DashboardStatsSection
        stats={stats}
        loading={statsLoading}
        error={statsError}
        onRetry={() => void loadStats()}
      />

      {/* B. LEARNING PROGRESS (/courses/continue, /enrollments, /courses) */}
      <ContinueAndEnrollmentsSection
        continueData={resolvedContinueData}
        continueLoading={
          continueLoading || (!continueData?.lesson && !continueError && dailyContentLoading)
        }
        continueError={continueError}
        onRetryContinue={() => void loadContinue()}
        enrollments={enrollments}
        enrollmentsLoading={enrollmentsLoading}
        enrollmentsError={enrollmentsError}
        onRetryEnrollments={() => void loadEnrollments()}
        catalogCourses={catalogCourses}
        catalogLoading={catalogLoading}
        catalogError={catalogError}
      />

      {/* C. DAILY PLAN & E. VISION BOARD */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '24px',
          marginBottom: '36px',
          alignItems: 'start',
        }}
      >
        <DailyPlanSection
          plan={dailyPlan}
          loading={planLoading}
          error={planError}
          onRetry={() => void loadDailyPlan()}
          onPlanUpdated={setDailyPlan}
          onTaskToggledSuccess={() => void loadStats()}
        />

        <VisionBoardSection
          items={visionBoard}
          loading={visionLoading}
          error={visionError}
          onRetry={() => void loadVisionBoard()}
          onItemsChange={setVisionBoard}
        />
      </div>

      {/* F. DAILY QUOTE & FOCUS WORD */}
      <div style={{ marginBottom: homeData?.spotlightArticle ? '36px' : '0' }}>
        <DailyContentSection
          dailyQuote={homeData?.quote || null}
          dailyWord={homeData?.word || null}
          quotes={quotes}
          words={words}
          loading={dailyContentLoading}
          error={dailyContentError}
          sofeUser={sofeUser}
          onUserUpdated={updateSofeUser}
          onRetry={() => void loadDailyContent()}
        />
      </div>

      {/* SPOTLIGHT PLAYBOOK (from /home) */}
      {homeData?.spotlightArticle && (
        <Card
          variant="interactive"
          style={{
            padding: '22px 24px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-xl)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '620px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Badge variant="gold" size="sm">
                Spotlight Essay
              </Badge>
              {homeData.spotlightArticle.topicName && (
                <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                  {homeData.spotlightArticle.topicName} · {homeData.spotlightArticle.readTimeMin}{' '}
                  min read
                </span>
              )}
            </div>
            <h3 className="font-heading" style={{ fontSize: '19px', color: 'var(--color-cream)' }}>
              {homeData.spotlightArticle.title}
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
              {homeData.spotlightArticle.excerpt}
            </p>
          </div>
          <Link href={`/articles/${homeData.spotlightArticle.slug}`}>
            <Button variant="secondary" size="sm" iconLeft={<FileText size={14} />}>
              Read Playbook
            </Button>
          </Link>
        </Card>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <AuthGuard>
        <DashboardContent />
      </AuthGuard>
    </Suspense>
  );
}
