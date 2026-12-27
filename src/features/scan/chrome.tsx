import type { ReactNode } from 'react';
import type { ScanLang } from './copy';

/**
 * The frame around the scan page.
 *
 * Server components with no interactivity, so none of this reaches the
 * browser as JavaScript. The wordmark is text rather than the shared Logo
 * component for the same reason.
 */

export function Shell({
  lang,
  code,
  children,
  tone = 'calm',
}: {
  lang: ScanLang;
  code: string;
  children: ReactNode;
  /** 'calm' for the states that need no action; 'live' for an active tag. */
  tone?: 'calm' | 'live' | 'alarm';
}) {
  /*
   * One painted header, then a white sheet that the content sits on.
   *
   * The gradient is a single CSS background on an element that is already
   * there, so the whole treatment costs no extra bytes in the browser — the
   * page's JavaScript budget is the tightest in the product.
   */
  const band =
    tone === 'alarm'
      ? 'linear-gradient(165deg, #3a0f14 0%, #0b1a2e 70%)'
      : tone === 'live'
        ? 'linear-gradient(165deg, #12243f 0%, #0b1a2e 55%, #0f2a3a 100%)'
        : 'linear-gradient(165deg, #1a3154 0%, #0b1a2e 100%)';

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} className="min-h-dvh">
      <div className="relative" style={{ background: band }}>
        {/* Depth, and a hint of the brand gold, without an image request. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(28rem 16rem at 80% -20%, rgb(245 212 88 / .16), transparent 60%),' +
              'radial-gradient(24rem 14rem at 5% 120%, rgb(29 156 156 / .20), transparent 65%)',
          }}
        />
        <header className="relative mx-auto flex w-full max-w-[32rem] items-center justify-between px-5 pb-10 pt-5">
          {/* dir=ltr, or bidi renders this as "QRSAYYARA" on the Arabic
              page. Kept inline rather than importing the shared Wordmark:
              this page's JavaScript budget is the tightest in the product. */}
          <span dir="ltr" className="text-[15px] font-bold tracking-tight text-white">
            SAYYARA<span style={{ color: 'var(--color-gold-500)' }}>QR</span>
          </span>
          <span
            dir="ltr"
            className="numeric rounded-full px-2.5 py-1 text-[11px] font-semibold"
            style={{ background: 'rgb(255 255 255 / .12)', color: 'rgb(255 255 255 / .75)' }}
          >
            {code}
          </span>
        </header>
      </div>

      {/* The sheet overlaps the band, which is what makes it read as a card
          lifted off the header rather than two stacked blocks. */}
      <main
        className="relative mx-auto -mt-6 w-full max-w-[32rem] rounded-t-[26px] px-5 pb-16 pt-6"
        style={{ background: 'var(--color-page)' }}
      >
        {children}
      </main>
    </div>
  );
}

export function Message({
  icon,
  title,
  lede,
  children,
}: {
  /** A single glyph. Drawn, not an icon font: nothing extra to download. */
  icon: string;
  title: string;
  lede: string;
  children?: ReactNode;
}) {
  return (
    <div
      className="rounded-3xl px-6 py-10 text-center"
      style={{
        background: '#fff',
        border: '1px solid var(--color-line)',
        boxShadow: '0 18px 48px -18px rgb(11 26 46 / .18)',
      }}
    >
      <span
        aria-hidden
        className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl text-[22px] font-bold"
        style={{
          background: 'linear-gradient(150deg, var(--color-surface), var(--color-surface-2))',
          color: 'var(--color-navy-600)',
        }}
      >
        {icon}
      </span>
      <h1 className="text-[20px] font-bold" style={{ color: 'var(--color-navy-900)' }}>
        {title}
      </h1>
      <p
        className="mx-auto mt-2 max-w-xs text-[15px] leading-relaxed"
        style={{ color: 'var(--color-ink-muted)' }}
      >
        {lede}
      </p>
      {children}
    </div>
  );
}

/** A plain link, so switching language costs no JavaScript at all. */
export function LangToggle({ code, lang }: { code: string; lang: ScanLang }) {
  const other = lang === 'ar' ? 'en' : 'ar';
  return (
    <p className="pt-2 text-center">
      <a
        href={`/t/${code}?lang=${other}`}
        hrefLang={other}
        lang={other}
        className="inline-flex min-h-11 items-center px-3 text-[14px] font-semibold underline underline-offset-4"
        style={{ color: 'var(--color-navy-600)' }}
      >
        {other === 'en' ? 'English' : 'العربية'}
      </a>
    </p>
  );
}
