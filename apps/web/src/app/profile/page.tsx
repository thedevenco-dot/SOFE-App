'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Bell,
  LogOut,
  RefreshCw,
  Save,
  User as UserIcon,
} from 'lucide-react';
import { AuthGuard } from '../../components/auth/AuthGuard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { SkeletonCard } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import {
  apiClient,
  isApiClientError,
  type ApiEnrollment,
  type UserStatsResponseDto,
} from '../../lib/api-client';
import { useAuth } from '../../lib/auth-context';

function ProfileContent() {
  const {
    user: authUser,
    sofeUser,
    isAuthenticated,
    isSuspended,
    updateSofeUser,
    signOut,
  } = useAuth();
  const { showToast } = useToast();

  // Editable Profile fields backed by PATCH /me
  const [name, setName] = useState(sofeUser?.name || '');
  const [headline, setHeadline] = useState(sofeUser?.headline || '');
  const [location, setLocation] = useState(sofeUser?.location || '');
  const [bio, setBio] = useState(sofeUser?.bio || '');

  // Notification preferences backed by PATCH /me settings.notifications
  const [streakReminder, setStreakReminder] = useState(
    sofeUser?.settings?.notifications?.streakReminder ?? true,
  );
  const [newContent, setNewContent] = useState(
    sofeUser?.settings?.notifications?.newContent ?? true,
  );
  const [marketing, setMarketing] = useState(sofeUser?.settings?.notifications?.marketing ?? false);

  const [savingProfile, setSavingProfile] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Real stats & enrollments
  const [stats, setStats] = useState<UserStatsResponseDto | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  const [enrollments, setEnrollments] = useState<ApiEnrollment[]>([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(true);
  const [enrollmentsError, setEnrollmentsError] = useState<string | null>(null);

  useEffect(() => {
    if (!sofeUser) return;
    setName(sofeUser.name || '');
    setHeadline(sofeUser.headline || '');
    setLocation(sofeUser.location || '');
    setBio(sofeUser.bio || '');
    setStreakReminder(sofeUser.settings?.notifications?.streakReminder ?? true);
    setNewContent(sofeUser.settings?.notifications?.newContent ?? true);
    setMarketing(sofeUser.settings?.notifications?.marketing ?? false);
  }, [sofeUser]);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError(null);
    try {
      const res = await apiClient.getMyStats();
      setStats(res);
    } catch (err) {
      setStatsError(isApiClientError(err) ? err.message : 'Unable to load learning statistics.');
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadEnrollments = useCallback(async () => {
    setEnrollmentsLoading(true);
    setEnrollmentsError(null);
    try {
      const res = await apiClient.getEnrollments();
      setEnrollments(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setEnrollmentsError(isApiClientError(err) ? err.message : 'Unable to load enrolled courses.');
    } finally {
      setEnrollmentsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    void Promise.allSettled([loadStats(), loadEnrollments()]);
  }, [isAuthenticated, loadStats, loadEnrollments]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuspended) {
      setSaveError('Profile editing is disabled while your account is suspended.');
      return;
    }
    const cleanName = name.trim();
    if (!cleanName) {
      setSaveError('Name cannot be empty.');
      return;
    }

    setSavingProfile(true);
    setSaveError(null);

    const rawVisibility = sofeUser?.settings?.profileVisibility;
    const normalizedVisibility: 'public' | 'followers' | 'private' =
      rawVisibility === 'followers' || rawVisibility === 'private' || rawVisibility === 'public'
        ? rawVisibility
        : rawVisibility === 'cohort_only'
          ? 'followers'
          : 'public';

    try {
      const res = await apiClient.updateMe({
        name: cleanName,
        ...(headline.trim() ? { headline: headline.trim() } : { headline: '' }),
        ...(location.trim() ? { location: location.trim() } : { location: '' }),
        ...(bio.trim() ? { bio: bio.trim() } : { bio: '' }),
        settings: {
          reminderTime: sofeUser?.settings?.reminderTime || '09:00',
          profileVisibility: normalizedVisibility,
          notifications: {
            streakReminder,
            newContent,
            social: sofeUser?.settings?.notifications?.social ?? true,
            marketing,
          },
        },
      });
      updateSofeUser(res.data);
      showToast({
        title: 'Profile updated',
        description: 'Your changes have been saved to your SOFE account.',
        variant: 'success',
      });
    } catch (err) {
      const msg = isApiClientError(err) ? err.message : 'Unable to save profile updates.';
      setSaveError(msg);
      showToast({
        title: 'Profile update failed',
        description: msg,
        variant: 'error',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const displayName = sofeUser?.name || authUser?.displayName || 'Founder';
  const email = sofeUser?.email || authUser?.email;
  const phone = sofeUser?.phone || authUser?.phoneNumber;
  const initial = displayName ? displayName[0].toUpperCase() : 'F';

  return (
    <div className="container" style={{ paddingTop: '32px', paddingBottom: '80px' }}>
      {/* Header Profile Hero Card */}
      <Card
        variant="elevated"
        style={{
          backgroundColor: 'var(--color-slate-card)',
          border: '1px solid var(--color-border-raised)',
          borderRadius: 'var(--radius-2xl)',
          padding: 'clamp(24px, 4vw, 36px)',
          marginBottom: '32px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '24px',
          background: 'linear-gradient(135deg, #10273d 0%, #0d2033 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div
            style={{
              width: '68px',
              height: '68px',
              borderRadius: 'var(--radius-xl)',
              backgroundColor: 'var(--color-orange)',
              color: '#031320',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '26px',
              boxShadow: '0 4px 16px rgba(255, 132, 41, 0.4)',
              flexShrink: 0,
            }}
          >
            {initial}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h1
                className="font-heading"
                style={{ fontSize: '24px', color: 'var(--color-cream)', fontWeight: 700 }}
              >
                {displayName}
              </h1>
              {sofeUser?.isVerifiedFounder && (
                <Badge variant="emerald" size="sm" dot>
                  Verified Founder
                </Badge>
              )}
              {sofeUser?.onboardingCompletedAt && (
                <Badge variant="orange" size="sm">
                  Onboarded
                </Badge>
              )}
            </div>
            {(sofeUser?.headline || sofeUser?.location) && (
              <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                {[sofeUser.headline, sofeUser.location].filter(Boolean).join(' · ')}
              </span>
            )}
            {(email || phone) && (
              <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                {[email, phone].filter(Boolean).join(' · ')}
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Link href="/dashboard">
            <Button variant="secondary" size="sm">
              Dashboard
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void signOut()}
            iconLeft={<LogOut size={14} />}
          >
            Sign Out
          </Button>
        </div>
      </Card>

      {/* Edit Profile & Real Stats */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '24px',
          marginBottom: '40px',
          alignItems: 'start',
        }}
      >
        {/* Profile Form + Preferences */}
        <Card
          style={{
            padding: '24px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-xl)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '18px' }}>
            <UserIcon size={18} color="var(--color-orange)" />
            <h2 className="font-heading" style={{ fontSize: '18px', color: 'var(--color-cream)' }}>
              Profile & Notification Settings
            </h2>
          </div>

          {saveError && (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 12px',
                marginBottom: '16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(255, 92, 92, 0.14)',
                border: '1px solid rgba(255, 92, 92, 0.35)',
                color: '#ff9c9c',
                fontSize: '12px',
              }}
            >
              <AlertCircle size={14} />
              <span>{saveError}</span>
            </div>
          )}

          <form
            onSubmit={handleSaveProfile}
            style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
          >
            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              disabled={isSuspended}
              required
            />
            <Input
              label="Headline"
              placeholder="e.g. Founder building enterprise workflows"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              maxLength={160}
              disabled={isSuspended}
            />
            <Input
              label="Location"
              placeholder="e.g. Bengaluru, India"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={100}
              disabled={isSuspended}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-cream)' }}>
                Bio
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={bio}
                disabled={isSuspended}
                onChange={(e) => setBio(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  backgroundColor: 'var(--color-navy-deep)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--color-cream)',
                  fontSize: '13px',
                  fontFamily: 'var(--font-body)',
                }}
              />
            </div>

            <div
              style={{
                paddingTop: '12px',
                marginTop: '4px',
                borderTop: '1px solid var(--color-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Bell size={14} color="var(--color-orange)" />
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Notifications
                </span>
              </div>
              <label
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '13px',
                  color: 'var(--color-cream-muted)',
                  cursor: 'pointer',
                }}
              >
                <span>Streak Preservation Alerts</span>
                <input
                  type="checkbox"
                  checked={streakReminder}
                  onChange={(e) => setStreakReminder(e.target.checked)}
                />
              </label>
              <label
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '13px',
                  color: 'var(--color-cream-muted)',
                  cursor: 'pointer',
                }}
              >
                <span>New Courses & Playbooks</span>
                <input
                  type="checkbox"
                  checked={newContent}
                  onChange={(e) => setNewContent(e.target.checked)}
                />
              </label>
              <label
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '13px',
                  color: 'var(--color-cream-muted)',
                  cursor: 'pointer',
                }}
              >
                <span>Academy Announcements</span>
                <input
                  type="checkbox"
                  checked={marketing}
                  onChange={(e) => setMarketing(e.target.checked)}
                />
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={savingProfile}
                disabled={isSuspended}
                iconLeft={<Save size={14} />}
              >
                {isSuspended ? 'Read-Only (Suspended)' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Real Learning Standing (/me/stats) */}
        {statsLoading ? (
          <SkeletonCard lines={4} />
        ) : statsError || !stats ? (
          <Card
            style={{
              padding: '24px',
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid rgba(255, 92, 92, 0.35)',
              borderRadius: 'var(--radius-xl)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={18} color="var(--color-error)" />
              <h2
                className="font-heading"
                style={{ fontSize: '18px', color: 'var(--color-cream)' }}
              >
                Learning Statistics
              </h2>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
              {statsError || 'Statistics unavailable.'}
            </p>
            <div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                iconLeft={<RefreshCw size={14} />}
                onClick={() => void loadStats()}
              >
                Retry Stats
              </Button>
            </div>
          </Card>
        ) : (
          <Card
            style={{
              padding: '24px',
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-xl)',
            }}
          >
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}
            >
              <Award size={18} color="var(--color-gold)" />
              <h2
                className="font-heading"
                style={{ fontSize: '18px', color: 'var(--color-cream)' }}
              >
                Verified Learning Standing
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingBottom: '10px',
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                  Study Time Logged
                </span>
                <strong style={{ fontSize: '13px', color: 'var(--color-cream)' }}>
                  {stats.progressRing.hoursWatched} Hours
                </strong>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingBottom: '10px',
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                  Daily Practice Streak
                </span>
                <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-orange)' }}>
                  {stats.practiceStats.currentStreak} Days (Best:{' '}
                  {stats.practiceStats.longestStreak})
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingBottom: '10px',
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                  Academy Points
                </span>
                <strong style={{ fontSize: '13px', color: 'var(--color-cream)' }}>
                  {stats.practiceStats.totalPoints} pts
                </strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                  Achievements Unlocked
                </span>
                <strong style={{ fontSize: '13px', color: 'var(--color-gold)' }}>
                  {stats.achievementsSummary.unlockedCount} / {stats.achievementsSummary.totalCount}
                </strong>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* Real Enrolled Courses Portfolio (/enrollments) */}
      <div>
        <div style={{ marginBottom: '20px' }}>
          <span className="eyebrow" style={{ display: 'block', marginBottom: '4px' }}>
            Active Registrations
          </span>
          <h2 className="font-heading" style={{ fontSize: '22px', color: 'var(--color-cream)' }}>
            Enrolled Courses
          </h2>
        </div>

        {enrollmentsLoading ? (
          <SkeletonCard lines={3} />
        ) : enrollmentsError ? (
          <Card
            style={{
              padding: '22px 24px',
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid rgba(255, 92, 92, 0.35)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertCircle size={18} color="var(--color-error)" />
              <div>
                <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Unable to load course enrollments
                </p>
                <p style={{ fontSize: '12px', color: 'var(--color-muted)' }}>{enrollmentsError}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              iconLeft={<RefreshCw size={14} />}
              onClick={() => void loadEnrollments()}
            >
              Retry
            </Button>
          </Card>
        ) : enrollments.length === 0 ? (
          <Card
            style={{
              padding: '28px 24px',
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid var(--color-border)',
              textAlign: 'center',
            }}
          >
            <p style={{ fontSize: '14px', color: 'var(--color-cream)', fontWeight: 600 }}>
              No active enrollments yet
            </p>
            <p style={{ fontSize: '12px', color: 'var(--color-muted)', marginTop: '4px' }}>
              Browse published courses to enroll and build your curriculum portfolio.
            </p>
            <Link href="/courses" style={{ display: 'inline-block', marginTop: '14px' }}>
              <Button variant="primary" size="sm">
                Browse Courses
              </Button>
            </Link>
          </Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {enrollments.map((ec) => {
              const courseObj = typeof ec.courseId === 'object' ? ec.courseId : null;
              const slug = courseObj?.slug;
              const lastLesson =
                typeof ec.progress?.lastLessonId === 'object'
                  ? ec.progress.lastLessonId?.id || ec.progress.lastLessonId?._id
                  : ec.progress?.lastLessonId;
              const percent = ec.progress?.percent ?? 0;

              return (
                <Card
                  key={ec.id || ec._id || slug || String(ec.courseId)}
                  variant="interactive"
                  style={{
                    backgroundColor: 'var(--color-slate-card)',
                    padding: '20px 24px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '20px',
                    borderRadius: 'var(--radius-xl)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      maxWidth: '520px',
                      flex: '1 1 280px',
                    }}
                  >
                    <Badge variant="gold" size="sm">
                      {ec.status}
                    </Badge>
                    <h3
                      className="font-heading"
                      style={{ fontSize: '18px', color: 'var(--color-cream)', fontWeight: 600 }}
                    >
                      {courseObj?.title || 'Enrolled Course'}
                    </h3>
                    <ProgressBar value={percent} showLabel size="sm" color="orange" />
                  </div>

                  {slug && (
                    <Link href={lastLesson ? `/learn/${slug}/${lastLesson}` : `/courses/${slug}`}>
                      <Button variant="primary" size="sm" iconRight={<ArrowRight size={14} />}>
                        {lastLesson ? 'Resume in Classroom' : 'Open Course'}
                      </Button>
                    </Link>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={null}>
      <AuthGuard>
        <ProfileContent />
      </AuthGuard>
    </Suspense>
  );
}
