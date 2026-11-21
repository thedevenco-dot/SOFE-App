import React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'gold' | 'orange' | 'emerald' | 'success' | 'slate' | 'cream' | 'default';
  size?: 'sm' | 'md';
  dot?: boolean;
  children: React.ReactNode;
}

export function Badge({
  variant = 'gold',
  size = 'md',
  dot = false,
  className,
  style,
  children,
  ...props
}: BadgeProps) {
  const getVariantStyles = (): { bg: string; color: string; border: string } => {
    switch (variant) {
      case 'orange':
        return {
          bg: 'rgba(255, 132, 41, 0.12)',
          color: 'var(--color-orange)',
          border: '1px solid rgba(255, 132, 41, 0.25)',
        };
      case 'emerald':
      case 'success':
        return {
          bg: 'rgba(61, 214, 140, 0.12)',
          color: 'var(--color-success)',
          border: '1px solid rgba(61, 214, 140, 0.25)',
        };
      case 'cream':
        return {
          bg: 'rgba(255, 245, 233, 0.1)',
          color: 'var(--color-cream)',
          border: '1px solid rgba(255, 245, 233, 0.2)',
        };
      case 'slate':
        return {
          bg: 'rgba(255, 255, 255, 0.05)',
          color: 'var(--color-muted)',
          border: '1px solid var(--color-border)',
        };
      case 'gold':
      case 'default':
      default:
        return {
          bg: 'rgba(217, 144, 69, 0.12)',
          color: 'var(--color-gold)',
          border: '1px solid rgba(217, 144, 69, 0.25)',
        };
    }
  };

  const { bg, color, border } = getVariantStyles();
  const isSm = size === 'sm';

  return (
    <span
      className={cn('sofe-badge', className)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: isSm ? '2px 8px' : '4px 10px',
        fontSize: isSm ? '10px' : '11px',
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.08em',
        borderRadius: 'var(--radius-pill)',
        backgroundColor: bg,
        color: color,
        border: border,
        whiteSpace: 'nowrap',
        userSelect: 'none',
        lineHeight: 1.2,
        ...style,
      }}
      {...props}
    >
      {dot && (
        <span
          style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            backgroundColor: color,
            display: 'inline-block',
          }}
        />
      )}
      <span>{children}</span>
    </span>
  );
}
