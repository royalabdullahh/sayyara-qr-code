'use client';
import {
  Children,
  cloneElement,
  isValidElement,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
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

/**
 * Reveals its children one after another.
 *
 * The stagger is a CSS custom property on each child rather than a delay
 * per element in JavaScript, so the whole group is one observer and one
 * state change no matter how many items it holds.
 */
export function RevealStagger({
  children,
  className,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'ul' | 'ol' | 'section';
}) {
  const { ref, state } = useReveal<HTMLDivElement>();

  return (
    <Tag
      ref={ref as never}
      data-reveal={state === 'idle' ? undefined : state}
      className={cn('reveal-stagger', className)}
    >
      {Children.map(children, (child, i) =>
        isValidElement(child)
          ? cloneElement(child as ReactElement<{ style?: CSSProperties }>, {
              style: {
                ...(child.props as { style?: CSSProperties }).style,
                // Read by reveal-stagger's transition-delay.
                ['--i' as string]: i,
              },
            })
          : child,
      )}
    </Tag>
  );
}

/** Scales in rather than rising. For cards, images and tiles. */
export function RevealPop({
  children,
  className,
  delay = 0,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: 'div' | 'li' | 'article';
}) {
  const { ref, state } = useReveal<HTMLDivElement>();

  return (
    <Tag
      ref={ref as never}
      data-reveal={state === 'idle' ? undefined : state}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn('reveal-pop', className)}
    >
      {children}
    </Tag>
  );
}
