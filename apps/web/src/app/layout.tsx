import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { AuthProvider } from '../lib/auth-context';
import { AppShell } from '../components/layout/AppShell';
import { ToastProvider } from '../components/ui/Toast';

export const metadata: Metadata = {
  title: 'SOFE — School of Founder Education',
  description:
    'An elite academy and operating curriculum for visionary founders to learn, create, and lead enduring enterprises.',
  icons: {
    icon: [
      { url: '/brand/app-icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/brand/app-icons/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/brand/app-icons/favicon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/brand/app-icons/favicon-64.png', sizes: '64x64', type: 'image/png' },
    ],
    apple: [{ url: '/brand/app-icons/app-icon-180.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          minHeight: '100vh',
          backgroundColor: 'var(--color-navy)',
          color: 'var(--color-cream)',
          fontFamily: 'var(--font-body)',
        }}
      >
        <ToastProvider>
          <AuthProvider>
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
