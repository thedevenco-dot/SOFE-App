'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Award, Bell, LogOut, ArrowRight } from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { MOCK_LEARNER_USER } from '../../data/mock-data';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';

export default function ProfilePage() {
  const { user: authUser, sofeUser, signOut } = useAuth();
  const mockUser = MOCK_LEARNER_USER;

  const displayName = authUser?.displayName || sofeUser?.name || mockUser.name;
  const email = authUser?.email || sofeUser?.email || mockUser.email;
  const phone = authUser?.phoneNumber || sofeUser?.phone || mockUser.phone;
  const initial = displayName ? displayName[0].toUpperCase() : 'F';

  const [emailDigest, setEmailDigest] = useState(true);
  const [streakAlerts, setStreakAlerts] = useState(true);
  const [newTrackReleases, setNewTrackReleases] = useState(false);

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
              <Badge variant="orange" size="sm">
                Active Founder Cohort
              </Badge>
              <Badge variant="emerald" size="sm" dot>
                Verified
              </Badge>
            </div>
            <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
              Founder & Chief Executive · Winter 2026 Edition
            </span>
            <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
              {email} {phone ? `· ${phone}` : ''}
            </span>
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
            onClick={() => signOut()}
            iconLeft={<LogOut size={14} />}
          >
            Sign Out
          </Button>
        </div>
      </Card>

      {/* Grid: Stats & System Preferences */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '24px',
          marginBottom: '40px',
        }}
      >
        {/* Learning Statistics */}
        <Card
          variant="default"
          style={{
            padding: '24px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-xl)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Award size={18} color="var(--color-gold)" />
            <h2
              className="font-heading"
              style={{ fontSize: '18px', color: 'var(--color-cream)', fontWeight: 700 }}
            >
              Academic Standing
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
                Total Verified Study Time
              </span>
              <strong style={{ fontSize: '13px', color: 'var(--color-cream)' }}>
                {mockUser.totalHoursLearned} Hours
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
                {mockUser.currentStreakDays} Consecutive Days 🔥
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
                Lessons Completed
              </span>
              <strong style={{ fontSize: '13px', color: 'var(--color-cream)' }}>
                {mockUser.completedLessonsCount} Masterclasses
              </strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                Founder Accreditations
              </span>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-success)' }}>
                1 Verified Certificate
              </span>
            </div>
          </div>
        </Card>

        {/* Preferences & Notifications */}
        <Card
          variant="default"
          style={{
            padding: '24px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-xl)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Bell size={18} color="var(--color-orange)" />
            <h2
              className="font-heading"
              style={{ fontSize: '18px', color: 'var(--color-cream)', fontWeight: 700 }}
            >
              System Preferences
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ fontSize: '13px', color: 'var(--color-cream)', fontWeight: 600 }}>
                  Weekly Executive Digest
                </h4>
                <p style={{ fontSize: '11px', color: 'var(--color-muted)', marginTop: '2px' }}>
                  Summary of newly released playbooks and book tear-downs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEmailDigest(!emailDigest)}
                style={{
                  width: '40px',
                  height: '22px',
                  borderRadius: '11px',
                  backgroundColor: emailDigest ? 'var(--color-orange)' : 'var(--color-navy-deep)',
                  border: '1px solid var(--color-border)',
                  position: 'relative',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    top: '2px',
                    left: emailDigest ? '20px' : '2px',
                    width: '16px',
                    height: '16px',
                    borderRadius: '50%',
                    backgroundColor: emailDigest ? '#031320' : '#ffffff',
                    transition: 'left 0.2s',
                  }}
                />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ fontSize: '13px', color: 'var(--color-cream)', fontWeight: 600 }}>
                  Streak Preservation Alerts
                </h4>
                <p style={{ fontSize: '11px', color: 'var(--color-muted)', marginTop: '2px' }}>
                  Gentle notification before your study streak resets.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStreakAlerts(!streakAlerts)}
                style={{
                  width: '40px',
                  height: '22px',
                  borderRadius: '11px',
                  backgroundColor: streakAlerts ? 'var(--color-orange)' : 'var(--color-navy-deep)',
                  border: '1px solid var(--color-border)',
                  position: 'relative',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    top: '2px',
                    left: streakAlerts ? '20px' : '2px',
                    width: '16px',
                    height: '16px',
                    borderRadius: '50%',
                    backgroundColor: streakAlerts ? '#031320' : '#ffffff',
                    transition: 'left 0.2s',
                  }}
                />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ fontSize: '13px', color: 'var(--color-cream)', fontWeight: 600 }}>
                  Curriculum Early Access
                </h4>
                <p style={{ fontSize: '11px', color: 'var(--color-muted)', marginTop: '2px' }}>
                  Pilot invitations to new syllabus disciplines before general release.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewTrackReleases(!newTrackReleases)}
                style={{
                  width: '40px',
                  height: '22px',
                  borderRadius: '11px',
                  backgroundColor: newTrackReleases
                    ? 'var(--color-orange)'
                    : 'var(--color-navy-deep)',
                  border: '1px solid var(--color-border)',
                  position: 'relative',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    top: '2px',
                    left: newTrackReleases ? '20px' : '2px',
                    width: '16px',
                    height: '16px',
                    borderRadius: '50%',
                    backgroundColor: newTrackReleases ? '#031320' : '#ffffff',
                    transition: 'left 0.2s',
                  }}
                />
              </button>
            </div>
          </div>
        </Card>
      </div>

      {/* Enrolled Curriculums Portfolio */}
      <div>
        <div style={{ marginBottom: '20px' }}>
          <span className="eyebrow" style={{ display: 'block', marginBottom: '4px' }}>
            Active Registrations
          </span>
          <h2 className="font-heading" style={{ fontSize: '22px', color: 'var(--color-cream)' }}>
            Curriculum Portfolio
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {mockUser.enrolledCourses.map((ec) => (
            <Card
              key={ec.courseSlug}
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
                style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '520px' }}
              >
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <Badge variant="gold" size="sm">
                    {ec.category}
                  </Badge>
                  <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                    Active Enrollment
                  </span>
                </div>
                <h3
                  className="font-heading"
                  style={{ fontSize: '18px', color: 'var(--color-cream)', fontWeight: 600 }}
                >
                  {ec.courseTitle}
                </h3>
                <ProgressBar value={ec.progressPercent} showLabel size="sm" color="orange" />
              </div>

              <Link href={`/learn/${ec.courseSlug}/${ec.lastLessonId}`}>
                <Button variant="primary" size="sm" iconRight={<ArrowRight size={14} />}>
                  Resume in Classroom
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
