import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '../styles/globals.css';
import { AuthProvider } from '../lib/auth-context';

export const metadata: Metadata = {
  title: 'SOFE Admin — School of Founder Education',
  description: 'Operations, Curriculum, Community and Analytics Dashboard',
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
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
