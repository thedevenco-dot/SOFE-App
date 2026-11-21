'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../lib/auth-context';

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { user, sofeUser, isAuthenticated, signOut } = useAuth();

  const isLearnerArea =
    pathname?.startsWith('/dashboard') ||
    pathname?.startsWith('/learn') ||
    pathname?.startsWith('/profile');

  return (
    <header
      style={{
        borderBottom: '1px solid var(--color-border)',
        backgroundColor: 'rgba(6, 30, 48, 0.95)',
        backdropFilter: 'blur(12px)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '72px',
        }}
      >
        {/* Brand Logo */}
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Image
            src="/brand/png-on-navy/sofe-shield-crest-on-navy.png"
            alt="SOFE Crest"
            width={38}
            height={38}
            style={{ objectFit: 'contain' }}
            priority
          />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span
              className="font-heading"
              style={{
                fontSize: '18px',
                fontWeight: 700,
                letterSpacing: '0.02em',
                color: 'var(--color-cream)',
                lineHeight: 1.1,
              }}
            >
              SOFE
            </span>
            <span
              style={{
                fontSize: '10px',
                color: 'var(--color-muted)',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                fontWeight: 500,
              }}
            >
              School of Founder Education
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          style={{
            display: 'none',
            alignItems: 'center',
            gap: '28px',
          }}
          className="desktop-nav"
        >
          {isLearnerArea ? (
            <>
              <Link
                href="/dashboard"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: pathname === '/dashboard' ? 'var(--color-orange)' : 'var(--color-cream)',
                  transition: 'color 0.2s',
                }}
              >
                Dashboard
              </Link>
              <Link
                href="/courses"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: pathname.startsWith('/courses')
                    ? 'var(--color-orange)'
                    : 'var(--color-cream)',
                  transition: 'color 0.2s',
                }}
              >
                Curriculum
              </Link>
              <Link
                href="/articles"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: pathname.startsWith('/articles')
                    ? 'var(--color-orange)'
                    : 'var(--color-cream)',
                  transition: 'color 0.2s',
                }}
              >
                Playbooks
              </Link>
              <Link
                href="/books"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: pathname.startsWith('/books')
                    ? 'var(--color-orange)'
                    : 'var(--color-cream)',
                  transition: 'color 0.2s',
                }}
              >
                Library
              </Link>
              <Link
                href="/search"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: pathname.startsWith('/search')
                    ? 'var(--color-orange)'
                    : 'var(--color-cream)',
                  transition: 'color 0.2s',
                }}
              >
                Search
              </Link>
              <Link
                href="/profile"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: pathname === '/profile' ? 'var(--color-orange)' : 'var(--color-cream)',
                  transition: 'color 0.2s',
                }}
              >
                Learner Profile
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/courses"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: pathname.startsWith('/courses')
                    ? 'var(--color-orange)'
                    : 'var(--color-cream)',
                  transition: 'color 0.2s',
                }}
              >
                Curriculum
              </Link>
              <Link
                href="/articles"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: pathname.startsWith('/articles')
                    ? 'var(--color-orange)'
                    : 'var(--color-cream)',
                  transition: 'color 0.2s',
                }}
              >
                Playbooks
              </Link>
              <Link
                href="/books"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: pathname.startsWith('/books')
                    ? 'var(--color-orange)'
                    : 'var(--color-cream)',
                  transition: 'color 0.2s',
                }}
              >
                Library
              </Link>
              <Link
                href="/search"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: pathname.startsWith('/search')
                    ? 'var(--color-orange)'
                    : 'var(--color-cream)',
                  transition: 'color 0.2s',
                }}
              >
                Search
              </Link>
              <Link
                href="/dashboard"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: 'var(--color-gold)',
                  transition: 'color 0.2s',
                }}
              >
                Learner Portal →
              </Link>
            </>
          )}
        </nav>

        {/* Auth CTA / User Avatar */}
        <div
          style={{
            display: 'none',
            alignItems: 'center',
            gap: '16px',
          }}
          className="desktop-auth"
        >
          {isAuthenticated || isLearnerArea ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Link
                href="/profile"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--color-slate)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-cream)' }}>
                  {sofeUser?.name || user?.displayName || 'Alexander W.'}
                </span>
                <div
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--color-orange)',
                    color: 'var(--color-navy)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '11px',
                  }}
                >
                  {(sofeUser?.name || user?.displayName || 'AW')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              </Link>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => signOut()}
                  style={{
                    fontSize: '13px',
                    color: 'var(--color-muted)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '4px 8px',
                  }}
                >
                  Sign Out
                </button>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/login"
                style={{
                  fontSize: '14px',
                  color: 'var(--color-cream)',
                  fontWeight: 500,
                  padding: '8px 16px',
                }}
              >
                Sign In
              </Link>
              <Link
                href="/login"
                className="sofe-button-primary"
                style={{
                  padding: '10px 20px',
                  fontSize: '14px',
                }}
              >
                Start Learning
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation menu"
          className="mobile-trigger"
          style={{
            display: 'inline-flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '5px',
            width: '32px',
            height: '32px',
            padding: '4px',
          }}
        >
          <span
            style={{
              display: 'block',
              width: '24px',
              height: '2px',
              backgroundColor: 'var(--color-cream)',
              transition: 'all 0.2s',
            }}
          />
          <span
            style={{
              display: 'block',
              width: '24px',
              height: '2px',
              backgroundColor: 'var(--color-cream)',
              transition: 'all 0.2s',
            }}
          />
          <span
            style={{
              display: 'block',
              width: '18px',
              height: '2px',
              backgroundColor: 'var(--color-orange)',
              transition: 'all 0.2s',
            }}
          />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          style={{
            borderTop: '1px solid var(--color-border)',
            backgroundColor: 'var(--color-navy)',
            padding: '24px var(--space-4)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <Link
            href="/courses"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '16px', padding: '8px 0', color: 'var(--color-cream)' }}
          >
            Curriculum
          </Link>
          <Link
            href="/articles"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '16px', padding: '8px 0', color: 'var(--color-cream)' }}
          >
            Playbooks
          </Link>
          <Link
            href="/books"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '16px', padding: '8px 0', color: 'var(--color-cream)' }}
          >
            Library
          </Link>
          <Link
            href="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '16px', padding: '8px 0', color: 'var(--color-gold)' }}
          >
            Learner Dashboard
          </Link>
          <Link
            href="/profile"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '16px', padding: '8px 0', color: 'var(--color-cream)' }}
          >
            Learner Profile
          </Link>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              paddingTop: '16px',
              borderTop: '1px solid var(--color-border-subtle)',
            }}
          >
            {isAuthenticated ? (
              <button
                type="button"
                className="sofe-button-secondary"
                style={{ textAlign: 'center' }}
                onClick={() => {
                  setMobileMenuOpen(false);
                  signOut();
                }}
              >
                Sign Out ({sofeUser?.name || user?.displayName || 'Learner'})
              </button>
            ) : (
              <>
                <Link
                  href="/login"
                  className="sofe-button-secondary"
                  style={{ textAlign: 'center' }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  href="/login"
                  className="sofe-button-primary"
                  style={{ textAlign: 'center' }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Start Learning
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      <style jsx>{`
        @media (min-width: 768px) {
          .desktop-nav {
            display: flex !important;
          }
          .desktop-auth {
            display: flex !important;
          }
          .mobile-trigger {
            display: none !important;
          }
        }
      `}</style>
    </header>
  );
}
