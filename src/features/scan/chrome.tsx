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
}: {
  lang: ScanLang;
  code: string;
  children: ReactNode;
}) {
  return (
    <main
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      lang={lang}
      className="mx-auto flex min-h-dvh w-full max-w-[32rem] flex-col px-4 py-6"
    >
      <div className="mb-5 flex items-center justify-between">
        <span className="text-[15px] font-bold tracking-tight" style={{ color: 'var(--color-navy-900)' }}>
          SAYYARA
          <span style={{ color: 'var(--color-navy-500)' }}>QR</span>
        </span>
        <span
          dir="ltr"
          className="numeric text-[12px] font-semibold"
          style={{ color: 'var(--color-ink-muted)' }}
        >
          {code}
        </span>
      </div>

      <div className="flex-1">{children}</div>
    </main>
  );
}

export function Message({
  icon,
  title,
  lede,
  children,
}: {
  icon: string;
  title: string;
  lede: string;
  children?: ReactNode;
}) {
  return (
    <div
      className="rounded-2xl border-2 px-5 py-8 text-center"
      style={{ borderColor: 'var(--color-line)', background: '#fff' }}
    >
      <span
        aria-hidden
        className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full text-[20px] font-bold"
        style={{ background: 'var(--color-surface)', color: 'var(--color-navy-600)' }}
      >
        {icon}
      </span>
      <h1 className="text-[19px] font-bold" style={{ color: 'var(--color-navy-900)' }}>
        {title}
      </h1>
      <p className="mx-auto mt-1.5 max-w-xs text-[15px] leading-relaxed" style={{ color: 'var(--color-ink-muted)' }}>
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
