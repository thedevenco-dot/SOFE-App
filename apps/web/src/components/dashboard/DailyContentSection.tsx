'use client';

import React, { useState } from 'react';
import { BookMarked, Quote, RefreshCw, Sparkles, AlertCircle } from 'lucide-react';
import {
  apiClient,
  isApiClientError,
  type ApiQuoteItem,
  type ApiWordItem,
  type BackendUser,
} from '../../lib/api-client';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { SkeletonCard } from '../ui/Skeleton';
import { useToast } from '../ui/Toast';

export interface DailyContentSectionProps {
  dailyQuote: ApiQuoteItem | null;
  dailyWord: ApiWordItem | null;
  quotes: ApiQuoteItem[];
  words: ApiWordItem[];
  loading: boolean;
  error: string | null;
  sofeUser: BackendUser | null;
  onUserUpdated: (user: BackendUser) => void;
  onRetry: () => void;
}

export function DailyContentSection({
  dailyQuote,
  dailyWord,
  quotes,
  words,
  loading,
  error,
  sofeUser,
  onUserUpdated,
  onRetry,
}: DailyContentSectionProps) {
  const { showToast } = useToast();
  const [savingSelection, setSavingSelection] = useState(false);

  const activeQuote = sofeUser?.quote?.text
    ? { text: sofeUser.quote.text, author: sofeUser.quote.author, isPersonal: true }
    : dailyQuote
      ? { text: dailyQuote.text, author: dailyQuote.author, isPersonal: false }
      : null;

  const activeWord = sofeUser?.manifestationWord
    ? { word: sofeUser.manifestationWord, meaning: undefined, isPersonal: true }
    : dailyWord
      ? { word: dailyWord.word, meaning: dailyWord.meaning, isPersonal: false }
      : null;

  const handleSelectQuote = async (q: ApiQuoteItem) => {
    if (savingSelection) return;
    setSavingSelection(true);
    try {
      const res = await apiClient.updateMe({
        quote: {
          text: q.text,
          ...(q.author ? { author: q.author } : {}),
          source: 'library',
          quoteId: q.id,
        },
      });
      onUserUpdated(res.data);
      showToast({ title: 'Personal quote updated', variant: 'success' });
    } catch (err) {
      const msg = isApiClientError(err) ? err.message : 'Unable to save quote preference.';
      showToast({ title: 'Could not update quote', description: msg, variant: 'error' });
    } finally {
      setSavingSelection(false);
    }
  };

  const handleSelectWord = async (w: ApiWordItem) => {
    if (savingSelection) return;
    setSavingSelection(true);
    try {
      const res = await apiClient.updateMe({ manifestationWord: w.word });
      onUserUpdated(res.data);
      showToast({ title: 'Focus word updated', variant: 'success' });
    } catch (err) {
      const msg = isApiClientError(err) ? err.message : 'Unable to save focus word.';
      showToast({ title: 'Could not update focus word', description: msg, variant: 'error' });
    } finally {
      setSavingSelection(false);
    }
  };

  if (loading) {
    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '20px',
        }}
      >
        <SkeletonCard lines={3} />
        <SkeletonCard lines={3} />
      </div>
    );
  }

  return (
    <section aria-label="Daily Founder Quote and Word">
      {error && !activeQuote && !activeWord ? (
        <Card
          style={{
            padding: '20px 24px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid rgba(255, 92, 92, 0.35)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertCircle size={18} color="var(--color-error)" />
            <span style={{ fontSize: '13px', color: 'var(--color-cream)' }}>
              Daily quotes and words are temporarily unavailable: {error}
            </span>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            iconLeft={<RefreshCw size={14} />}
            onClick={onRetry}
          >
            Retry
          </Button>
        </Card>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: '20px',
          }}
        >
          {/* Daily / Personal Quote */}
          <Card
            style={{
              padding: '24px',
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-xl)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Quote size={16} color="var(--color-orange)" />
                  <span className="eyebrow">Founder Maxim</span>
                </div>
                {activeQuote && (
                  <Badge variant={activeQuote.isPersonal ? 'orange' : 'gold'} size="sm">
                    {activeQuote.isPersonal ? 'Pinned' : 'Daily Rotation'}
                  </Badge>
                )}
              </div>

              {activeQuote ? (
                <>
                  <blockquote
                    className="font-heading"
                    style={{
                      fontSize: '18px',
                      color: 'var(--color-cream)',
                      lineHeight: 1.5,
                      fontStyle: 'italic',
                    }}
                  >
                    &ldquo;{activeQuote.text}&rdquo;
                  </blockquote>
                  {activeQuote.author && (
                    <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                      — {activeQuote.author}
                    </span>
                  )}
                </>
              ) : (
                <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                  No quotes published yet.
                </p>
              )}
            </div>

            {quotes.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                  Pin a quote from library:
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {quotes.slice(0, 3).map((q, idx) => (
                    <Button
                      key={q.id}
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={savingSelection}
                      onClick={() => void handleSelectQuote(q)}
                    >
                      Option {idx + 1}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Daily / Personal Word */}
          <Card
            style={{
              padding: '24px',
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-xl)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <BookMarked size={16} color="var(--color-gold)" />
                  <span className="eyebrow">Word of Focus</span>
                </div>
                {activeWord && (
                  <Badge variant={activeWord.isPersonal ? 'orange' : 'gold'} size="sm">
                    {activeWord.isPersonal ? 'Personal Focus' : 'Daily Word'}
                  </Badge>
                )}
              </div>

              {activeWord ? (
                <>
                  <h3
                    className="font-heading"
                    style={{
                      fontSize: '26px',
                      letterSpacing: '0.06em',
                      color: 'var(--color-gold)',
                      fontWeight: 700,
                    }}
                  >
                    {activeWord.word}
                  </h3>
                  {activeWord.meaning && (
                    <p
                      style={{
                        fontSize: '13px',
                        color: 'var(--color-cream-muted)',
                        lineHeight: 1.55,
                      }}
                    >
                      {activeWord.meaning}
                    </p>
                  )}
                </>
              ) : (
                <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                  No focus words published yet.
                </p>
              )}
            </div>

            {words.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                  Choose your personal focus word:
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {words.slice(0, 5).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      disabled={savingSelection}
                      onClick={() => void handleSelectWord(w)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '5px 10px',
                        borderRadius: 'var(--radius-pill)',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: savingSelection ? 'wait' : 'pointer',
                        backgroundColor:
                          sofeUser?.manifestationWord?.toUpperCase() === w.word.toUpperCase()
                            ? 'rgba(255, 132, 41, 0.18)'
                            : 'var(--color-navy-deep)',
                        border:
                          sofeUser?.manifestationWord?.toUpperCase() === w.word.toUpperCase()
                            ? '1px solid var(--color-orange)'
                            : '1px solid var(--color-border)',
                        color: 'var(--color-cream)',
                      }}
                    >
                      <Sparkles size={11} color="var(--color-gold)" />
                      <span>{w.word}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
    </section>
  );
}
