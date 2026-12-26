import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

/** A centred page: a header band, then the content on the page ground. */
export function PageShell({
  title,
  lede,
  eyebrow,
  children,
  wide,
}: {
  title: string;
  lede?: string;
  eyebrow?: string;
  children?: ReactNode;
  wide?: boolean;
}) {
  return (
    <>
      {/* The header sits on its own blue band, so the page opens with
          something to look at rather than text under a fixed bar. */}
      <header className="band-panel relative overflow-hidden pb-12 pt-[calc(5rem+3rem)] md:pb-16 md:pt-[calc(5rem+4.5rem)]">
        <div
          aria-hidden
          className="absolute -start-24 -top-16 size-[26rem] rounded-full bg-[radial-gradient(circle,rgb(47_93_150_/_0.16),transparent_65%)] blur-3xl"
        />
        <div
          aria-hidden
          className="absolute -end-20 top-0 size-[22rem] rounded-full bg-[radial-gradient(circle,rgb(245_212_88_/_0.14),transparent_65%)] blur-3xl"
        />

        <div className="container-site relative">
          <div className={wide ? '' : 'mx-auto max-w-2xl'}>
            {eyebrow ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-navy-600 backdrop-blur">
                {eyebrow}
              </span>
            ) : null}
            <h1
              className={cn(
                'text-[32px] leading-tight text-navy-900 md:text-[44px]',
                eyebrow && 'mt-4',
              )}
            >
              {title}
            </h1>
            {lede ? (
              <p className="mt-3 text-[17px] leading-relaxed text-ink-muted">{lede}</p>
            ) : null}
          </div>
        </div>
      </header>

      <div className="section pt-12 md:pt-16">
        <div className="container-site">
          <div className={wide ? '' : 'mx-auto max-w-2xl'}>{children}</div>
        </div>
      </div>
    </>
  );
}

/**
 * Long-form text. Styles live here rather than in a typography plugin so
 * the Arabic line height and heading weights stay under our control.
 */
export function Prose({ children }: { children: ReactNode }) {
  return (
    <div
      className="
        text-[16px] leading-[1.85] text-ink
        [&>h2]:mt-10 [&>h2]:scroll-mt-28 [&>h2]:border-s-[3px] [&>h2]:border-gold-500
        [&>h2]:ps-4 [&>h2]:text-[21px] [&>h2]:font-extrabold [&>h2]:text-navy-900
        [&>h3]:mt-7 [&>h3]:text-[18px] [&>h3]:font-bold [&>h3]:text-navy-900
        [&>p]:mt-4
        [&>ul]:mt-4 [&>ul]:space-y-2.5 [&>ul]:ps-5 [&>ul]:list-disc
        [&>ol]:mt-4 [&>ol]:space-y-2.5 [&>ol]:ps-5 [&>ol]:list-decimal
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
 * Marks a passage a lawyer must write. Visible on purpose: nobody should
 * be able to ship placeholder legal text by accident.
 */
export function LegalPlaceholder({ children }: { children: ReactNode }) {
  return (
    <mark className="rounded-md bg-gold-300/60 px-1.5 py-0.5 font-semibold text-navy-800 ring-1 ring-gold-600/30">
      {children}
    </mark>
  );
}
