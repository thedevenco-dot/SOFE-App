'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, RefreshCw, ShieldAlert, LogOut } from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

export interface AuthGuardProps {
  children: React.ReactNode;
  requireOnboarding?: boolean;
}

export function AuthGuard({ children, requireOnboarding = true }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const {
    user,
    sofeUser,
    loading,
    isAuthenticated,
    isSuspended,
    sessionStatus,
    error,
    retrySession,
    signOut,
  } = useAuth();

  const queryStr = searchParams?.toString();
  const returnPath = `${pathname || '/dashboard'}${queryStr ? `?${queryStr}` : ''}`;

  const isChecking =
    loading || sessionStatus === 'initializing' || (Boolean(user) && sessionStatus === 'idle');
  const needsOnboarding = Boolean(
    requireOnboarding &&
    isAuthenticated &&
    !isSuspended &&
    sofeUser &&
    !sofeUser.onboardingCompletedAt &&
    pathname !== '/onboarding',
  );

  useEffect(() => {
    if (!isChecking && !isAuthenticated && !isSuspended && sessionStatus !== 'error') {
      router.replace(`/login?next=${encodeURIComponent(returnPath)}`);
      return;
    }
    if (!isChecking && needsOnboarding) {
      const onboardingTarget =
        returnPath && returnPath !== '/dashboard'
          ? `/onboarding?next=${encodeURIComponent(returnPath)}`
          : '/onboarding';
      router.replace(onboardingTarget);
    }
  }, [
    isChecking,
    isAuthenticated,
    isSuspended,
    sessionStatus,
    needsOnboarding,
    router,
    returnPath,
  ]);

  if (isChecking) {
    return (
      <div
        role="status"
        aria-live="polite"
        style={{
          minHeight: '70vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '14px',
          padding: '32px 16px',
          color: 'var(--color-muted)',
        }}
      >
        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            border: '3px solid rgba(255, 132, 41, 0.25)',
            borderTopColor: 'var(--color-orange)',
            animation: 'spin 0.8s linear infinite',
          }}
        />
        <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--color-cream)' }}>
          Verifying SOFE session...
        </span>
      </div>
    );
  }

  if (isSuspended && pathname === '/onboarding') {
    return (
      <div
        style={{
          minHeight: '70vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 16px',
        }}
      >
        <Card
          variant="elevated"
          style={{
            maxWidth: '500px',
            width: '100%',
            padding: '36px 28px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid rgba(255, 132, 41, 0.4)',
            borderRadius: 'var(--radius-xl)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 132, 41, 0.14)',
              color: 'var(--color-orange)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ShieldAlert size={24} />
          </div>
          <Badge variant="orange" size="sm">
            Read-Only Access
          </Badge>
          <h1 className="font-heading" style={{ fontSize: '22px', color: 'var(--color-cream)' }}>
            Account Suspended — Onboarding Unavailable
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.6 }}>
            {error ||
              'Your SOFE account is suspended. Profile setup edits are disabled in read-only mode, but you can still view your dashboard and learning history.'}
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <Link href="/dashboard">
              <Button variant="primary" size="md">
                Open Read-Only Dashboard
              </Button>
            </Link>
            <Button
              variant="secondary"
              size="md"
              iconLeft={<LogOut size={15} />}
              onClick={() => void signOut()}
            >
              Sign Out
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (sessionStatus === 'error' && user) {
    return (
      <div
        style={{
          minHeight: '70vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 16px',
        }}
      >
        <Card
          variant="elevated"
          style={{
            maxWidth: '480px',
            width: '100%',
            padding: '36px 28px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid rgba(255, 92, 92, 0.35)',
            borderRadius: 'var(--radius-xl)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: 'var(--color-error-bg)',
              color: 'var(--color-error)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AlertTriangle size={24} />
          </div>
          <h1 className="font-heading" style={{ fontSize: '22px', color: 'var(--color-cream)' }}>
            Session Synchronization Failed
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.6 }}>
            {error || 'Unable to verify your session with the SOFE backend server.'}
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button
              variant="primary"
              size="md"
              iconLeft={<RefreshCw size={15} />}
              onClick={() => void retrySession()}
            >
              Retry Connection
            </Button>
            <Button
              variant="ghost"
              size="md"
              iconLeft={<LogOut size={15} />}
              onClick={() => void signOut()}
            >
              Sign Out
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div
        role="status"
        aria-live="polite"
        style={{
          minHeight: '70vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          padding: '32px 16px',
          color: 'var(--color-muted)',
        }}
      >
        <span style={{ fontSize: '14px', color: 'var(--color-cream)' }}>
          Redirecting to sign in...
        </span>
      </div>
    );
  }

  if (needsOnboarding) {
    return (
      <div
        role="status"
        aria-live="polite"
        style={{
          minHeight: '70vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          padding: '32px 16px',
          color: 'var(--color-muted)',
        }}
      >
        <span style={{ fontSize: '14px', color: 'var(--color-cream)' }}>
          Preparing your founder onboarding...
        </span>
      </div>
    );
  }

  return (
    <>
      {isSuspended && (
        <div
          role="status"
          aria-label="Suspended account read-only notice"
          style={{
            margin: '16px auto 0',
            maxWidth: '1200px',
            padding: '0 16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '12px 16px',
              borderRadius: 'var(--radius-lg)',
              backgroundColor: 'rgba(255, 132, 41, 0.12)',
              border: '1px solid rgba(255, 132, 41, 0.4)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <ShieldAlert size={18} color="var(--color-orange)" style={{ flexShrink: 0 }} />
              <Badge variant="orange" size="sm">
                Read-Only Mode
              </Badge>
              <span style={{ fontSize: '13px', color: 'var(--color-cream)' }}>
                {error ||
                  'Your account is suspended. You have read-only access; write actions are disabled (ACCOUNT_SUSPENDED).'}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              iconLeft={<LogOut size={14} />}
              onClick={() => void signOut()}
            >
              Sign Out
            </Button>
          </div>
        </div>
      )}
      {children}
    </>
  );
}
