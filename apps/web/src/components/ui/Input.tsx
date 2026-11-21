'use client';

import React from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export function Input({
  label,
  error,
  icon,
  iconRight,
  className,
  style,
  disabled,
  ...props
}: InputProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
      {label && (
        <label
          style={{
            fontSize: '13px',
            fontWeight: 500,
            color: 'var(--color-cream)',
            letterSpacing: '0.01em',
          }}
        >
          {label}
        </label>
      )}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          width: '100%',
        }}
      >
        {icon && (
          <span
            style={{
              position: 'absolute',
              left: '14px',
              display: 'flex',
              alignItems: 'center',
              pointerEvents: 'none',
              color: 'var(--color-muted)',
              zIndex: 1,
            }}
          >
            {icon}
          </span>
        )}
        <input
          className={cn('sofe-input', className)}
          disabled={disabled}
          style={{
            width: '100%',
            height: '44px',
            paddingLeft: icon ? '42px' : '14px',
            paddingRight: iconRight ? '42px' : '14px',
            backgroundColor: 'var(--color-slate-card)',
            border: error ? '1px solid var(--color-error)' : '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--color-cream)',
            fontSize: '14px',
            fontFamily: 'var(--font-body)',
            outline: 'none',
            transition: 'border-color 0.18s ease, box-shadow 0.18s ease',
            opacity: disabled ? 0.6 : 1,
            cursor: disabled ? 'not-allowed' : 'text',
            ...style,
          }}
          onFocus={(e) => {
            if (!error) {
              e.currentTarget.style.borderColor = 'var(--color-orange)';
              e.currentTarget.style.boxShadow = '0 0 0 2px rgba(255, 132, 41, 0.2)';
            }
          }}
          onBlur={(e) => {
            if (!error) {
              e.currentTarget.style.borderColor = 'var(--color-border)';
              e.currentTarget.style.boxShadow = 'none';
            }
          }}
          {...props}
        />
        {iconRight && (
          <span
            style={{
              position: 'absolute',
              right: '14px',
              display: 'flex',
              alignItems: 'center',
              color: 'var(--color-muted)',
            }}
          >
            {iconRight}
          </span>
        )}
      </div>
      {error && (
        <span
          style={{
            fontSize: '12px',
            color: 'var(--color-error)',
            marginTop: '2px',
          }}
        >
          {error}
        </span>
      )}
    </div>
  );
}
