'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../lib/auth-context';
import { formatPhoneForDisplay } from '../../lib/phone-utils';
import { getSafeRedirectPath } from '../../lib/utils';

function VerifyForm() {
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
    verificationPhone,
    confirmationResult,
    verifyPhoneOtp,
    resendPhoneOtp,
    clearPhoneAuth,
    retrySession,
  } = useAuth();

  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(45);
  const [resendNotification, setResendNotification] = useState<string | null>(null);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const postAuthPath =
    sofeUser && !sofeUser.onboardingCompletedAt && !isSuspended
      ? nextPath && nextPath !== '/dashboard'
        ? `/onboarding?next=${encodeURIComponent(nextPath)}`
        : '/onboarding'
      : nextPath;

  useEffect(() => {
    if (
      !loading &&
      isAuthenticated &&
      (sessionStatus === 'authenticated' || sessionStatus === 'suspended')
    ) {
      router.replace(postAuthPath);
    }
  }, [loading, isAuthenticated, sessionStatus, router, postAuthPath]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  useEffect(() => {
    if (confirmationResult && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [confirmationResult]);

  const handleOtpChange = (index: number, val: string) => {
    const digit = val.replace(/\D/g, '').slice(-1);
    const updated = [...otp];
    updated[index] = digit;
    setOtp(updated);

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (otp[index] === '' && index > 0) {
        const updated = [...otp];
        updated[index - 1] = '';
        setOtp(updated);
        inputRefs.current[index - 1]?.focus();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pastedData) return;

    const updated = ['', '', '', '', '', ''];
    for (let i = 0; i < pastedData.length; i++) {
      updated[i] = pastedData[i];
    }
    setOtp(updated);

    const nextIdx = Math.min(pastedData.length, 5);
    inputRefs.current[nextIdx]?.focus();
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullCode = otp.join('');
    if (fullCode.length !== 6 || isVerifying || sessionStatus === 'initializing') return;

    setIsVerifying(true);
    setResendNotification(null);

    try {
      await verifyPhoneOtp(fullCode);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || isResending) return;
    setIsResending(true);
    setResendNotification(null);

    try {
      const success = await resendPhoneOtp('resend-recaptcha-container');
      if (success) {
        setResendCooldown(45);
        setResendNotification('A new 6-digit passcode has been sent to your phone.');
        setOtp(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } finally {
      setIsResending(false);
    }
  };

  const handleChangeNumber = () => {
    clearPhoneAuth();
    const rawNext = searchParams?.get('next');
    router.push(rawNext ? `/login?next=${encodeURIComponent(nextPath)}` : '/login');
  };

  const handleRetrySession = async () => {
    if (sessionStatus === 'initializing') return;
    await retrySession();
  };

  if (
    !loading &&
    isAuthenticated &&
    (sessionStatus === 'authenticated' || sessionStatus === 'suspended')
  ) {
    return (
      <Card
        variant="elevated"
        style={{
          maxWidth: '440px',
          width: '100%',
          backgroundColor: 'var(--color-slate-card)',
          border: '1px solid var(--color-border-accent)',
          padding: '36px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: 'rgba(61, 214, 140, 0.15)',
            color: 'var(--color-success)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <CheckCircle2 size={22} />
        </div>
        <h2 className="font-heading" style={{ fontSize: '20px', color: 'var(--color-cream)' }}>
          Passcode Verified
        </h2>
        <p style={{ color: 'var(--color-muted)', fontSize: '13px', marginTop: '6px' }}>
          Entering your founder workspace...
        </p>
      </Card>
    );
  }

  if (!confirmationResult && !verificationPhone) {
    return (
      <Card
        variant="elevated"
        style={{
          maxWidth: '460px',
          width: '100%',
          backgroundColor: 'var(--color-slate)',
          border: '1px solid var(--color-border-raised)',
          borderRadius: 'var(--radius-xl)',
          padding: '36px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          textAlign: 'center',
        }}
      >
        <Badge variant="gold" size="sm">
          Session Required
        </Badge>
        <h2 className="font-heading" style={{ fontSize: '20px', color: 'var(--color-cream)' }}>
          No Active Verification Session
        </h2>
        <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
          Please initiate the login flow by entering your mobile number first.
        </p>
        <Button variant="primary" onClick={() => router.push('/login')} style={{ width: '100%' }}>
          Go to Sign In →
        </Button>
      </Card>
    );
  }

  const isBusy = isVerifying || isResending || sessionStatus === 'initializing';
  const displayPhone = verificationPhone
    ? formatPhoneForDisplay(verificationPhone)
    : 'your mobile number';

  return (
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
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
        <Link href="/">
          <Image
            src="/brand/png-on-navy/sofe-shield-crest-on-navy.png"
            alt="SOFE Crest"
            width={52}
            height={52}
            style={{ objectFit: 'contain' }}
          />
        </Link>
        <Badge variant="orange" size="sm">
          Security Verification
        </Badge>
        <h1
          className="font-heading"
          style={{ fontSize: '24px', color: 'var(--color-cream)', fontWeight: 700 }}
        >
          Enter 6-Digit Passcode
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
          A temporary one-time passcode was sent to <strong>{displayPhone}</strong>.
        </p>
      </div>

      {resendNotification && (
        <div
          style={{
            padding: '10px 14px',
            backgroundColor: 'rgba(61, 214, 140, 0.12)',
            border: '1px solid rgba(61, 214, 140, 0.35)',
            borderRadius: 'var(--radius-md)',
            fontSize: '12px',
            color: '#86efac',
            textAlign: 'left',
          }}
        >
          {resendNotification}
        </div>
      )}

      {error && (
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
            <span>{error}</span>
          </div>
          {user && sessionStatus === 'error' && (
            <button
              type="button"
              onClick={handleRetrySession}
              disabled={isBusy}
              style={{
                alignSelf: 'flex-start',
                backgroundColor: 'rgba(255, 92, 92, 0.25)',
                border: '1px solid rgba(255, 92, 92, 0.5)',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: 600,
                padding: '5px 10px',
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <RefreshCw size={12} />
              <span>Retry Server Handshake</span>
            </button>
          )}
        </div>
      )}

      {/* 6-Digit OTP Box Grid */}
      <form
        onSubmit={handleVerifySubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '8px',
          }}
          onPaste={handlePaste}
        >
          {otp.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleOtpChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              disabled={isBusy}
              style={{
                width: '46px',
                height: '54px',
                textAlign: 'center',
                fontSize: '22px',
                fontWeight: 700,
                color: 'var(--color-cream)',
                backgroundColor: 'var(--color-slate-card)',
                border: digit ? '1px solid var(--color-orange)' : '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                outline: 'none',
                transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-orange)';
                e.currentTarget.style.boxShadow = '0 0 0 2px rgba(255, 132, 41, 0.2)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = digit
                  ? 'var(--color-orange)'
                  : 'var(--color-border)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
          ))}
        </div>

        {/* Action Button */}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={otp.join('').length !== 6 || isBusy}
          isLoading={isVerifying}
          style={{ width: '100%' }}
        >
          {isVerifying ? 'Authenticating...' : 'Confirm Passcode →'}
        </Button>
      </form>

      {/* Invisible container for Resend reCAPTCHA */}
      <div id="resend-recaptcha-container" style={{ margin: '0 auto' }} />

      {/* Resend and Change Number Actions */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          paddingTop: '8px',
          borderTop: '1px solid var(--color-border)',
          fontSize: '12px',
          color: 'var(--color-muted)',
        }}
      >
        <div
          style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }}
        >
          <span>Didn’t receive the code?</span>
          <button
            type="button"
            onClick={handleResend}
            disabled={resendCooldown > 0 || isBusy}
            style={{
              color: resendCooldown > 0 ? 'var(--color-muted)' : 'var(--color-orange)',
              fontWeight: 600,
              cursor: resendCooldown > 0 || isBusy ? 'not-allowed' : 'pointer',
              opacity: resendCooldown > 0 ? 0.6 : 1,
            }}
          >
            {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Passcode'}
          </button>
        </div>

        <button
          type="button"
          onClick={handleChangeNumber}
          style={{
            color: 'var(--color-muted)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            cursor: 'pointer',
          }}
        >
          <ArrowLeft size={13} />
          <span>Change phone number</span>
        </button>
      </div>
    </Card>
  );
}

export default function VerifyPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
        backgroundColor: 'var(--color-navy)',
        background: 'radial-gradient(ellipse at 50% 20%, #16324a 0%, #061e30 75%)',
      }}
    >
      <Suspense
        fallback={
          <div style={{ color: 'var(--color-muted)', textAlign: 'center', padding: '40px' }}>
            Initializing verification session...
          </div>
        }
      >
        <VerifyForm />
      </Suspense>
    </div>
  );
}
