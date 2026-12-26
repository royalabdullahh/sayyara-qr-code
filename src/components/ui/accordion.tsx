'use client';
import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export type AccordionItem = { id: string; question: ReactNode; answer: ReactNode };

/**
 * Built on <button> + aria-expanded rather than <details>, so the open
 * and close transition can be animated and only one item stays open.
 */
export function Accordion({ items, className }: { items: AccordionItem[]; className?: string }) {
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className={cn(
        'divide-y divide-line/70 overflow-hidden rounded-[24px] border border-line/80 bg-white/80 backdrop-blur-sm',
        'shadow-[var(--shadow-soft)]',
        className,
      )}>
      {items.map((item) => {
        const isOpen = open === item.id;
        return (
          <div key={item.id}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`panel-${item.id}`}
                onClick={() => setOpen(isOpen ? null : item.id)}
                className={cn(
                  'flex w-full items-center justify-between gap-4 px-5 py-5 text-start md:px-6',
                  'text-[15px] font-semibold text-navy-900 transition-colors hover:bg-surface/70',
                  isOpen && 'bg-surface/50',
                )}
              >
                <span>{item.question}</span>
                <ChevronDown
                  aria-hidden
                  className={cn(
                    'size-5 shrink-0 text-ink-muted transition-transform duration-300',
                    isOpen && 'rotate-180',
                  )}
                />
              </button>
            </h3>
            <div
              id={`panel-${item.id}`}
              role="region"
              hidden={!isOpen}
              className="px-5 pb-5 text-[15px] leading-relaxed text-ink-muted md:px-6"
            >
              {item.answer}
            </div>
          </div>
        );
      })}
    </div>
  );
}
