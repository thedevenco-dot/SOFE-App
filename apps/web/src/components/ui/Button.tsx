'use client';

import React from 'react';
import { cn } from '../../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  children: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  iconLeft,
  iconRight,
  className,
  children,
  disabled,
  style,
  ...props
}: ButtonProps) {
  const getVariantStyles = (): React.CSSProperties => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: 'var(--color-orange)',
          color: '#031320',
          fontWeight: 600,
          border: '1px solid rgba(255, 255, 255, 0.2)',
          boxShadow: '0 2px 12px -2px rgba(255, 132, 41, 0.45)',
        };
      case 'secondary':
        return {
          backgroundColor: 'var(--color-slate-raised)',
          color: 'var(--color-cream)',
          fontWeight: 500,
          border: '1px solid var(--color-border-raised)',
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          color: 'var(--color-orange)',
          fontWeight: 500,
          border: '1px solid var(--color-border-accent)',
        };
      case 'danger':
        return {
          backgroundColor: 'var(--color-error-bg)',
          color: 'var(--color-error)',
          fontWeight: 500,
          border: '1px solid rgba(255, 92, 92, 0.3)',
        };
      case 'ghost':
      default:
        return {
          backgroundColor: 'transparent',
          color: 'var(--color-cream)',
          fontWeight: 500,
          border: '1px solid transparent',
        };
    }
  };

  const getSizeStyles = (): React.CSSProperties => {
    switch (size) {
      case 'sm':
        return {
          padding: '6px 14px',
          fontSize: '13px',
          borderRadius: 'var(--radius-sm)',
          gap: '6px',
          height: '34px',
        };
      case 'lg':
        return {
          padding: '14px 28px',
          fontSize: '16px',
          borderRadius: 'var(--radius-md)',
          gap: '10px',
          height: '48px',
        };
      case 'md':
      default:
        return {
          padding: '10px 20px',
          fontSize: '14px',
          borderRadius: 'var(--radius-md)',
          gap: '8px',
          height: '42px',
        };
    }
  };

  return (
    <button
      className={cn('sofe-button', className)}
      disabled={disabled || isLoading}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-body)',
        cursor: disabled || isLoading ? 'not-allowed' : 'pointer',
        opacity: disabled || isLoading ? 0.6 : 1,
        transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
        whiteSpace: 'nowrap',
        userSelect: 'none',
        ...getVariantStyles(),
        ...getSizeStyles(),
        ...style,
      }}
      {...props}
    >
      {isLoading ? (
        <span
          style={{
            width: '16px',
            height: '16px',
            border: '2px solid currentColor',
            borderRightColor: 'transparent',
            borderRadius: '50%',
            display: 'inline-block',
            animation: 'spin 0.75s linear infinite',
          }}
        />
      ) : (
        iconLeft
      )}
      <span>{children}</span>
      {!isLoading && iconRight}
    </button>
  );
}
