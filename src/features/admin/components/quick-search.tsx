'use client';
import { useEffect, useRef, useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';
import { quickSearch, type QuickHit } from '../actions/search';

/**
 * One box for an order number, a tag code or a phone number.
 *
 * The staff member should not have to decide which list to open first, so
 * the search asks all three and labels what came back. Typing is debounced
 * because every keystroke is a database round trip.
 */
export function QuickSearch({ locale, className }: { locale: string; className?: string }) {
  const t = useTranslations('admin.shell');
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<QuickHit[]>([]);
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);

  const term = q.trim();

  useEffect(() => {
    if (term.length < 2) return;
    const id = setTimeout(() => {
      start(async () => {
        const res = await quickSearch({ q: term });
        if (res.ok) setHits(res.data);
      });
    }, 250);
    return () => clearTimeout(id);
  }, [term]);

  // Results belong to the term that fetched them; a shorter term has none.
  const shown = term.length < 2 ? [] : hits;

  // Close when the focus or the pointer leaves the box.
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  return (
    <div ref={box} className={cn('relative', className)}>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 start-3 grid place-items-center text-ink-muted">
          <Icon name="search" className="size-4" />
        </span>
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          placeholder={t('search')}
          aria-label={t('searchHint')}
          className={cn(
            'h-10 w-full rounded-full border border-line bg-white ps-9 pe-3 text-[13.5px] text-navy-900',
            'placeholder:text-ink-muted/70',
            'focus:border-navy-500 focus:outline-2 focus:outline-offset-2 focus:outline-gold-500',
          )}
        />
      </div>

      {open && term.length >= 2 ? (
        <div
          role="listbox"
          aria-label={t('results')}
          className="absolute top-full z-50 mt-2 w-full overflow-hidden rounded-[16px] border border-line bg-white shadow-[var(--shadow-lift)]"
        >
          {pending && shown.length === 0 ? (
            <p className="px-4 py-3 text-[13px] text-ink-muted">…</p>
          ) : shown.length === 0 ? (
            <p className="px-4 py-3 text-[13px] text-ink-muted">{t('noResults')}</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {shown.map((h) => (
                <li key={`${h.kind}:${h.id}`}>
                  <a
                    href={`/${locale}/admin${h.href}`}
                    className="flex items-center gap-3 px-4 py-2.5 text-[13.5px] hover:bg-surface focus-visible:bg-surface focus-visible:outline-none"
                  >
                    <Icon name={h.icon} className="size-4 shrink-0 text-navy-500" />
                    <span className="min-w-0 flex-1">
                      <span className="numeric block truncate font-semibold text-navy-900">{h.title}</span>
                      {h.subtitle ? (
                        <span className="block truncate text-[12px] text-ink-muted">{h.subtitle}</span>
                      ) : null}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
