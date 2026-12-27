import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import '../globals.css';

/**
 * The scan page's own layout.
 *
 * Deliberately not the site layout: no header, no footer, no menu, no
 * analytics, one font. A stranger beside a car on mobile data pays for every
 * byte, and none of those things help them reach the owner.
 *
 * It sits outside [locale] so the printed URL stays /t/CODE forever. The
 * language comes from the phone, with a switch on the page.
 */

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  variable: '--font-arabic',
  display: 'swap',
  // Two weights only. Each extra one is another file to fetch.
  weight: ['400', '600'],
});

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
};

export const viewport: Viewport = {
  themeColor: '#0b1a2e',
  width: 'device-width',
  initialScale: 1,
};

export default function ScanLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={arabic.variable} suppressHydrationWarning>
      <body
        className="min-h-dvh antialiased"
        style={{
          backgroundColor: 'var(--color-page)',
          color: 'var(--color-ink)',
          fontFamily: 'var(--font-arabic), system-ui, sans-serif',
        }}
      >
        {children}
      </body>
    </html>
  );
}
