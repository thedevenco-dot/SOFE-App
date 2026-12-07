'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  LogOut,
  Plus,
  Sparkles,
  Target,
  UserCheck,
  X,
} from 'lucide-react';
import { AuthGuard } from '../../components/auth/AuthGuard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { useToast } from '../../components/ui/Toast';
import {
  apiClient,
  isApiClientError,
  type ApiQuoteItem,
  type ApiWordItem,
} from '../../lib/api-client';
import { useAuth } from '../../lib/auth-context';
import { getSafeRedirectPath } from '../../lib/utils';

const SUGGESTED_INTERESTS = [
  'Venture Strategy',
  'Product-Market Fit',
  'Fundraising',
  'Unit Economics',
  'GTM & Sales',
  'Founder Mindset',
  'Hiring & Culture',
  'AI & Operations',
];

const SUGGESTED_GOALS = [
  'Validate MVP with early paying customers',
  'Build a consistent daily founder learning habit',
  'Master seed fundraising and investor storytelling',
  'Design repeatable GTM and distribution loops',
  'Strengthen financial and unit economics discipline',
];

interface OnboardingDraft {
  step: number;
  name: string;
  headline: string;
  location: string;
  bio: string;
  interests: string[];
  goals: string[];
  manifestationWord: string;
  selectedQuoteId: string;
  quoteSource: 'library' | 'custom' | 'none';
  quoteText: string;
  quoteAuthor: string;
  reminderTime: string;
  profileVisibility: 'public' | 'followers' | 'private';
  streakReminder: boolean;
  newContent: boolean;
  marketing: boolean;
}

type ProfileVisibility = 'public' | 'followers' | 'private';

function normalizeProfileVisibility(value: unknown): ProfileVisibility {
  if (value === 'followers' || value === 'private' || value === 'public') {
    return value;
  }
  if (value === 'cohort_only') {
    return 'followers';
  }
  return 'public';
}

const TIME_HH_MM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeRedirectPath(searchParams?.get('next'), '/dashboard');
  const { showToast } = useToast();

  const { user, sofeUser, updateSofeUser, signOut } = useAuth();
  const isAlreadyCompleted = Boolean(sofeUser?.onboardingCompletedAt);
  const draftStorageKey = sofeUser?.firebaseUid
    ? `sofe:onboarding:draft:${sofeUser.firebaseUid}`
    : null;

  const [step, setStep] = useState<number>(1);
  const [name, setName] = useState<string>('');
  const [headline, setHeadline] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [bio, setBio] = useState<string>('');
  const [interests, setInterests] = useState<string[]>([]);
  const [customInterest, setCustomInterest] = useState<string>('');
  const [goals, setGoals] = useState<string[]>([]);
  const [customGoal, setCustomGoal] = useState<string>('');
  const [manifestationWord, setManifestationWord] = useState<string>('');
  const [selectedQuoteId, setSelectedQuoteId] = useState<string>('');
  const [quoteSource, setQuoteSource] = useState<'library' | 'custom' | 'none'>('none');
  const [quoteText, setQuoteText] = useState<string>('');
  const [quoteAuthor, setQuoteAuthor] = useState<string>('');
  const [reminderTime, setReminderTime] = useState<string>('09:00');
  const [profileVisibility, setProfileVisibility] = useState<ProfileVisibility>('public');
  const [streakReminder, setStreakReminder] = useState<boolean>(true);
  const [newContent, setNewContent] = useState<boolean>(true);
  const [marketing, setMarketing] = useState<boolean>(false);

  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const [quotes, setQuotes] = useState<ApiQuoteItem[]>([]);
  const [words, setWords] = useState<ApiWordItem[]>([]);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Bypass onboarding automatically if learner has already completed onboarding
  useEffect(() => {
    if (isAlreadyCompleted) {
      router.replace(nextPath);
    }
  }, [isAlreadyCompleted, router, nextPath]);

  // Hydrate initial values from sessionStorage draft or backend user record
  useEffect(() => {
    if (!sofeUser || isAlreadyCompleted) return;
    const key = sofeUser.firebaseUid;
    if (hydratedKey === key) return;

    let restored: Partial<OnboardingDraft> | null = null;
    if (draftStorageKey && typeof window !== 'undefined') {
      try {
        const raw = window.sessionStorage.getItem(draftStorageKey);
        if (raw) {
          restored = JSON.parse(raw) as Partial<OnboardingDraft>;
        }
      } catch {
        // ignore invalid stored draft
      }
    }

    const defaultName =
      sofeUser.name && sofeUser.name !== 'Aspiring Founder'
        ? sofeUser.name
        : user?.displayName || sofeUser.name || '';

    setStep(restored?.step && restored.step >= 1 && restored.step <= 3 ? restored.step : 1);
    setName(restored?.name ?? defaultName);
    setHeadline(restored?.headline ?? sofeUser.headline ?? '');
    setLocation(restored?.location ?? sofeUser.location ?? '');
    setBio(restored?.bio ?? sofeUser.bio ?? '');
    setInterests(
      Array.isArray(restored?.interests) ? restored.interests : (sofeUser.interests ?? []),
    );
    setGoals(Array.isArray(restored?.goals) ? restored.goals : (sofeUser.goals ?? []));
    setManifestationWord(restored?.manifestationWord ?? sofeUser.manifestationWord ?? '');

    if (restored?.quoteSource) {
      setQuoteSource(restored.quoteSource);
      setSelectedQuoteId(restored.selectedQuoteId || '');
      setQuoteText(restored.quoteText || '');
      setQuoteAuthor(restored.quoteAuthor || '');
    } else if (sofeUser.quote?.text) {
      setQuoteSource(sofeUser.quote.source || 'custom');
      setSelectedQuoteId(sofeUser.quote.quoteId || '');
      setQuoteText(sofeUser.quote.text);
      setQuoteAuthor(sofeUser.quote.author || '');
    }

    const visibility = normalizeProfileVisibility(
      restored?.profileVisibility ?? sofeUser.settings?.profileVisibility,
    );
    setProfileVisibility(visibility);
    setReminderTime(restored?.reminderTime || sofeUser.settings?.reminderTime || '09:00');
    setStreakReminder(
      restored?.streakReminder ?? sofeUser.settings?.notifications?.streakReminder ?? true,
    );
    setNewContent(restored?.newContent ?? sofeUser.settings?.notifications?.newContent ?? true);
    setMarketing(restored?.marketing ?? sofeUser.settings?.notifications?.marketing ?? false);

    setHydratedKey(key);
  }, [sofeUser, user, isAlreadyCompleted, draftStorageKey, hydratedKey]);

  // Persist non-sensitive onboarding draft across browser refreshes
  useEffect(() => {
    if (!draftStorageKey || !hydratedKey || isAlreadyCompleted || typeof window === 'undefined') {
      return;
    }
    const draft: OnboardingDraft = {
      step,
      name,
      headline,
      location,
      bio,
      interests,
      goals,
      manifestationWord,
      selectedQuoteId,
      quoteSource,
      quoteText,
      quoteAuthor,
      reminderTime,
      profileVisibility,
      streakReminder,
      newContent,
      marketing,
    };
    try {
      window.sessionStorage.setItem(draftStorageKey, JSON.stringify(draft));
    } catch {
      // ignore storage quota failures
    }
  }, [
    draftStorageKey,
    hydratedKey,
    isAlreadyCompleted,
    step,
    name,
    headline,
    location,
    bio,
    interests,
    goals,
    manifestationWord,
    selectedQuoteId,
    quoteSource,
    quoteText,
    quoteAuthor,
    reminderTime,
    profileVisibility,
    streakReminder,
    newContent,
    marketing,
  ]);

  // Load curated quotes & power words from backend when reaching Step 3 (non-blocking)
  useEffect(() => {
    if (isAlreadyCompleted) return;
    let mounted = true;
    Promise.all([apiClient.getQuotes(), apiClient.getWords()])
      .then(([quotesRes, wordsRes]) => {
        if (!mounted) return;
        setQuotes(Array.isArray(quotesRes.data) ? quotesRes.data : []);
        setWords(Array.isArray(wordsRes.data) ? wordsRes.data : []);
        setLibraryError(null);
      })
      .catch(() => {
        if (!mounted) return;
        setLibraryError('Optional curated quotes and words could not be loaded right now.');
      });
    return () => {
      mounted = false;
    };
  }, [isAlreadyCompleted]);

  const progressPct = useMemo(() => Math.round((step / 3) * 100), [step]);

  if (isAlreadyCompleted) {
    return (
      <div
        role="status"
        style={{
          minHeight: '80vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <Card
          variant="elevated"
          style={{ maxWidth: '440px', width: '100%', padding: '32px', textAlign: 'center' }}
        >
          <p style={{ fontSize: '14px', color: 'var(--color-cream)' }}>
            Onboarding is already complete. Redirecting to your dashboard...
          </p>
        </Card>
      </div>
    );
  }

  const toggleInterest = (item: string) => {
    setFormError(null);
    setInterests((prev) => {
      if (prev.includes(item)) return prev.filter((x) => x !== item);
      if (prev.length >= 20) {
        setFormError('You can select up to 20 interests.');
        return prev;
      }
      return [...prev, item];
    });
  };

  const addCustomInterest = () => {
    const clean = customInterest.trim();
    if (!clean) return;
    if (clean.length > 50) {
      setFormError('Each interest tag must be 50 characters or fewer.');
      return;
    }
    if (!interests.includes(clean)) {
      if (interests.length >= 20) {
        setFormError('You can add up to 20 interests.');
        return;
      }
      setInterests((prev) => [...prev, clean]);
    }
    setCustomInterest('');
    setFormError(null);
  };

  const toggleGoal = (item: string) => {
    setFormError(null);
    setGoals((prev) => {
      if (prev.includes(item)) return prev.filter((x) => x !== item);
      if (prev.length >= 10) {
        setFormError('You can select up to 10 learning goals.');
        return prev;
      }
      return [...prev, item];
    });
  };

  const addCustomGoal = () => {
    const clean = customGoal.trim();
    if (!clean) return;
    if (clean.length > 100) {
      setFormError('Each learning goal must be 100 characters or fewer.');
      return;
    }
    if (!goals.includes(clean)) {
      if (goals.length >= 10) {
        setFormError('You can select up to 10 learning goals.');
        return;
      }
      setGoals((prev) => [...prev, clean]);
    }
    setCustomGoal('');
    setFormError(null);
  };

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 1) {
      const cleanName = name.trim();
      if (!cleanName) return 'Please enter your full name to continue.';
      if (cleanName.length > 100) return 'Name must be 100 characters or fewer.';
      if (headline.trim().length > 160) return 'Headline must be 160 characters or fewer.';
      if (location.trim().length > 100) return 'Location must be 100 characters or fewer.';
      if (bio.trim().length > 1000) return 'Bio must be 1000 characters or fewer.';
    }
    if (targetStep === 2) {
      if (interests.length === 0)
        return 'Select at least one focus interest to tailor your curriculum.';
      if (goals.length === 0) return 'Select or enter at least one learning goal.';
    }
    if (targetStep === 3) {
      if (manifestationWord.trim().length > 50) {
        return 'Focus word must be 50 characters or fewer.';
      }
      if (!TIME_HH_MM_REGEX.test(reminderTime.trim())) {
        return 'Reminder time must use HH:MM 24-hour format (for example, 09:00).';
      }
      if (quoteSource !== 'none' && quoteText.trim().length > 500) {
        return 'Quote text must be 500 characters or fewer.';
      }
      if (quoteAuthor.trim().length > 100) {
        return 'Quote author must be 100 characters or fewer.';
      }
    }
    return null;
  };

  const handleNextStep = () => {
    const validationErr = validateStep(step);
    if (validationErr) {
      setFormError(validationErr);
      return;
    }
    setFormError(null);
    setStep((prev) => Math.min(3, prev + 1));
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    for (const s of [1, 2, 3]) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setFormError(err);
        return;
      }
    }

    setSubmitting(true);
    setFormError(null);

    const payload: Record<string, unknown> = {
      name: name.trim(),
      interests,
      goals,
      onboardingCompletedAt: new Date().toISOString(),
      settings: {
        reminderTime: reminderTime.trim(),
        profileVisibility,
        notifications: {
          streakReminder,
          newContent,
          social: sofeUser?.settings?.notifications?.social ?? true,
          marketing,
        },
      },
    };

    if (headline.trim()) payload.headline = headline.trim();
    if (location.trim()) payload.location = location.trim();
    if (bio.trim()) payload.bio = bio.trim();
    if (manifestationWord.trim()) payload.manifestationWord = manifestationWord.trim();
    if (quoteSource !== 'none' && quoteText.trim()) {
      payload.quote = {
        text: quoteText.trim(),
        ...(quoteAuthor.trim() ? { author: quoteAuthor.trim() } : {}),
        source: quoteSource,
        ...(quoteSource === 'library' && selectedQuoteId ? { quoteId: selectedQuoteId } : {}),
      };
    }

    try {
      const response = await apiClient.updateMe(payload);
      updateSofeUser(response.data);
      if (draftStorageKey && typeof window !== 'undefined') {
        try {
          window.sessionStorage.removeItem(draftStorageKey);
        } catch {
          // ignore
        }
      }
      showToast({
        title: 'Founder profile configured',
        description: 'Welcome to your SOFE Learner Operating System.',
        variant: 'success',
      });
      router.replace(nextPath);
    } catch (err) {
      const msg = isApiClientError(err)
        ? err.message
        : 'Unable to save onboarding profile right now. Please try again.';
      setFormError(msg);
      showToast({
        title: 'Could not save onboarding',
        description: msg,
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--color-navy)',
        padding: '32px 16px 64px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          width: '100%',
          maxWidth: '720px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '28px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Image
            src="/brand/png-on-navy/sofe-shield-crest-on-navy.png"
            alt="SOFE Crest"
            width={34}
            height={34}
            style={{ objectFit: 'contain' }}
          />
          <div>
            <span
              className="font-heading"
              style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-cream)' }}
            >
              SOFE Academy
            </span>
            <span
              style={{
                display: 'block',
                fontSize: '11px',
                color: 'var(--color-muted)',
              }}
            >
              Learner Onboarding · Step {step} of 3
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          iconLeft={<LogOut size={14} />}
          onClick={() => void signOut()}
        >
          Sign Out
        </Button>
      </div>

      {/* Main Card */}
      <Card
        variant="elevated"
        style={{
          width: '100%',
          maxWidth: '720px',
          padding: 'clamp(24px, 4vw, 40px)',
          backgroundColor: 'var(--color-slate)',
          border: '1px solid var(--color-border-raised)',
          borderRadius: 'var(--radius-2xl)',
          boxShadow: 'var(--shadow-elevated)',
        }}
      >
        {/* Progress Indicator */}
        <div style={{ marginBottom: '28px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '10px',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <Badge variant="orange" size="sm">
              {step === 1
                ? '1 · Founder Profile'
                : step === 2
                  ? '2 · Interests & Goals'
                  : '3 · Daily Anchor & Preferences'}
            </Badge>
            <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
              {progressPct}% complete
            </span>
          </div>
          <div
            style={{
              width: '100%',
              height: '6px',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              borderRadius: 'var(--radius-pill)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: '100%',
                backgroundColor: 'var(--color-orange)',
                transition: 'width 0.25s ease',
              }}
            />
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              padding: '12px 14px',
              marginBottom: '20px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'rgba(255, 92, 92, 0.14)',
              border: '1px solid rgba(255, 92, 92, 0.35)',
              color: '#ff9c9c',
              fontSize: '13px',
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCompleteOnboarding}>
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}
                >
                  <UserCheck size={18} color="var(--color-orange)" />
                  <h1
                    className="font-heading"
                    style={{ fontSize: '26px', color: 'var(--color-cream)' }}
                  >
                    Establish Your Founder Profile
                  </h1>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
                  Tell SOFE how you want to appear across your learning workspace.
                </p>
              </div>

              <Input
                label="Full Name *"
                placeholder="e.g. Aarav Mehta"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                required
              />

              <Input
                label="Role or Venture Headline"
                placeholder="e.g. Co-founder building B2B supply chain tools"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                maxLength={160}
              />

              <Input
                label="City / Location"
                placeholder="e.g. Bengaluru, India"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                maxLength={100}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-cream)' }}>
                  Founder Bio (Optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share what stage you are building at or what problem excites you."
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    backgroundColor: 'var(--color-slate-card)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--color-cream)',
                    fontSize: '14px',
                    fontFamily: 'var(--font-body)',
                    resize: 'vertical',
                  }}
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div>
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}
                >
                  <Compass size={18} color="var(--color-orange)" />
                  <h1
                    className="font-heading"
                    style={{ fontSize: '26px', color: 'var(--color-cream)' }}
                  >
                    Focus Areas & Goals
                  </h1>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
                  Choose the disciplines and outcomes you are prioritizing first.
                </p>
              </div>

              {/* Interests */}
              <div>
                <span
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'var(--color-cream)',
                    marginBottom: '10px',
                  }}
                >
                  Disciplines & Interests * ({interests.length}/20)
                </span>
                <div
                  style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}
                >
                  {SUGGESTED_INTERESTS.map((topic) => {
                    const selected = interests.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleInterest(topic)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '7px 13px',
                          borderRadius: 'var(--radius-pill)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          backgroundColor: selected
                            ? 'rgba(255, 132, 41, 0.2)'
                            : 'var(--color-slate-card)',
                          border: selected
                            ? '1px solid var(--color-orange)'
                            : '1px solid var(--color-border)',
                          color: selected ? 'var(--color-orange)' : 'var(--color-cream-muted)',
                        }}
                      >
                        {selected && <Check size={12} />}
                        <span>{topic}</span>
                      </button>
                    );
                  })}
                  {interests
                    .filter((i) => !SUGGESTED_INTERESTS.includes(i))
                    .map((custom) => (
                      <button
                        key={custom}
                        type="button"
                        onClick={() => toggleInterest(custom)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '7px 13px',
                          borderRadius: 'var(--radius-pill)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          backgroundColor: 'rgba(255, 132, 41, 0.2)',
                          border: '1px solid var(--color-orange)',
                          color: 'var(--color-orange)',
                        }}
                      >
                        <span>{custom}</span>
                        <X size={12} />
                      </button>
                    ))}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Input
                    placeholder="Add another interest (e.g. Healthcare Tech)"
                    value={customInterest}
                    onChange={(e) => setCustomInterest(e.target.value)}
                    maxLength={50}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomInterest();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    iconLeft={<Plus size={15} />}
                    onClick={addCustomInterest}
                  >
                    Add
                  </Button>
                </div>
              </div>

              {/* Goals */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    marginBottom: '10px',
                  }}
                >
                  <Target size={15} color="var(--color-gold)" />
                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}>
                    90-Day Learning Goals * ({goals.length}/10)
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    marginBottom: '12px',
                  }}
                >
                  {SUGGESTED_GOALS.map((g) => {
                    const selected = goals.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleGoal(g)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          padding: '11px 14px',
                          borderRadius: 'var(--radius-md)',
                          textAlign: 'left',
                          fontSize: '13px',
                          cursor: 'pointer',
                          backgroundColor: selected
                            ? 'rgba(217, 144, 69, 0.14)'
                            : 'var(--color-slate-card)',
                          border: selected
                            ? '1px solid var(--color-gold)'
                            : '1px solid var(--color-border)',
                          color: selected ? 'var(--color-cream)' : 'var(--color-cream-muted)',
                        }}
                      >
                        <span>{g}</span>
                        {selected && <Check size={15} color="var(--color-gold)" />}
                      </button>
                    );
                  })}
                  {goals
                    .filter((g) => !SUGGESTED_GOALS.includes(g))
                    .map((custom) => (
                      <button
                        key={custom}
                        type="button"
                        onClick={() => toggleGoal(custom)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          padding: '11px 14px',
                          borderRadius: 'var(--radius-md)',
                          textAlign: 'left',
                          fontSize: '13px',
                          cursor: 'pointer',
                          backgroundColor: 'rgba(217, 144, 69, 0.14)',
                          border: '1px solid var(--color-gold)',
                          color: 'var(--color-cream)',
                        }}
                      >
                        <span>{custom}</span>
                        <X size={14} color="var(--color-gold)" />
                      </button>
                    ))}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Input
                    placeholder="Add a custom goal"
                    value={customGoal}
                    onChange={(e) => setCustomGoal(e.target.value)}
                    maxLength={100}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomGoal();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    iconLeft={<Plus size={15} />}
                    onClick={addCustomGoal}
                  >
                    Add
                  </Button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              <div>
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}
                >
                  <Sparkles size={18} color="var(--color-gold)" />
                  <h1
                    className="font-heading"
                    style={{ fontSize: '26px', color: 'var(--color-cream)' }}
                  >
                    Daily Anchor & Preferences
                  </h1>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.5 }}>
                  Choose your founder word, guiding principle, and daily reminder settings.
                </p>
              </div>

              {libraryError && (
                <p style={{ fontSize: '12px', color: 'var(--color-muted)' }}>{libraryError}</p>
              )}

              {/* Manifestation Word */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <Input
                  label="Focus Word (Optional)"
                  placeholder="e.g. ASYMMETRY"
                  value={manifestationWord}
                  onChange={(e) => setManifestationWord(e.target.value)}
                  maxLength={50}
                />
                {words.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {words.slice(0, 6).map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setManifestationWord(w.word)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 'var(--radius-pill)',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          backgroundColor:
                            manifestationWord.toUpperCase() === w.word.toUpperCase()
                              ? 'rgba(217, 144, 69, 0.2)'
                              : 'var(--color-slate-card)',
                          border:
                            manifestationWord.toUpperCase() === w.word.toUpperCase()
                              ? '1px solid var(--color-gold)'
                              : '1px solid var(--color-border)',
                          color: 'var(--color-cream)',
                        }}
                      >
                        {w.word}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Personal Quote */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  Personal Guiding Quote (Optional)
                </span>
                {quotes.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {quotes.slice(0, 3).map((q) => {
                      const active = quoteSource === 'library' && selectedQuoteId === q.id;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => {
                            if (active) {
                              setQuoteSource('none');
                              setSelectedQuoteId('');
                              setQuoteText('');
                              setQuoteAuthor('');
                            } else {
                              setQuoteSource('library');
                              setSelectedQuoteId(q.id);
                              setQuoteText(q.text);
                              setQuoteAuthor(q.author || '');
                            }
                          }}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 'var(--radius-md)',
                            textAlign: 'left',
                            fontSize: '12px',
                            cursor: 'pointer',
                            backgroundColor: active
                              ? 'rgba(255, 132, 41, 0.14)'
                              : 'var(--color-slate-card)',
                            border: active
                              ? '1px solid var(--color-orange)'
                              : '1px solid var(--color-border)',
                            color: 'var(--color-cream-muted)',
                          }}
                        >
                          &ldquo;{q.text}&rdquo;{q.author ? ` — ${q.author}` : ''}
                        </button>
                      );
                    })}
                  </div>
                )}

                <Input
                  placeholder="Or type your own guiding quote"
                  value={quoteText}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setQuoteText(nextVal);
                    setSelectedQuoteId('');
                    setQuoteSource(nextVal.trim() ? 'custom' : 'none');
                  }}
                  maxLength={500}
                />
                {quoteSource !== 'none' && quoteText.trim() && (
                  <Input
                    placeholder="Quote author (optional)"
                    value={quoteAuthor}
                    onChange={(e) => setQuoteAuthor(e.target.value)}
                    maxLength={100}
                  />
                )}
              </div>

              {/* Reminder & Notification Settings */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '14px',
                }}
              >
                <Input
                  label="Daily Study Reminder (HH:MM)"
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                />

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-cream)' }}>
                    Profile Visibility
                  </label>
                  <select
                    aria-label="Profile Visibility"
                    value={profileVisibility}
                    onChange={(e) =>
                      setProfileVisibility(normalizeProfileVisibility(e.target.value))
                    }
                    style={{
                      height: '44px',
                      padding: '0 12px',
                      backgroundColor: 'var(--color-slate-card)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-cream)',
                      fontSize: '14px',
                    }}
                  >
                    <option value="public">Public</option>
                    <option value="followers">Followers Only</option>
                    <option value="private">Private</option>
                  </select>
                </div>
              </div>

              <div
                style={{
                  padding: '14px',
                  borderRadius: 'var(--radius-lg)',
                  backgroundColor: 'var(--color-slate-card)',
                  border: '1px solid var(--color-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    color: 'var(--color-cream)',
                    cursor: 'pointer',
                  }}
                >
                  <span>Daily streak reminders</span>
                  <input
                    type="checkbox"
                    checked={streakReminder}
                    onChange={(e) => setStreakReminder(e.target.checked)}
                  />
                </label>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    color: 'var(--color-cream)',
                    cursor: 'pointer',
                  }}
                >
                  <span>New courses & playbook releases</span>
                  <input
                    type="checkbox"
                    checked={newContent}
                    onChange={(e) => setNewContent(e.target.checked)}
                  />
                </label>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    color: 'var(--color-cream)',
                    cursor: 'pointer',
                  }}
                >
                  <span>Academy announcements & updates</span>
                  <input
                    type="checkbox"
                    checked={marketing}
                    onChange={(e) => setMarketing(e.target.checked)}
                  />
                </label>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              marginTop: '30px',
              paddingTop: '20px',
              borderTop: '1px solid var(--color-border)',
            }}
          >
            {step > 1 ? (
              <Button
                type="button"
                variant="secondary"
                size="md"
                iconLeft={<ArrowLeft size={15} />}
                onClick={() => {
                  setFormError(null);
                  setStep((prev) => Math.max(1, prev - 1));
                }}
                disabled={submitting}
              >
                Back
              </Button>
            ) : (
              <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                Saved to your SOFE profile upon completion
              </span>
            )}

            {step < 3 ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                iconRight={<ArrowRight size={15} />}
                onClick={handleNextStep}
              >
                Continue
              </Button>
            ) : (
              <Button type="submit" variant="primary" size="md" isLoading={submitting}>
                Complete Setup & Enter Dashboard
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}

export default function OnboardingPage() {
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
          Loading onboarding workspace...
        </div>
      }
    >
      <AuthGuard requireOnboarding={false}>
        <OnboardingContent />
      </AuthGuard>
    </Suspense>
  );
}
