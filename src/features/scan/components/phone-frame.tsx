import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

/**
 * A phone mock-up used in the homepage demo. Purely decorative chrome
 * around real product UI, so it carries no landmark or heading of its own.
 */
export function PhoneFrame({
  children,
  label,
  tone = 'light',
  className,
}: {
  children: ReactNode;
  /** Caption above the phone, e.g. "Their phone". */
  label?: string;
  tone?: 'light' | 'dark';
  className?: string;
}) {
  return (
    <figure className={cn('flex flex-col items-center gap-3', className)}>
      {label ? (
        <figcaption className="text-[13px] font-bold uppercase tracking-wide text-ink-muted">
          {label}
        </figcaption>
      ) : null}

      <div
        className={cn(
          'relative w-full max-w-[260px] rounded-[34px] p-2.5 shadow-[0_20px_50px_-15px_rgb(12_27_47_/_0.35)]',
          tone === 'dark' ? 'bg-navy-950' : 'bg-navy-900',
        )}
      >
        {/* notch */}
        <div
          aria-hidden
          className="absolute left-1/2 top-2.5 z-10 h-5 w-24 -translate-x-1/2 rounded-b-2xl bg-inherit"
        />
        <div
          className={cn(
            'relative overflow-hidden rounded-[26px]',
            tone === 'dark' ? 'bg-navy-900' : 'bg-white',
          )}
        >
          <div className="min-h-[380px]">{children}</div>
        </div>
      </div>
    </figure>
  );
}
