'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * Marks an element visible the first time it scrolls into view, so the
 * CSS `reveal` utility can animate it in. It stops observing after that:
 * content must never animate away again while someone is reading it.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(
  options: { threshold?: number; rootMargin?: string } = {},
) {
  const ref = useRef<T>(null);
  // 'idle' before the script runs, so server HTML renders fully visible;
  // 'armed' once it does; 'shown' when the element scrolls into view.
  const [state, setState] = useState<'idle' | 'armed' | 'shown'>('idle');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // No IntersectionObserver (or reduced motion): show it at once.
    // Deferred by a microtask so it never cascades a render.
    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      let cancelled = false;
      Promise.resolve().then(() => {
        if (!cancelled) setState('shown');
      });
      return () => {
        cancelled = true;
      };
    }

    let cancelled = false;
    // Arming is deferred a frame so it never cascades a render, and so
    // an element already on screen is not hidden and shown again.
    const armFrame = requestAnimationFrame(() => {
      if (cancelled) return;
      const rect = el.getBoundingClientRect();
      setState(rect.top < window.innerHeight * 0.9 ? 'shown' : 'armed');
    });

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setState('shown');
          io.disconnect();
        }
      },
      { threshold: options.threshold ?? 0.15, rootMargin: options.rootMargin ?? '0px 0px -10% 0px' },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      cancelAnimationFrame(armFrame);
      io.disconnect();
    };
  }, [options.threshold, options.rootMargin]);

  return { ref, state, visible: state === 'shown' };
}

/** How far down the page we are, 0 to 1. Used to draw the flow line. */
export function useScrollProgress<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let frame = 0;
    const measure = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the top reaches the middle of the screen, 1 when the
      // bottom does.
      const total = rect.height + vh * 0.2;
      const seen = vh * 0.8 - rect.top;
      setProgress(Math.min(Math.max(seen / total, 0), 1));
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    // First measurement is deferred for the same reason.
    frame = requestAnimationFrame(measure);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return { ref, progress };
}
