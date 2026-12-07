import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export interface LegalSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface LegalPageLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  lastUpdatedNote: string;
  sections: LegalSection[];
  footerNote?: string;
}

export function LegalPageLayout({
  eyebrow,
  title,
  subtitle,
  lastUpdatedNote,
  sections,
  footerNote,
}: LegalPageLayoutProps) {
  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--color-navy)',
        color: 'var(--color-cream)',
        padding: '36px 24px 80px',
      }}
    >
      <article style={{ maxWidth: '840px', margin: '0 auto' }}>
        <nav aria-label="Breadcrumb" style={{ marginBottom: '24px' }}>
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--color-muted)',
            }}
          >
            <ArrowLeft size={14} />
            <span>Back to SOFE Home</span>
          </Link>
        </nav>

        <header
          style={{
            paddingBottom: '28px',
            marginBottom: '32px',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          <p
            style={{
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'var(--color-orange)',
              marginBottom: '10px',
            }}
          >
            {eyebrow}
          </p>
          <h1
            className="font-heading"
            style={{
              fontSize: 'clamp(28px, 4vw, 40px)',
              fontWeight: 700,
              lineHeight: 1.2,
              color: 'var(--color-cream)',
              marginBottom: '12px',
            }}
          >
            {title}
          </h1>
          <p
            style={{
              fontSize: '15px',
              lineHeight: 1.65,
              color: 'var(--color-muted)',
              marginBottom: '10px',
            }}
          >
            {subtitle}
          </p>
          <p style={{ fontSize: '12px', color: 'var(--color-gold)', fontWeight: 600 }}>
            {lastUpdatedNote}
          </p>
        </header>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          {sections.map((section) => (
            <section
              key={section.id}
              aria-labelledby={section.id}
              style={{
                backgroundColor: 'var(--color-slate-card)',
                border: '1px solid var(--color-border)',
                borderRadius: '16px',
                padding: '24px',
              }}
            >
              <h2
                id={section.id}
                className="font-heading"
                style={{
                  fontSize: '20px',
                  fontWeight: 700,
                  color: 'var(--color-cream)',
                  marginBottom: '12px',
                }}
              >
                {section.heading}
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {section.paragraphs.map((paragraph, idx) => (
                  <p
                    key={`${section.id}-p-${idx}`}
                    style={{
                      fontSize: '14px',
                      lineHeight: 1.75,
                      color: 'var(--color-cream-muted)',
                    }}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              {section.bullets && section.bullets.length > 0 && (
                <ul
                  style={{
                    marginTop: '12px',
                    paddingLeft: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    color: 'var(--color-cream-muted)',
                    fontSize: '14px',
                    lineHeight: 1.65,
                  }}
                >
                  {section.bullets.map((item, idx) => (
                    <li key={`${section.id}-b-${idx}`}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {footerNote && (
          <p
            style={{
              marginTop: '28px',
              padding: '16px 20px',
              borderRadius: '12px',
              backgroundColor: 'rgba(217, 144, 69, 0.08)',
              border: '1px solid rgba(217, 144, 69, 0.25)',
              fontSize: '13px',
              lineHeight: 1.6,
              color: 'var(--color-cream-muted)',
            }}
          >
            {footerNote}
          </p>
        )}

        <footer
          style={{
            marginTop: '36px',
            paddingTop: '24px',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '20px',
            fontSize: '13px',
          }}
        >
          <Link href="/privacy" style={{ color: 'var(--color-muted)' }}>
            Privacy Policy
          </Link>
          <Link href="/terms" style={{ color: 'var(--color-muted)' }}>
            Terms and Conditions
          </Link>
          <Link href="/contact" style={{ color: 'var(--color-muted)' }}>
            Contact
          </Link>
          <Link href="/courses" style={{ color: 'var(--color-orange)', fontWeight: 600 }}>
            Browse Courses
          </Link>
        </footer>
      </article>
    </div>
  );
}
