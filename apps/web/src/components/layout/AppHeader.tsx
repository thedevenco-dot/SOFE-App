'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, Search, Flame, Bell, User } from 'lucide-react';
import { useAuth } from '../../lib/auth-context';

export interface AppHeaderProps {
  onOpenMobileSidebar: () => void;
  onOpenSearch: () => void;
}

export function AppHeader({ onOpenMobileSidebar, onOpenSearch }: AppHeaderProps) {
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();

  const getPageTitle = (): { title: string; subtitle?: string } => {
    if (pathname === '/')
      return { title: 'Founder Operating System', subtitle: 'School of Founder Education' };
    if (pathname === '/dashboard') return { title: 'Dashboard', subtitle: 'Learner Workspace' };
    if (pathname?.startsWith('/courses'))
      return { title: 'Disciplines & Courses', subtitle: 'Founder Curriculum' };
    if (pathname?.startsWith('/learn')) return { title: 'Classroom', subtitle: 'Active Lesson' };
    if (pathname?.startsWith('/articles'))
      return { title: 'Startup World', subtitle: 'Founder Essays & Analysis' };
    if (pathname?.startsWith('/books'))
      return { title: 'Startup Library', subtitle: 'Curated Reading List' };
    if (pathname === '/profile')
      return { title: 'Founder Profile', subtitle: 'Account & Progress' };
    if (pathname === '/search') return { title: 'Search OS', subtitle: 'Knowledge Base' };
    return { title: 'SOFE OS' };
  };

  const { title, subtitle } = getPageTitle();

  return (
    <header
      style={{
        height: 'var(--header-height)',
        backgroundColor: 'rgba(6, 30, 48, 0.92)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--color-border)',
        position: 'sticky',
        top: 0,
        zIndex: 30,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 20px',
      }}
    >
      {/* Left: Mobile Menu Trigger + Page Identity */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <button
          onClick={onOpenMobileSidebar}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-cream)',
            padding: '6px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--color-slate-raised)',
            border: '1px solid var(--color-border)',
          }}
          className="mobile-header-menu-btn"
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>

        {/* Brand Crest on Mobile */}
        <Link href={isAuthenticated ? '/dashboard' : '/'} className="mobile-header-brand">
          <Image
            src="/brand/png-on-navy/sofe-shield-crest-on-navy.png"
            alt="SOFE"
            width={28}
            height={28}
            style={{ objectFit: 'contain' }}
          />
        </Link>

        {/* Page Title & Breadcrumb */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span
            className="font-heading"
            style={{
              fontSize: '17px',
              fontWeight: 700,
              color: 'var(--color-cream)',
              lineHeight: 1.1,
            }}
          >
            {title}
          </span>
          {subtitle && (
            <span
              style={{
                fontSize: '11px',
                color: 'var(--color-muted)',
                letterSpacing: '0.02em',
              }}
              className="desktop-header-subtitle"
            >
              {subtitle}
            </span>
          )}
        </div>
      </div>

      {/* Right Utility Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* Global Search Shortcut Pill */}
        <button
          onClick={onOpenSearch}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            backgroundColor: 'var(--color-slate-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-pill)',
            padding: '6px 14px',
            color: 'var(--color-muted)',
            fontSize: '13px',
            cursor: 'pointer',
            transition: 'border-color 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'var(--color-border-raised)';
            e.currentTarget.style.color = 'var(--color-cream)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--color-border)';
            e.currentTarget.style.color = 'var(--color-muted)';
          }}
          title="Search disciplines, essays, books (Cmd+K)"
        >
          <Search size={15} color="var(--color-orange)" />
          <span className="desktop-search-text">Search OS...</span>
          <span
            style={{
              fontSize: '10px',
              fontWeight: 700,
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              padding: '2px 6px',
              borderRadius: 'var(--radius-xs)',
              color: 'var(--color-muted)',
            }}
            className="desktop-search-badge"
          >
            ⌘K
          </span>
        </button>

        {/* Daily Streak Indicator */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: 'rgba(255, 132, 41, 0.1)',
            border: '1px solid rgba(255, 132, 41, 0.25)',
            borderRadius: 'var(--radius-pill)',
            padding: '4px 10px',
            color: 'var(--color-orange)',
            fontSize: '12px',
            fontWeight: 700,
          }}
          title="Founder Learning Streak: 12 Consecutive Days"
        >
          <Flame size={14} />
          <span>12d</span>
        </div>

        {/* Notifications Bell */}
        <button
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--color-slate-raised)',
            border: '1px solid var(--color-border)',
            color: 'var(--color-cream)',
          }}
          title="Notifications"
        >
          <Bell size={16} />
          <span
            style={{
              position: 'absolute',
              top: '7px',
              right: '7px',
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: 'var(--color-orange)',
            }}
          />
        </button>

        {/* User Avatar / Login */}
        {isAuthenticated ? (
          <Link
            href="/profile"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '36px',
              height: '36px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--color-orange)',
              color: '#031320',
              fontWeight: 700,
              fontSize: '14px',
            }}
            title={user?.displayName || user?.email || 'Profile'}
          >
            {(user?.displayName || user?.email || user?.phoneNumber || 'F')[0].toUpperCase()}
          </Link>
        ) : (
          <Link
            href="/login"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--color-orange)',
              color: '#031320',
              fontWeight: 600,
              fontSize: '13px',
            }}
          >
            <User size={14} />
            <span className="desktop-login-text">Sign In</span>
          </Link>
        )}
      </div>

      <style jsx global>{`
        @media (min-width: 1024px) {
          .mobile-header-menu-btn,
          .mobile-header-brand {
            display: none !important;
          }
        }
        @media (max-width: 768px) {
          .desktop-search-text,
          .desktop-search-badge,
          .desktop-header-subtitle {
            display: none !important;
          }
        }
      `}</style>
    </header>
  );
}
