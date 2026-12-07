'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  Home,
  Compass,
  Bell,
  FileText,
  Library,
  User,
  Search,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Flame,
  HelpCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { Badge } from '../ui/Badge';

export interface AppSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AppSidebar({
  isCollapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: AppSidebarProps) {
  const pathname = usePathname();
  const { user, sofeUser, isAuthenticated, signOut } = useAuth();

  const navItems: Array<{
    group: string;
    items: Array<{
      label: string;
      href: string;
      icon: React.ComponentType<{ size?: number; color?: string }>;
      active?: boolean;
      badge?: string;
    }>;
  }> = [
    {
      group: 'Operating System',
      items: [
        {
          label: isAuthenticated ? 'Dashboard' : 'Home',
          href: isAuthenticated ? '/dashboard' : '/',
          icon: Home,
          active: pathname === '/' || pathname === '/dashboard',
        },
        {
          label: 'Courses',
          href: '/courses',
          icon: Compass,
          active: pathname?.startsWith('/courses'),
        },
        {
          label: 'Quizzes',
          href: '/quizzes',
          icon: HelpCircle,
          active: pathname?.startsWith('/quizzes'),
        },
      ],
    },
    {
      group: 'Startup World',
      items: [
        {
          label: 'Articles',
          href: '/articles',
          icon: FileText,
          active: pathname?.startsWith('/articles'),
        },
        {
          label: 'Books',
          href: '/books',
          icon: Library,
          active: pathname?.startsWith('/books'),
        },
      ],
    },
    {
      group: 'Workspace',
      items: [
        {
          label: 'Search',
          href: '/search',
          icon: Search,
          active: pathname === '/search',
        },
        ...(isAuthenticated
          ? [
              {
                label: 'Notifications',
                href: '/notifications',
                icon: Bell,
                active: pathname === '/notifications',
              },
            ]
          : []),
        {
          label: 'Profile',
          href: '/profile',
          icon: User,
          active: pathname === '/profile',
        },
      ],
    },
  ];

  const displayName = sofeUser?.name || user?.displayName || user?.email || 'Founder';
  const avatarInitial = displayName[0]?.toUpperCase() || 'F';
  const accountSubtitle =
    sofeUser?.headline || sofeUser?.email || sofeUser?.phone || 'SOFE Learner';
  const hasRealStreak = isAuthenticated && typeof sofeUser?.streak?.current === 'number';

  const sidebarContent = (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: 'var(--color-slate)',
        borderRight: '1px solid var(--color-border)',
        overflowY: 'auto',
        overflowX: 'hidden',
        position: 'relative',
      }}
    >
      {/* Brand Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'space-between',
          padding: isCollapsed ? '16px 0' : '16px 20px',
          borderBottom: '1px solid var(--color-border)',
          minHeight: '64px',
        }}
      >
        <Link
          href={isAuthenticated ? '/dashboard' : '/'}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
          onClick={onCloseMobile}
        >
          <div
            style={{
              position: 'relative',
              width: '36px',
              height: '36px',
              flexShrink: 0,
            }}
          >
            <Image
              src="/brand/png-on-navy/sofe-shield-crest-on-navy.png"
              alt="SOFE Crest"
              width={36}
              height={36}
              style={{ objectFit: 'contain' }}
              priority
            />
          </div>
          {!isCollapsed && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span
                  className="font-heading"
                  style={{
                    fontSize: '18px',
                    fontWeight: 700,
                    color: 'var(--color-cream)',
                    lineHeight: 1,
                  }}
                >
                  SOFE
                </span>
                <span
                  style={{
                    fontSize: '9px',
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'var(--color-orange)',
                    backgroundColor: 'rgba(255, 132, 41, 0.15)',
                    padding: '2px 5px',
                    borderRadius: 'var(--radius-xs)',
                  }}
                >
                  OS
                </span>
              </div>
              <span
                style={{
                  fontSize: '9px',
                  color: 'var(--color-muted)',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  marginTop: '2px',
                }}
              >
                Founder Academy
              </span>
            </div>
          )}
        </Link>

        {/* Mobile Close Button */}
        <button
          onClick={onCloseMobile}
          style={{
            display: 'none',
            color: 'var(--color-muted)',
            padding: '4px',
          }}
          className="mobile-close-btn"
        >
          <X size={20} />
        </button>
      </div>

      {/* Nav Groups */}
      <div
        style={{
          flex: 1,
          padding: isCollapsed ? '16px 8px' : '20px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        {navItems.map((group, gIdx) => (
          <div key={gIdx} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {!isCollapsed && (
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.14em',
                  color: 'var(--color-muted-dim)',
                  padding: '0 12px 6px',
                }}
              >
                {group.group}
              </span>
            )}
            {group.items.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Link
                  key={idx}
                  href={item.href}
                  onClick={onCloseMobile}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: isCollapsed ? 'center' : 'space-between',
                    gap: '12px',
                    padding: isCollapsed ? '10px 0' : '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: item.active ? 'rgba(255, 132, 41, 0.12)' : 'transparent',
                    color: item.active ? 'var(--color-orange)' : 'var(--color-cream)',
                    fontWeight: item.active ? 600 : 500,
                    fontSize: '14px',
                    transition: 'all 0.15s ease',
                    position: 'relative',
                  }}
                  onMouseEnter={(e) => {
                    if (!item.active) {
                      e.currentTarget.style.backgroundColor = 'var(--color-slate-raised)';
                      e.currentTarget.style.color = 'var(--color-white)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!item.active) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = 'var(--color-cream)';
                    }
                  }}
                  title={isCollapsed ? item.label : undefined}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Icon size={18} color={item.active ? 'var(--color-orange)' : 'currentColor'} />
                    {!isCollapsed && <span>{item.label}</span>}
                  </div>
                  {!isCollapsed && item.badge && (
                    <Badge variant="orange" size="sm">
                      {item.badge}
                    </Badge>
                  )}
                  {item.active && (
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: '6px',
                        bottom: '6px',
                        width: '3px',
                        backgroundColor: 'var(--color-orange)',
                        borderRadius: '0 4px 4px 0',
                      }}
                    />
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      {/* Real Authenticated Streak Card (Only when authenticated & backend streak exists) */}
      {!isCollapsed && hasRealStreak && (
        <div style={{ padding: '0 12px 16px' }}>
          <div
            style={{
              padding: '12px 14px',
              backgroundColor: 'var(--color-slate-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'rgba(255, 132, 41, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-orange)',
                flexShrink: 0,
              }}
            >
              <Flame size={18} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-cream)' }}>
                {sofeUser?.streak?.current}-Day Streak
              </span>
              <span style={{ fontSize: '10px', color: 'var(--color-muted)' }}>
                {typeof sofeUser?.pointsBalance === 'number'
                  ? `${sofeUser.pointsBalance} Academy Points`
                  : 'Verified Activity'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Bottom User Area & Collapse Button */}
      <div
        style={{
          borderTop: '1px solid var(--color-border)',
          padding: isCollapsed ? '12px 8px' : '14px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'space-between',
          backgroundColor: 'var(--color-navy-deep)',
        }}
      >
        {isAuthenticated ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              overflow: 'hidden',
              flex: 1,
            }}
          >
            <Link
              href="/profile"
              onClick={onCloseMobile}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--color-slate-raised)',
                border: '1px solid var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-orange)',
                fontWeight: 700,
                fontSize: '14px',
                flexShrink: 0,
              }}
            >
              {avatarInitial}
            </Link>
            {!isCollapsed && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  flex: 1,
                }}
              >
                <Link
                  href="/profile"
                  onClick={onCloseMobile}
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'var(--color-cream)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {displayName}
                </Link>
                <span
                  style={{
                    fontSize: '10px',
                    color: 'var(--color-muted)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {accountSubtitle}
                </span>
              </div>
            )}
            {!isCollapsed && (
              <button
                onClick={() => signOut()}
                title="Sign out"
                style={{
                  color: 'var(--color-muted)',
                  padding: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  borderRadius: 'var(--radius-sm)',
                  transition: 'color 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--color-error)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--color-muted)')}
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
        ) : !isCollapsed ? (
          <Link
            href="/login"
            onClick={onCloseMobile}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              padding: '8px 14px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--color-orange)',
              color: '#031320',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            Sign In to OS
          </Link>
        ) : (
          <Link
            href="/login"
            onClick={onCloseMobile}
            title="Sign In"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '36px',
              height: '36px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--color-orange)',
              color: '#031320',
            }}
          >
            <User size={18} />
          </Link>
        )}

        {/* Desktop Collapse Toggle */}
        <button
          onClick={onToggleCollapse}
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          style={{
            display: 'none',
            color: 'var(--color-muted)',
            padding: '6px',
            borderRadius: 'var(--radius-sm)',
            marginLeft: isCollapsed ? 0 : '8px',
          }}
          className="desktop-toggle-btn"
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        style={{
          width: isCollapsed ? 'var(--sidebar-collapsed-width)' : 'var(--sidebar-width)',
          transition: 'width 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
          flexShrink: 0,
          display: 'none',
          height: '100vh',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
        className="desktop-sidebar"
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 90,
            display: 'flex',
            backgroundColor: 'rgba(3, 19, 32, 0.75)',
            backdropFilter: 'blur(6px)',
          }}
          onClick={onCloseMobile}
        >
          <div
            style={{
              width: '280px',
              maxWidth: '85vw',
              height: '100%',
              boxShadow: 'var(--shadow-elevated)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      <style jsx global>{`
        @media (min-width: 1024px) {
          .desktop-sidebar {
            display: block !important;
          }
          .desktop-toggle-btn {
            display: flex !important;
          }
        }
        @media (max-width: 1023px) {
          .mobile-close-btn {
            display: flex !important;
          }
        }
      `}</style>
    </>
  );
}
