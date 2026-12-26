'use client';
import type { ReactNode } from 'react';
import { useReveal } from '@/hooks/use-reveal';
import { cn } from '@/lib/utils/cn';

/** Fades and lifts its children in once they scroll into view. */
export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  /** Stagger, in milliseconds. */
  delay?: number;
  as?: 'div' | 'li' | 'section' | 'article';
}) {
  const { ref, state } = useReveal<HTMLDivElement>();

  return (
    <Tag
      ref={ref as never}
      data-reveal={state === 'idle' ? undefined : state}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn('reveal', className)}
    >
      {children}
    </Tag>
  );
}
