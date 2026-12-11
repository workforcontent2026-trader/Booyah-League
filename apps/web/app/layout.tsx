import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { PwaRegister } from '@/components/PwaRegister';
import { GlobalPending } from '@/components/GlobalPending';

export const metadata: Metadata = {
  title: 'BOOYAH LEAGUE | PLAY. COMPETE. CONQUER.',
  description:
    'BOOYAH LEAGUE organizes free Free Fire and Free Fire MAX tournaments: solo, duo and squad competitions with published rules, transparent scoring, and fair play.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    title: 'BOOYAH LEAGUE',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport: Viewport = {
  themeColor: '#07070A',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <PwaRegister />
        <GlobalPending />
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}