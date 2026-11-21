import React from 'react';
import { cn } from '../../lib/utils';

export interface ProgressBarProps {
  value: number; // 0 to 100
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  color?: 'orange' | 'gold' | 'success';
  className?: string;
}

export function ProgressBar({
  value,
  size = 'md',
  showLabel = false,
  color = 'orange',
  className,
}: ProgressBarProps) {
  const clampedValue = Math.min(100, Math.max(0, value));

  const height = size === 'sm' ? '4px' : size === 'md' ? '8px' : '12px';
  const fillColor =
    color === 'gold'
      ? 'var(--color-gold)'
      : color === 'success'
        ? 'var(--color-success)'
        : 'var(--color-orange)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
      {showLabel && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '12px',
            color: 'var(--color-muted)',
            fontWeight: 500,
          }}
        >
          <span>Progress</span>
          <span>{clampedValue}%</span>
        </div>
      )}
      <div
        className={cn('sofe-progress-track', className)}
        style={{
          width: '100%',
          height,
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
          borderRadius: 'var(--radius-pill)',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div
          style={{
            width: `${clampedValue}%`,
            height: '100%',
            backgroundColor: fillColor,
            borderRadius: 'var(--radius-pill)',
            transition: 'width 0.4s ease-in-out',
          }}
        />
      </div>
    </div>
  );
}
