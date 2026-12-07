'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck, RefreshCw, AlertCircle, ArrowRight, LogOut } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../lib/auth-context';
import { SUPPORTED_COUNTRY_CODES, normalizePhoneNumber } from '../../lib/phone-utils';
import { getSafeRedirectPath } from '../../lib/utils';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeRedirectPath(searchParams?.get('next'), '/dashboard');

  const {
    user,
    sofeUser,
    isAuthenticated,
    isSuspended,
    sessionStatus,
    loading,
    error,
    sendPhoneOtp,
    signInWithGoogle,
    retrySession,
    signOut,
  } = useAuth();

  const [authMethod, setAuthMethod] = useState<'phone' | 'google'>('phone');
  const [countryDialCode, setCountryDialCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const postAuthPath =
    sofeUser && !sofeUser.onboardingCompletedAt && !isSuspended
      ? nextPath && nextPath !== '/dashboard'
        ? `/onboarding?next=${encodeURIComponent(nextPath)}`
        : '/onboarding'
      : nextPath;

  // Redirect to onboarding (for incomplete active profiles) or destination once signed in
  useEffect(() => {
    if (
      !loading &&
      isAuthenticated &&
      (sessionStatus === 'authenticated' || sessionStatus === 'suspended')
    ) {
      router.replace(postAuthPath);
    }
  }, [loading, isAuthenticated, sessionStatus, router, postAuthPath]);

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const validation = normalizePhoneNumber(phoneNumber, countryDialCode);
    if (!validation.isValid) {
      setValidationError(validation.error || 'Please enter a valid phone number.');
      return;
    }

    if (isSubmitting || loading) return;
    setIsSubmitting(true);

    try {
      const success = await sendPhoneOtp(validation.e164, 'recaptcha-container');
      if (success) {
        const rawNext = searchParams?.get('next');
        router.push(rawNext ? `/verify?next=${encodeURIComponent(nextPath)}` : '/verify');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    if (isSubmitting || loading) return;
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetrySession = async () => {
    if (isSubmitting || loading) return;
    setIsSubmitting(true);
    try {
      await retrySession();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (
    !loading &&
    isAuthenticated &&
    (sessionStatus === 'authenticated' || sessionStatus === 'suspended')
  ) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          backgroundColor: 'var(--color-navy)',
        }}
      >
        <Card
          variant="elevated"
          style={{
            maxWidth: '440px',
            width: '100%',
            padding: '36px',
            textAlign: 'center',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border-accent)',
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 132, 41, 0.15)',
              color: 'var(--color-orange)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}
          >
            <ShieldCheck size={20} />
          </div>
          <h2 className="font-heading" style={{ fontSize: '20px', color: 'var(--color-cream)' }}>
            Session Active
          </h2>
          <p style={{ color: 'var(--color-muted)', fontSize: '13px', marginTop: '6px' }}>
            Synchronizing workspace... Redirecting to your destination.
          </p>
        </Card>
      </div>
    );
  }

  const isSessionBusy = isSubmitting || sessionStatus === 'initializing';
  const displayError = validationError || error;

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
        backgroundColor: 'var(--color-navy)',
        position: 'relative',
        background: 'radial-gradient(ellipse at 50% 20%, #16324a 0%, #061e30 75%)',
      }}
    >
      <Card
        variant="elevated"
        style={{
          maxWidth: '460px',
          width: '100%',
          backgroundColor: 'var(--color-slate)',
          border: '1px solid var(--color-border-raised)',
          borderRadius: 'var(--radius-2xl)',
          padding: 'clamp(28px, 5vw, 40px) clamp(20px, 4vw, 32px)',
          display: 'flex',
          flexDirection: 'column',
          gap: '22px',
          textAlign: 'center',
          boxShadow: 'var(--shadow-elevated)',
        }}
      >
        {/* Brand Crest */}
        <div
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}
        >
          <Link href="/">
            <Image
              src="/brand/png-on-navy/sofe-shield-crest-on-navy.png"
              alt="SOFE Crest"
              width={56}
              height={56}
              style={{ objectFit: 'contain' }}
              priority
            />
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Badge variant="orange" size="sm">
              SOFE OS
            </Badge>
            <span
              style={{ fontSize: '11px', color: 'var(--color-muted)', letterSpacing: '0.04em' }}
            >
              Founder Authentication Gateway
            </span>
          </div>
          <h1
            className="font-heading"
            style={{
              fontSize: '24px',
              color: 'var(--color-cream)',
              fontWeight: 700,
              marginTop: '2px',
            }}
          >
            Sign in to Your Workspace
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
            Access your founder curriculum, diagnostic milestones, and executive library.
          </p>
        </div>

        {/* Error / Suspended Notification Banner */}
        {displayError && (
          <div
            style={{
              padding: '12px 14px',
              backgroundColor: 'var(--color-error-bg)',
              border: '1px solid rgba(255, 92, 92, 0.35)',
              borderRadius: 'var(--radius-md)',
              fontSize: '12px',
              color: '#ff9999',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <AlertCircle
                size={15}
                color="var(--color-error)"
                style={{ flexShrink: 0, marginTop: '1px' }}
              />
              <span>{displayError}</span>
            </div>
            {user && (sessionStatus === 'error' || isSuspended) && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {sessionStatus === 'error' && !isSuspended && (
                  <button
                    type="button"
                    onClick={handleRetrySession}
                    disabled={isSessionBusy}
                    style={{
                      backgroundColor: 'rgba(255, 92, 92, 0.25)',
                      border: '1px solid rgba(255, 92, 92, 0.5)',
                      color: '#ffffff',
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '5px 10px',
                      borderRadius: 'var(--radius-sm)',
                      cursor: isSessionBusy ? 'not-allowed' : 'pointer',
                      opacity: isSessionBusy ? 0.6 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <RefreshCw size={12} />
                    <span>
                      {isSessionBusy ? 'Retrying Connection...' : 'Retry Server Handshake'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#ffffff',
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '5px 10px',
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <LogOut size={12} />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Auth Method Segmented Pill */}
        <div
          style={{
            display: 'flex',
            borderRadius: 'var(--radius-pill)',
            backgroundColor: 'var(--color-navy-deep)',
            padding: '4px',
            border: '1px solid var(--color-border)',
          }}
        >
          <button
            type="button"
            onClick={() => {
              setAuthMethod('phone');
              setValidationError(null);
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: 'var(--radius-pill)',
              fontSize: '13px',
              fontWeight: 600,
              color: authMethod === 'phone' ? '#031320' : 'var(--color-cream)',
              backgroundColor: authMethod === 'phone' ? 'var(--color-orange)' : 'transparent',
              transition: 'all 0.18s ease',
            }}
          >
            Phone & OTP
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMethod('google');
              setValidationError(null);
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: 'var(--radius-pill)',
              fontSize: '13px',
              fontWeight: 600,
              color: authMethod === 'google' ? '#031320' : 'var(--color-cream)',
              backgroundColor: authMethod === 'google' ? 'var(--color-orange)' : 'transparent',
              transition: 'all 0.18s ease',
            }}
          >
            Google Sign-In
          </button>
        </div>

        {/* Form Body */}
        {authMethod === 'phone' ? (
          <form
            onSubmit={handlePhoneSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'left' }}
            >
              <label
                htmlFor="phone-input"
                style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-cream)' }}
              >
                Mobile Number
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <select
                  aria-label="Country Code"
                  value={countryDialCode}
                  onChange={(e) => setCountryDialCode(e.target.value)}
                  style={{
                    backgroundColor: 'var(--color-slate-card)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--color-cream)',
                    padding: '10px 12px',
                    fontSize: '13px',
                    fontWeight: 500,
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  {SUPPORTED_COUNTRY_CODES.map((country) => (
                    <option key={country.code} value={country.dialCode}>
                      {country.flag} {country.dialCode}
                    </option>
                  ))}
                </select>
                <input
                  id="phone-input"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="98765 43210"
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  required
                  style={{
                    flex: 1,
                    backgroundColor: 'var(--color-slate-card)',
                    border: validationError
                      ? '1px solid var(--color-error)'
                      : '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--color-white)',
                    padding: '10px 14px',
                    fontSize: '14px',
                    outline: 'none',
                  }}
                />
              </div>
              <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                Default: India (+91). Global country formats supported.
              </span>
            </div>

            {/* Invisible reCAPTCHA container */}
            <div id="recaptcha-container" style={{ margin: '0 auto' }} />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSessionBusy || !phoneNumber.trim()}
              isLoading={isSubmitting}
              iconRight={<ArrowRight size={16} />}
              style={{ width: '100%', marginTop: '4px' }}
            >
              {isSubmitting ? 'Sending One-Time Passcode...' : 'Send Verification Passcode'}
            </Button>
          </form>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={isSessionBusy}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                height: '46px',
                backgroundColor: '#ffffff',
                color: '#1f2937',
                borderRadius: 'var(--radius-md)',
                fontWeight: 600,
                fontSize: '14px',
                boxShadow: '0 2px 10px rgba(0, 0, 0, 0.25)',
                cursor: isSessionBusy ? 'not-allowed' : 'pointer',
                opacity: isSessionBusy ? 0.7 : 1,
                transition: 'all 0.18s ease',
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>
                {sessionStatus === 'initializing'
                  ? 'Connecting to SOFE server...'
                  : isSubmitting
                    ? 'Opening Google Sign-In...'
                    : 'Continue with Google'}
              </span>
            </button>
            <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
              Federated OAuth 2.0 verified with the SOFE NestJS authentication API.
            </span>
          </div>
        )}

        {/* Public Return Link */}
        <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '16px' }}>
          <Link
            href="/courses"
            style={{ fontSize: '12px', color: 'var(--color-muted)', fontWeight: 500 }}
          >
            Browse Public Curriculum &rarr;
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--color-navy)',
            color: 'var(--color-muted)',
          }}
        >
          Initializing authentication gateway...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
