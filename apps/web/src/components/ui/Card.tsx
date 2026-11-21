import React from 'react';
import { cn } from '../../lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'interactive' | 'elevated' | 'outline';
  children: React.ReactNode;
}

export function Card({ variant = 'default', className, style, children, ...props }: CardProps) {
  const getStyles = (): React.CSSProperties => {
    switch (variant) {
      case 'interactive':
        return {
          backgroundColor: 'var(--color-slate-card)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-card)',
          transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          cursor: 'pointer',
        };
      case 'elevated':
        return {
          backgroundColor: 'var(--color-slate-raised)',
          border: '1px solid var(--color-border-raised)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-elevated)',
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)',
        };
      case 'default':
      default:
        return {
          backgroundColor: 'var(--color-slate-card)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-card)',
        };
    }
  };

  return (
    <div
      className={cn('surface-card', variant === 'interactive' && 'surface-interactive', className)}
      style={{
        ...getStyles(),
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
}
