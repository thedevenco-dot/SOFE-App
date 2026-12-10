'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Menu,
  X,
  ArrowUpRight,
  ArrowRight,
  ChevronDown,
  LayoutDashboard,
  User,
  LogOut,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';
import { SITE_CONFIG, INTERNSHIP_FORM_URL, FOUNDER_CIRCLE_URL } from '../../config/site-config';
import { useAuth } from '../../lib/auth-context';
import { ActionModal } from './ActionModal';

interface NavLinkItem {
  label: string;
  href: string;
  isRoute?: boolean;
}

const NAV_LINKS: readonly NavLinkItem[] = [
  { label: 'About SOFE', href: '#about' },
  { label: 'Our Ecosystem', href: '#ecosystem' },
  { label: 'Courses', href: '/courses', isRoute: true },
  { label: 'Internships', href: '#internships' },
];

function getInitials(name?: string | null): string {
  if (!name) return 'SF';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MarketingHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [modalType, setModalType] = useState<'internship' | 'founder-circle' | null>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const { user, sofeUser, isAuthenticated, isSuspended, signOut } = useAuth();

  const learnerDestination = isAuthenticated
    ? !isSuspended && sofeUser && !sofeUser.onboardingCompletedAt
      ? '/onboarding'
      : '/dashboard'
    : '/login?next=%2Fdashboard';

  const displayName = sofeUser?.name || user?.displayName || user?.phoneNumber || 'Founder';
  const userInitials = getInitials(sofeUser?.name || user?.displayName);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccountMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, []);

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    await signOut();
  };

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
            {NAV_LINKS.map((link) =>
              link.isRoute ? (
                <Link
                  key={link.label}
                  href={link.href}
                  style={{
                    fontSize: '13px',
                    fontWeight: 500,
                    color: 'var(--color-cream-muted)',
                    transition: 'color 0.15s ease',
                  }}
                >
                  {link.label}
                </Link>
              ) : (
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
              ),
            )}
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
            {isAuthenticated ? (
              <>
                <Link href={learnerDestination}>
                  <Button
                    variant="primary"
                    size="sm"
                    iconLeft={<LayoutDashboard size={14} />}
                    iconRight={<ArrowRight size={14} />}
                    style={{
                      backgroundColor: 'var(--color-orange)',
                      color: '#fff',
                      fontWeight: 600,
                      boxShadow: '0 2px 14px rgba(255, 132, 41, 0.35)',
                      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    Open App
                  </Button>
                </Link>

                <div ref={accountMenuRef} style={{ position: 'relative' }}>
                  <button
                    type="button"
                    aria-label="Open account menu"
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '4px 10px 4px 5px',
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: 'var(--color-slate-card)',
                      border: '1px solid var(--color-border-raised)',
                      color: 'var(--color-cream)',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 500,
                    }}
                  >
                    <span
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--color-orange)',
                        color: '#031320',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '11px',
                        fontWeight: 700,
                      }}
                    >
                      {userInitials}
                    </span>
                    <span
                      style={{
                        maxWidth: '120px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {displayName}
                    </span>
                    <ChevronDown size={14} color="var(--color-muted)" />
                  </button>

                  {accountMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Account navigation"
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 8px)',
                        right: 0,
                        minWidth: '200px',
                        backgroundColor: 'var(--color-navy-deep)',
                        border: '1px solid var(--color-border-raised)',
                        borderRadius: '12px',
                        padding: '6px',
                        boxShadow: 'var(--shadow-elevated)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                        zIndex: 120,
                      }}
                    >
                      <Link
                        href={learnerDestination}
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '9px 12px',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 500,
                          color: 'var(--color-cream)',
                        }}
                      >
                        <LayoutDashboard size={14} color="var(--color-orange)" />
                        <span>Dashboard</span>
                      </Link>
                      <Link
                        href="/profile"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '9px 12px',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 500,
                          color: 'var(--color-cream)',
                        }}
                      >
                        <User size={14} color="var(--color-gold)" />
                        <span>Learner Profile</span>
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleSignOut()}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '9px 12px',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 500,
                          color: 'var(--color-muted)',
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          textAlign: 'left',
                          width: '100%',
                        }}
                      >
                        <LogOut size={14} />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button
                    variant="ghost"
                    size="sm"
                    style={{
                      color: 'var(--color-cream)',
                      border: '1px solid var(--color-border-raised)',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    Log In
                  </Button>
                </Link>

                <Link href="/login?next=%2Fdashboard">
                  <Button
                    variant="primary"
                    size="sm"
                    iconRight={<ArrowRight size={14} />}
                    style={{
                      backgroundColor: 'var(--color-orange)',
                      color: '#fff',
                      fontWeight: 600,
                      boxShadow: '0 2px 14px rgba(255, 132, 41, 0.35)',
                      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileMenuOpen}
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
              maxWidth: '100vw',
              boxSizing: 'border-box',
              backgroundColor: 'var(--color-navy-deep)',
              borderBottom: '1px solid var(--color-border)',
              padding: '20px 20px 28px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              boxShadow: 'var(--shadow-elevated)',
              overflowX: 'hidden',
            }}
          >
            {NAV_LINKS.map((link) =>
              link.isRoute ? (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    fontSize: '15px',
                    fontWeight: 500,
                    color: 'var(--color-cream)',
                    padding: '10px 0',
                    borderBottom: '1px solid var(--color-border-subtle)',
                  }}
                >
                  {link.label}
                </Link>
              ) : (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    fontSize: '15px',
                    fontWeight: 500,
                    color: 'var(--color-cream)',
                    padding: '10px 0',
                    borderBottom: '1px solid var(--color-border-subtle)',
                  }}
                >
                  {link.label}
                </a>
              ),
            )}

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                marginTop: '8px',
              }}
            >
              {isAuthenticated ? (
                <>
                  <Link
                    href={learnerDestination}
                    onClick={() => setMobileMenuOpen(false)}
                    style={{ width: '100%' }}
                  >
                    <Button
                      variant="primary"
                      size="md"
                      iconLeft={<LayoutDashboard size={16} />}
                      iconRight={<ArrowRight size={16} />}
                      style={{
                        width: '100%',
                        backgroundColor: 'var(--color-orange)',
                        color: '#fff',
                        fontWeight: 600,
                      }}
                    >
                      Dashboard
                    </Button>
                  </Link>

                  <Link
                    href="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{ width: '100%' }}
                  >
                    <Button
                      variant="secondary"
                      size="md"
                      iconLeft={<User size={16} />}
                      style={{ width: '100%' }}
                    >
                      {displayName} &bull; Profile
                    </Button>
                  </Link>

                  <Button
                    type="button"
                    variant="ghost"
                    size="md"
                    iconLeft={<LogOut size={16} />}
                    onClick={() => void handleSignOut()}
                    style={{
                      width: '100%',
                      border: '1px solid var(--color-border)',
                      color: 'var(--color-muted)',
                    }}
                  >
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Link
                    href="/login?next=%2Fdashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{ width: '100%' }}
                  >
                    <Button
                      variant="primary"
                      size="md"
                      iconRight={<ArrowRight size={16} />}
                      style={{
                        width: '100%',
                        backgroundColor: 'var(--color-orange)',
                        color: '#fff',
                        fontWeight: 600,
                      }}
                    >
                      Get Started
                    </Button>
                  </Link>

                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{ width: '100%' }}
                  >
                    <Button
                      variant="secondary"
                      size="md"
                      style={{
                        width: '100%',
                        borderColor: 'var(--color-border-raised)',
                      }}
                    >
                      Log In
                    </Button>
                  </Link>
                </>
              )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  paddingTop: '10px',
                  borderTop: '1px solid var(--color-border-subtle)',
                  flexWrap: 'wrap',
                  fontSize: '12px',
                }}
              >
                <a
                  href={INTERNSHIP_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    color: 'var(--color-orange)',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  Apply for Internship <ArrowUpRight size={13} />
                </a>
                <a
                  href={FOUNDER_CIRCLE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    color: 'var(--color-gold)',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <WhatsAppIcon size={13} color="#25D366" />
                  <span>Founder Circle</span>
                </a>
              </div>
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
