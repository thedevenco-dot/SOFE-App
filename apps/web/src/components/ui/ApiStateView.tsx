'use client';

import React from 'react';
import { Button } from './Button';
import { Card } from './Card';

export interface ApiStateViewProps {
  type: 'loading' | 'error' | 'empty';
  title?: string;
  message?: string;
  retry?: () => void;
  actionText?: string;
}

export function ApiStateView({
  type,
  title,
  message,
  retry,
  actionText = 'Retry Request',
}: ApiStateViewProps) {
  if (type === 'loading') {
    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '24px',
          width: '100%',
        }}
      >
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            style={{
              height: '240px',
              backgroundColor: 'var(--color-slate)',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-border)',
              animation: 'pulse 1.5s infinite ease-in-out',
            }}
          />
        ))}
        <style jsx>{`
          @keyframes pulse {
            0% {
              opacity: 0.6;
            }
            50% {
              opacity: 0.3;
            }
            100% {
              opacity: 0.6;
            }
          }
        `}</style>
      </div>
    );
  }

  if (type === 'error') {
    return (
      <Card
        style={{
          padding: '48px 32px',
          textAlign: 'center',
          backgroundColor: 'var(--color-slate)',
          border: '1px solid var(--color-error)',
          borderRadius: 'var(--radius-lg)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
          maxWidth: '640px',
          margin: '0 auto',
        }}
      >
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            backgroundColor: 'rgba(255, 107, 107, 0.15)',
            color: 'var(--color-error)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '20px',
            fontWeight: 700,
          }}
        >
          !
        </div>
        <h3 className="font-heading" style={{ fontSize: '22px', color: 'var(--color-cream)' }}>
          {title || 'Backend API Connection Notice'}
        </h3>
        <p
          style={{
            fontSize: '14px',
            color: 'var(--color-muted)',
            lineHeight: 1.6,
            maxWidth: '480px',
          }}
        >
          {message ||
            'Unable to connect to the SOFE learning service right now. If the backend is waking up from idle, please wait a few seconds and retry.'}
        </p>
        {retry && (
          <Button variant="primary" onClick={retry} style={{ marginTop: '8px' }}>
            {actionText}
          </Button>
        )}
      </Card>
    );
  }

  return (
    <Card
      style={{
        padding: '56px 32px',
        textAlign: 'center',
        backgroundColor: 'var(--color-slate)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '14px',
        maxWidth: '560px',
        margin: '0 auto',
      }}
    >
      <h3 className="font-heading" style={{ fontSize: '20px', color: 'var(--color-cream)' }}>
        {title || 'No Records Found'}
      </h3>
      <p
        style={{
          fontSize: '14px',
          color: 'var(--color-muted)',
          maxWidth: '420px',
          lineHeight: 1.5,
        }}
      >
        {message || 'There are no published items matching the selected filters.'}
      </p>
    </Card>
  );
}
