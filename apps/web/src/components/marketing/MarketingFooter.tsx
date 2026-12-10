'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Mail, ArrowUpRight } from 'lucide-react';
import { SITE_CONFIG, INTERNSHIP_FORM_URL, FOUNDER_CIRCLE_URL } from '../../config/site-config';
import { Button } from '../ui/Button';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';
import { ActionModal } from './ActionModal';

interface FooterLink {
  label: string;
  href: string;
  isExternal?: boolean;
  action?: 'internship' | 'founder-circle';
}

interface FooterSection {
  title: string;
  links: FooterLink[];
}

export function MarketingFooter() {
  const [modalType, setModalType] = useState<'internship' | 'founder-circle' | null>(null);

  const footerSections: FooterSection[] = [
    {
      title: 'About SOFE',
      links: [
        { label: 'Our Philosophy', href: '#about' },
        { label: 'Why SOFE Exists', href: '#problem' },
        { label: 'Learning Methodology', href: '#methodology' },
        { label: 'The SOFE Experience', href: '#experience' },
        { label: 'Frequently Asked Questions', href: '#faq' },
      ],
    },
    {
      title: 'The Ecosystem',
      links: [
        { label: 'Curriculum Cockpit', href: '/dashboard' },
        { label: 'Learn (Courses)', href: '/courses' },
        { label: 'Library (Books)', href: '/books' },
        { label: 'Practise (Quizzes)', href: '/quizzes' },
        { label: 'Startup World (Articles)', href: '/articles' },
        { label: 'Profile & Achievements', href: '/profile' },
      ],
    },
    {
      title: 'Opportunities',
      links: [
        { label: 'Internship Program 2026', href: '#internships' },
        { label: 'Roles & Responsibilities', href: '#internships' },
        { label: 'Selection Process', href: '#internships' },
        {
          label: 'Apply via Google Form ↗',
          href: INTERNSHIP_FORM_URL,
          isExternal: true,
        },
      ],
    },
    {
      title: 'Founder Community',
      links: [
        { label: 'SOFE Founder Circle', href: '#founder-circle' },
        { label: 'Weekly Founder Teardowns', href: '#founder-circle' },
        { label: 'Peer Masterminds', href: '#founder-circle' },
        {
          label: 'Join Founder Circle (WhatsApp) ↗',
          href: FOUNDER_CIRCLE_URL,
          isExternal: true,
          action: 'founder-circle' as const,
        },
      ],
    },
  ];

  return (
    <>
      <footer
        style={{
          backgroundColor: 'var(--color-navy-deep)',
          borderTop: '1px solid var(--color-border)',
          paddingTop: '80px',
          paddingBottom: '48px',
          color: 'var(--color-cream)',
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', flexDirection: 'column', gap: '64px' }}
        >
          {/* Top Banner: Dual Recruitment & Community CTA Box */}
          <div
            style={{
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid var(--color-border-raised)',
              borderRadius: '20px',
              padding: '40px 32px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '24px',
              backgroundImage:
                'radial-gradient(circle at top right, rgba(255,132,41,0.08) 0%, transparent 60%)',
            }}
          >
            <div
              style={{ maxWidth: '580px', display: 'flex', flexDirection: 'column', gap: '8px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    color: 'var(--color-orange)',
                    textTransform: 'uppercase',
                  }}
                >
                  JOIN OUR MISSION
                </span>
                <span style={{ color: 'var(--color-muted)' }}>&bull;</span>
                <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                  {SITE_CONFIG.brandLine}
                </span>
              </div>
              <h3
                className="font-heading"
                style={{ fontSize: '26px', fontWeight: 700, color: 'var(--color-cream)' }}
              >
                Ready to Build, Learn and Lead with SOFE?
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.6 }}>
                Apply to join our high-agency team through the 2026 Internship Program, or become a
                member of the SOFE Founder Circle to connect with ambitious builders.
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center' }}>
              <a
                href={INTERNSHIP_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Apply for Internship (opens in a new tab)"
              >
                <Button
                  variant="primary"
                  size="md"
                  iconRight={<ArrowUpRight size={16} />}
                  style={{
                    backgroundColor: 'var(--color-orange)',
                    color: '#fff',
                    fontWeight: 600,
                    boxShadow: '0 4px 18px rgba(255, 132, 41, 0.4)',
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  Apply for Internship
                </Button>
              </a>

              <a
                href={FOUNDER_CIRCLE_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Join SOFE Founder Circle on WhatsApp (opens in a new tab)"
              >
                <Button
                  variant="secondary"
                  size="md"
                  iconLeft={<WhatsAppIcon size={16} color="#25D366" />}
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.04)',
                    borderColor: 'var(--color-border-raised)',
                    color: 'var(--color-cream)',
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  Join Founder Circle
                </Button>
              </a>
            </div>
          </div>

          {/* 4 Directory Columns */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '48px',
            }}
          >
            {/* Brand Info */}
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '340px' }}
            >
              <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ position: 'relative', width: '38px', height: '38px', flexShrink: 0 }}>
                  <Image
                    src="/brand/png-on-navy/sofe-shield-crest-on-navy.png"
                    alt="SOFE Crest"
                    fill
                    style={{ objectFit: 'contain' }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                    <span
                      className="font-heading"
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--color-cream)',
                        letterSpacing: '-0.01em',
                      }}
                    >
                      SOFE
                    </span>
                    <span
                      style={{
                        fontSize: '9px',
                        fontWeight: 700,
                        letterSpacing: '0.14em',
                        color: 'var(--color-gold)',
                      }}
                    >
                      {SITE_CONFIG.brandLine}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: 'var(--color-orange)',
                    }}
                  >
                    School of Founder Education
                  </span>
                </div>
              </Link>

              <p
                style={{
                  fontSize: '13px',
                  color: 'var(--color-muted)',
                  lineHeight: 1.6,
                }}
              >
                An ecosystem for aspiring founders, creators and future business leaders to learn,
                experiment, develop practical skills and turn ideas into action.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--color-success)',
                      boxShadow: '0 0 8px var(--color-success)',
                    }}
                  />
                  <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                    2026 Internship Applications Open
                  </span>
                </div>
                <a
                  href={`mailto:${SITE_CONFIG.contactEmail}`}
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-cream-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Mail size={13} color="var(--color-orange)" /> {SITE_CONFIG.contactEmail}
                </a>
              </div>
            </div>

            {/* 4 Link Columns */}
            {footerSections.map((sec) => (
              <div
                key={sec.title}
                style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
              >
                <h4
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: 'var(--color-cream)',
                  }}
                >
                  {sec.title}
                </h4>
                <ul
                  style={{
                    listStyle: 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  {sec.links.map((link) => (
                    <li key={link.label}>
                      {link.isExternal ? (
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontSize: '13px',
                            color:
                              link.action === 'founder-circle'
                                ? 'var(--color-gold)'
                                : 'var(--color-orange)',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            cursor: 'pointer',
                          }}
                        >
                          {link.label}
                        </a>
                      ) : link.action ? (
                        <a
                          href={link.href}
                          onClick={(e) => {
                            if (!link.isExternal && link.action) {
                              e.preventDefault();
                              setModalType(link.action);
                            }
                          }}
                          style={{
                            fontSize: '13px',
                            color:
                              link.action === 'founder-circle'
                                ? 'var(--color-gold)'
                                : 'var(--color-orange)',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            cursor: 'pointer',
                          }}
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          style={{
                            fontSize: '13px',
                            color: 'var(--color-muted)',
                            transition: 'color 0.15s ease',
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.color = 'var(--color-orange)')
                          }
                          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--color-muted)')}
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Bottom Bar */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '20px',
              paddingTop: '32px',
              borderTop: '1px solid var(--color-border)',
              fontSize: '12px',
              color: 'var(--color-muted-dim)',
            }}
          >
            <div>
              &copy; {new Date().getFullYear()} SOFE — School of Founder Education. All rights
              reserved.
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap' }}>
              <Link href="/login" style={{ color: 'var(--color-muted-dim)' }}>
                Log In
              </Link>
              <Link href="/courses" style={{ color: 'var(--color-muted-dim)' }}>
                Courses
              </Link>
              <Link href="/privacy" style={{ color: 'var(--color-muted-dim)' }}>
                Privacy Policy
              </Link>
              <Link href="/terms" style={{ color: 'var(--color-muted-dim)' }}>
                Terms of Service
              </Link>
              <Link href="/contact" style={{ color: 'var(--color-muted-dim)' }}>
                Contact
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <ActionModal
        isOpen={modalType !== null}
        onClose={() => setModalType(null)}
        type={modalType || 'internship'}
      />
    </>
  );
}
