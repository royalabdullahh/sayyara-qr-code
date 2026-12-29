import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

/** The heading group used at the top of every section. */
export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  tone = 'light',
  className,
}: {
  /** Small uppercase label above the title. */
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  align?: 'center' | 'start';
  tone?: 'light' | 'dark';
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mb-12 md:mb-16',
        align === 'center' ? 'mx-auto max-w-2xl text-center' : 'text-start',
        className,
      )}
    >
      {eyebrow ? (
        <span
          className={cn(
            'inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] backdrop-blur',
            tone === 'dark'
              ? 'border border-white/15 bg-white/10 text-gold-400'
              : 'border border-line bg-white/70 text-ink-muted',
          )}
        >
          {eyebrow}
        </span>
      ) : null}

      <h2
        className={cn(
          'text-[30px] leading-tight md:text-[42px]',
          eyebrow && 'mt-4',
          tone === 'dark' ? 'text-white' : 'text-navy-900',
        )}
      >
        {title}
      </h2>

      {subtitle ? (
        <p
          className={cn(
            'mt-3 text-[16px] md:text-[17px]',
            tone === 'dark' ? 'text-white/65' : 'text-ink-muted',
          )}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

export function Section({
  id,
  className,
  children,
  tone = 'page',
}: {
  id?: string;
  className?: string;
  children: ReactNode;
  tone?: 'page' | 'band' | 'panel' | 'navy';
}) {
  return (
    <section
      id={id}
      className={cn(
        'section relative',
        tone === 'band' && 'band-light rule-soft',
        tone === 'panel' && 'band-panel rule-soft',
        tone === 'page' && 'rule-soft',
        tone === 'navy' && 'overflow-hidden bg-navy-950 text-white',
        className,
      )}
    >
      {tone === 'navy' ? (
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(100%_80%_at_50%_0%,#16304f_0%,#0a1728_55%,#060f1d_100%)]"
        />
      ) : (
        /*
         * Two blooms that breathe, so a light section is never a flat
         * expanse. They are purely decorative, sit behind the content, and
         * stop moving when the visitor has asked for less motion.
         */
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <span
            className="bloom start-[-12%] top-[-10%] size-[26rem] opacity-70"
            style={{ background: 'rgb(47 93 150 / .16)' }}
          />
          <span
            className="bloom end-[-14%] bottom-[-12%] size-[22rem] opacity-60"
            style={{ background: 'rgb(245 212 88 / .14)', animationDelay: '2.5s' }}
          />
        </div>
      )}
      <div className="container-site relative">{children}</div>
    </section>
  );
}
