'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { AppSidebar } from './AppSidebar';
import { AppHeader } from './AppHeader';
import { GlobalSearchModal } from '../search/GlobalSearchModal';
import { AuthGuard } from '../auth/AuthGuard';

const PROTECTED_PREFIXES = ['/dashboard', '/profile', '/learn', '/onboarding', '/notifications'];

export interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const isProtectedRoute = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`),
  );

  // Global Cmd+K / Ctrl+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Is auth route or onboarding route? (Focused layout)
  const isAuthRoute = pathname === '/login' || pathname === '/verify';
  const isOnboardingRoute = pathname === '/onboarding';
  const isMarketingRoute = pathname === '/';

  if (isOnboardingRoute) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: 'var(--color-navy)',
          color: 'var(--color-cream)',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
        }}
      >
        <Suspense
          fallback={
            <div
              style={{
                minHeight: '70vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-muted)',
              }}
            >
              Verifying SOFE session...
            </div>
          }
        >
          <AuthGuard requireOnboarding={false}>{children}</AuthGuard>
        </Suspense>
      </div>
    );
  }

  if (isAuthRoute) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: 'var(--color-navy)',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
        }}
      >
        {children}
      </div>
    );
  }

  // Public marketing landing page layout (Full-width, dedicated marketing header/footer)
  if (isMarketingRoute) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: 'var(--color-navy)',
          color: 'var(--color-cream)',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <main style={{ flex: 1 }}>{children}</main>
        <GlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
    );
  }

  const osViewport = (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        backgroundColor: 'var(--color-navy)',
        color: 'var(--color-cream)',
      }}
    >
      {/* OS Navigation Sidebar */}
      <AppSidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Main OS Viewport */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          minWidth: 0,
          backgroundColor: 'var(--color-navy)',
        }}
      >
        <AppHeader
          onOpenMobileSidebar={() => setMobileOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <main style={{ flex: 1, position: 'relative' }}>{children}</main>

        {/* Global OS Search Palette */}
        <GlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
    </div>
  );

  if (isProtectedRoute) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: 'var(--color-navy)',
          color: 'var(--color-cream)',
        }}
      >
        <Suspense
          fallback={
            <div
              style={{
                minHeight: '70vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-muted)',
              }}
            >
              Verifying SOFE session...
            </div>
          }
        >
          <AuthGuard>{osViewport}</AuthGuard>
        </Suspense>
      </div>
    );
  }

  return osViewport;
}
