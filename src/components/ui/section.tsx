import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

/** The heading pair used at the top of every homepage section. */
export function SectionHeader({
  title,
  subtitle,
  align = 'center',
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  align?: 'center' | 'start';
  className?: string;
}) {
  return (
    <div className={cn('mb-10 md:mb-14', align === 'center' ? 'text-center' : 'text-start', className)}>
      <h2 className="text-[26px] leading-tight text-navy-900 md:text-[38px]">{title}</h2>
      {subtitle ? (
        <p className={cn('mt-2 text-[15px] text-ink-muted md:text-base', align === 'center' && 'mx-auto max-w-xl')}>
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
  tone?: 'page' | 'surface' | 'navy';
}) {
  return (
    <section
      id={id}
      className={cn(
        'section',
        tone === 'surface' && 'bg-surface/60',
        tone === 'navy' && 'bg-navy-900 text-white',
        className,
      )}
    >
      <div className="container-site">{children}</div>
    </section>
  );
}
