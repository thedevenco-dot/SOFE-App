'use client';

import React, { useMemo } from 'react';
import { sanitizeRichHtml } from '../../lib/sanitize-html';
import { cn } from '../../lib/utils';

export interface SafeHtmlProps {
  html: string;
  className?: string;
  style?: React.CSSProperties;
}

export function SafeHtml({ html, className, style }: SafeHtmlProps) {
  const sanitized = useMemo(() => sanitizeRichHtml(html), [html]);

  return (
    <div
      className={cn('sofe-prose', className)}
      style={style}
      dangerouslySetInnerHTML={{ __html: sanitized }}
    />
  );
}
