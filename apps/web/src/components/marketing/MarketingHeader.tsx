'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { Button } from '../ui/Button';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';
import { SITE_CONFIG, INTERNSHIP_FORM_URL, FOUNDER_CIRCLE_URL } from '../../config/site-config';
import { ActionModal } from './ActionModal';

export function MarketingHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalType, setModalType] = useState<'internship' | 'founder-circle' | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'About SOFE', href: '#about' },
    { label: 'Our Ecosystem', href: '#ecosystem' },
    { label: 'How It Works', href: '#methodology' },
    { label: 'Internships', href: '#internships' },
    { label: 'Founder Circle', href: '#founder-circle' },
    { label: 'FAQ', href: '#faq' },
  ];

  return (
    <>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          width: '100%',
          backgroundColor: scrolled ? 'rgba(6, 30, 48, 0.94)' : 'rgba(6, 30, 48, 0.8)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: `1px solid ${scrolled ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.05)'}`,
          transition: 'all 0.25s ease-in-out',
        }}
      >
        <div
          className="container"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: '76px',
          }}
        >
          {/* Brand Logo Lockup */}
          <Link
            href="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              textDecoration: 'none',
            }}
          >
            <div style={{ position: 'relative', width: '36px', height: '36px', flexShrink: 0 }}>
              <Image
                src="/brand/png-on-navy/sofe-shield-crest-on-navy.png"
                alt="SOFE Crest"
                fill
                style={{ objectFit: 'contain' }}
                priority
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                <span
                  className="font-heading"
                  style={{
                    fontSize: '18px',
                    fontWeight: 700,
                    color: 'var(--color-cream)',
                    letterSpacing: '-0.01em',
                    lineHeight: 1.1,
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
                  fontSize: '10px',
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

          {/* Desktop Navigation Links */}
          <nav
            style={{
              display: 'none',
              alignItems: 'center',
              gap: '24px',
            }}
            className="desktop-nav"
          >
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                style={{
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--color-cream-muted)',
                  transition: 'color 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--color-orange)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--color-cream-muted)')}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Action CTAs */}
          <div
            style={{
              display: 'none',
              alignItems: 'center',
              gap: '10px',
            }}
            className="desktop-nav"
          >
            <a
              href={FOUNDER_CIRCLE_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Join SOFE Founder Circle on WhatsApp (opens in a new tab)"
            >
              <Button
                variant="ghost"
                size="sm"
                iconLeft={<WhatsAppIcon size={14} color="#25D366" />}
                style={{
                  color: 'var(--color-cream)',
                  border: '1px solid var(--color-border)',
                  transition: 'all 0.2s ease',
                }}
              >
                Founder Circle
              </Button>
            </a>

            <a
              href={INTERNSHIP_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Apply for Internship (opens in a new tab)"
            >
              <Button
                variant="primary"
                size="sm"
                iconRight={<ArrowUpRight size={14} />}
                style={{
                  backgroundColor: 'var(--color-orange)',
                  color: '#fff',
                  fontWeight: 600,
                  boxShadow: '0 2px 14px rgba(255, 132, 41, 0.35)',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                Apply for Internship
              </Button>
            </a>
          </div>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            aria-label="Toggle Navigation Menu"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-slate-card)',
              color: 'var(--color-cream)',
            }}
            className="mobile-hamburger"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div
            style={{
              position: 'absolute',
              top: '76px',
              left: 0,
              width: '100%',
              backgroundColor: 'var(--color-navy-deep)',
              borderBottom: '1px solid var(--color-border)',
              padding: '24px 20px 32px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              boxShadow: 'var(--shadow-elevated)',
            }}
          >
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  fontSize: '15px',
                  fontWeight: 500,
                  color: 'var(--color-cream)',
                  padding: '8px 0',
                  borderBottom: '1px solid var(--color-border-subtle)',
                }}
              >
                {link.label}
              </a>
            ))}

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                marginTop: '12px',
              }}
            >
              <a
                href={INTERNSHIP_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Apply for Internship (opens in a new tab)"
                style={{ width: '100%' }}
              >
                <Button
                  variant="primary"
                  size="md"
                  style={{
                    width: '100%',
                    backgroundColor: 'var(--color-orange)',
                    color: '#fff',
                    fontWeight: 600,
                  }}
                  iconRight={<ArrowUpRight size={16} />}
                >
                  Internship
                </Button>
              </a>

              <a
                href={FOUNDER_CIRCLE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Join SOFE Founder Circle on WhatsApp (opens in a new tab)"
                style={{ width: '100%' }}
              >
                <Button
                  variant="secondary"
                  size="md"
                  iconLeft={<WhatsAppIcon size={16} color="#25D366" />}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                  }}
                >
                  Founder Circle
                </Button>
              </a>
            </div>
          </div>
        )}

        <style jsx>{`
          @media (min-width: 1024px) {
            .desktop-nav {
              display: flex !important;
            }
            .mobile-hamburger {
              display: none !important;
            }
          }
        `}</style>
      </header>

      {/* Modal for when external links are pending configuration */}
      <ActionModal
        isOpen={modalType !== null}
        onClose={() => setModalType(null)}
        type={modalType || 'internship'}
      />
    </>
  );
}
