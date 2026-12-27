'use client';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';

/**
 * Short confirmations and refusals.
 *
 * Messages are announced politely rather than assertively: a saved row is
 * not an interruption. Errors use role="alert" so they are announced at once.
 */

type Toast = { id: number; text: string; tone: 'ok' | 'error' };
type Ctx = { show: (text: string, tone?: 'ok' | 'error') => void };

const ToastCtx = createContext<Ctx>({ show: () => {} });

export function useToast(): Ctx {
  return useContext(ToastCtx);
}

export function ToastHost({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);

  const show = useCallback((text: string, tone: 'ok' | 'error' = 'ok') => {
    const id = Date.now() + Math.random();
    setItems((v) => [...v, { id, text, tone }]);
    setTimeout(() => setItems((v) => v.filter((t) => t.id !== id)), 4000);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-20 start-1/2 z-[60] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4 rtl:translate-x-1/2 md:bottom-6"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : undefined}
            className={cn(
              'pointer-events-auto flex items-center gap-2.5 rounded-[14px] px-4 py-3 text-[13.5px] font-semibold shadow-[var(--shadow-lift)]',
              'motion-safe:animate-[rise_.25s_var(--ease-out-soft)]',
              t.tone === 'error' ? 'bg-danger text-white' : 'bg-navy-900 text-white',
            )}
          >
            <Icon name={t.tone === 'error' ? 'alert' : 'check'} className="size-4 shrink-0" />
            <span className="min-w-0">{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
