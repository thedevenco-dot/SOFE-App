import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

export function Footer() {
  return (
    <footer
      style={{
        borderTop: '1px solid var(--color-border)',
        backgroundColor: 'var(--color-navy)',
        paddingTop: '64px',
        paddingBottom: '48px',
        marginTop: '80px',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '40px',
            marginBottom: '48px',
          }}
        >
          {/* Brand Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Image
                src="/brand/png-on-navy/sofe-shield-crest-on-navy.png"
                alt="SOFE Crest"
                width={36}
                height={36}
                style={{ objectFit: 'contain' }}
              />
              <span
                className="font-heading"
                style={{
                  fontSize: '18px',
                  fontWeight: 700,
                  color: 'var(--color-cream)',
                }}
              >
                SOFE
              </span>
            </div>
            <p
              style={{
                fontSize: '14px',
                color: 'var(--color-muted)',
                lineHeight: 1.6,
                maxWidth: '280px',
              }}
            >
              School of Founder Education. An elite academy and operating system for visionary
              builders to master the fundamentals of building enduring enterprises.
            </p>
            <div
              style={{
                fontSize: '12px',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: 'var(--color-gold)',
                fontWeight: 600,
              }}
            >
              Learn · Create · Lead
            </div>
          </div>

          {/* Academy Links */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h4
              style={{
                fontSize: '14px',
                fontWeight: 600,
                color: 'var(--color-cream)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
            >
              Curriculum
            </h4>
            <Link
              href="/courses"
              style={{ fontSize: '14px', color: 'var(--color-muted)', transition: 'color 0.2s' }}
            >
              Foundational Tracks
            </Link>
            <Link
              href="/courses/venture-finance"
              style={{ fontSize: '14px', color: 'var(--color-muted)', transition: 'color 0.2s' }}
            >
              Venture Economics
            </Link>
            <Link
              href="/courses/product-market-fit"
              style={{ fontSize: '14px', color: 'var(--color-muted)', transition: 'color 0.2s' }}
            >
              Product & Distribution
            </Link>
            <Link
              href="/courses/leadership"
              style={{ fontSize: '14px', color: 'var(--color-muted)', transition: 'color 0.2s' }}
            >
              Founder Psychology
            </Link>
          </div>

          {/* Resources */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h4
              style={{
                fontSize: '14px',
                fontWeight: 600,
                color: 'var(--color-cream)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
            >
              Knowledge
            </h4>
            <Link
              href="/articles"
              style={{ fontSize: '14px', color: 'var(--color-muted)', transition: 'color 0.2s' }}
            >
              Founder Playbooks
            </Link>
            <Link
              href="/books"
              style={{ fontSize: '14px', color: 'var(--color-muted)', transition: 'color 0.2s' }}
            >
              Executive Summaries
            </Link>
            <Link
              href="/quizzes"
              style={{ fontSize: '14px', color: 'var(--color-muted)', transition: 'color 0.2s' }}
            >
              Diagnostic Assessments
            </Link>
          </div>

          {/* Legal / Social */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h4
              style={{
                fontSize: '14px',
                fontWeight: 600,
                color: 'var(--color-cream)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
            >
              Institutional
            </h4>
            <Link
              href="/privacy"
              style={{ fontSize: '14px', color: 'var(--color-muted)', transition: 'color 0.2s' }}
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              style={{ fontSize: '14px', color: 'var(--color-muted)', transition: 'color 0.2s' }}
            >
              Terms of Service
            </Link>
            <Link
              href="/contact"
              style={{ fontSize: '14px', color: 'var(--color-muted)', transition: 'color 0.2s' }}
            >
              Contact Admissions
            </Link>
          </div>
        </div>

        {/* Bottom Bar */}
        <div
          style={{
            borderTop: '1px solid var(--color-border)',
            paddingTop: '24px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            fontSize: '13px',
            color: 'var(--color-muted)',
          }}
        >
          <div>
            © {new Date().getFullYear()} School of Founder Education (SOFE). All rights reserved.
          </div>
          <div style={{ display: 'flex', gap: '20px' }}>
            <span>learn.sofe.education</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
