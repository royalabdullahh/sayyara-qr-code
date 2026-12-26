import Link from 'next/link';

/**
 * Reached only for a URL with no locale prefix at all. It cannot use
 * next-intl, because there is no locale to translate into, so it shows
 * both languages.
 */
export default function RootNotFound() {
  return (
    <html lang="ar" dir="rtl">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          fontFamily: 'system-ui, sans-serif',
          background: '#FCFBFD',
          color: '#0C1B2F',
          textAlign: 'center',
          padding: '2rem',
        }}
      >
        <div>
          <p style={{ fontSize: 64, fontWeight: 800, color: '#F5D458', margin: 0 }}>404</p>
          <p style={{ fontSize: 18, fontWeight: 700 }}>الصفحة غير موجودة · Page not found</p>
          <p style={{ marginTop: 24, display: 'flex', gap: 12, justifyContent: 'center' }}>
            <Link href="/ar" style={{ color: '#2B4E8C', fontWeight: 600 }}>
              الرئيسية
            </Link>
            <Link href="/en" style={{ color: '#2B4E8C', fontWeight: 600 }}>
              Home
            </Link>
          </p>
        </div>
      </body>
    </html>
  );
}
