import type { ReactNode } from 'react';

/** A simple centred page: title, optional lede, then content. */
export function PageShell({
  title,
  lede,
  children,
  wide,
}: {
  title: string;
  lede?: string;
  children?: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="section pt-[calc(5rem+2.5rem)] md:pt-[calc(5rem+4rem)]">
      <div className="container-site">
        <header className={wide ? 'mb-10' : 'mx-auto mb-10 max-w-2xl'}>
          <h1 className="text-[30px] leading-tight text-navy-900 md:text-[40px]">{title}</h1>
          {lede ? <p className="mt-3 text-[17px] leading-relaxed text-ink-muted">{lede}</p> : null}
        </header>
        <div className={wide ? '' : 'mx-auto max-w-2xl'}>{children}</div>
      </div>
    </div>
  );
}

/**
 * Long-form text. Styles are applied here rather than with a typography
 * plugin so the Arabic line height and heading weights stay under our
 * control.
 */
export function Prose({ children }: { children: ReactNode }) {
  return (
    <div
      className="
        text-[16px] leading-[1.8] text-ink
        [&_h2]:mt-9 [&_h2]:text-[22px] [&_h2]:font-extrabold [&_h2]:text-navy-900
        [&_h3]:mt-6 [&_h3]:text-[18px] [&_h3]:font-bold [&_h3]:text-navy-900
        [&_p]:mt-3.5
        [&_ul]:mt-3.5 [&_ul]:space-y-2 [&_ul]:ps-5 [&_ul]:list-disc
        [&_ol]:mt-3.5 [&_ol]:space-y-2 [&_ol]:ps-5 [&_ol]:list-decimal
        [&_li]:marker:text-gold-600
        [&_a]:font-semibold [&_a]:text-navy-600 [&_a]:underline [&_a]:underline-offset-4
        [&_strong]:font-bold [&_strong]:text-navy-900
      "
    >
      {children}
    </div>
  );
}

/**
 * Marks a passage a lawyer must write. Visible on the page on purpose:
 * nobody should be able to ship placeholder legal text by accident.
 */
export function LegalPlaceholder({ children }: { children: ReactNode }) {
  return (
    <mark className="rounded bg-gold-100 px-1.5 py-0.5 font-semibold text-navy-800">
      {children}
    </mark>
  );
}
