'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';

/**
 * Search box, dropdowns and a date range over a list.
 *
 * The state lives in the URL (the pages use nuqs), not here, so a filtered
 * list can be bookmarked, reloaded and sent to a colleague. This component
 * only draws the controls and reports changes.
 */

export type SelectFilter = {
  key: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
};

export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder,
  selects = [],
  dates,
  onReset,
  extra,
  className,
}: {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  selects?: SelectFilter[];
  dates?: {
    from: string;
    to: string;
    onFromChange: (v: string) => void;
    onToChange: (v: string) => void;
  };
  onReset?: () => void;
  extra?: ReactNode;
  className?: string;
}) {
  const t = useTranslations('admin.table');

  // The box keeps its own value between keystrokes so typing stays smooth,
  // and the URL is only rewritten once the person pauses. `draft` is null
  // while nothing has been typed, so the value shown follows the URL —
  // that is how a reset or a shared link updates the box without an effect
  // copying props into state.
  const [draft, setDraft] = useState<string | null>(null);
  const term = draft ?? search ?? '';

  useEffect(() => {
    if (!onSearchChange || draft === null || draft === (search ?? '')) return;
    const id = setTimeout(() => onSearchChange(draft), 350);
    return () => clearTimeout(id);
  }, [draft, search, onSearchChange]);

  const dirty =
    Boolean(search) ||
    selects.some((s) => s.value && s.value !== 'all') ||
    Boolean(dates?.from) ||
    Boolean(dates?.to);

  return (
    <div className={cn('mb-4 flex flex-wrap items-center gap-2', className)}>
      {onSearchChange ? (
        <div className="relative min-w-0 flex-1 basis-56">
          <span className="pointer-events-none absolute inset-y-0 start-3 grid place-items-center text-ink-muted">
            <Icon name="search" className="size-4" />
          </span>
          <input
            type="search"
            value={term}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={searchPlaceholder ?? t('search')}
            aria-label={searchPlaceholder ?? t('search')}
            className="h-10 w-full rounded-[12px] border border-line bg-white ps-9 pe-3 text-[13.5px] text-navy-900 placeholder:text-ink-muted/70 focus:border-navy-500 focus:outline-2 focus:outline-offset-2 focus:outline-gold-500"
          />
        </div>
      ) : null}

      {selects.map((s) => (
        <label key={s.key} className="shrink-0">
          <span className="sr-only">{s.label}</span>
          <select
            value={s.value || 'all'}
            onChange={(e) => s.onChange(e.target.value)}
            aria-label={s.label}
            className={cn(
              'h-10 appearance-none rounded-[12px] border bg-white ps-3 pe-9 text-[13.5px] font-medium text-navy-900',
              'bg-[length:14px] bg-no-repeat bg-[position:right_0.75rem_center] rtl:bg-[position:left_0.75rem_center]',
              "bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%2356648a' stroke-width='2'%3E%3Cpath d='M4 6l4 4 4-4'/%3E%3C/svg%3E\")]",
              'focus:border-navy-500 focus:outline-2 focus:outline-offset-2 focus:outline-gold-500',
              s.value && s.value !== 'all' ? 'border-navy-500 bg-surface' : 'border-line',
            )}
          >
            <option value="all">{s.label}</option>
            {s.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ))}

      {dates ? (
        <div className="flex shrink-0 items-center gap-1.5">
          <input
            type="date"
            value={dates.from}
            onChange={(e) => dates.onFromChange(e.target.value)}
            aria-label={t('from')}
            className="numeric h-10 rounded-[12px] border border-line bg-white px-2.5 text-[13px] text-navy-900 focus:border-navy-500 focus:outline-2 focus:outline-offset-2 focus:outline-gold-500"
          />
          <span className="text-ink-muted">–</span>
          <input
            type="date"
            value={dates.to}
            onChange={(e) => dates.onToChange(e.target.value)}
            aria-label={t('to')}
            className="numeric h-10 rounded-[12px] border border-line bg-white px-2.5 text-[13px] text-navy-900 focus:border-navy-500 focus:outline-2 focus:outline-offset-2 focus:outline-gold-500"
          />
        </div>
      ) : null}

      {extra}

      {dirty && onReset ? (
        <Button variant="ghost" size="sm" onClick={onReset} className="shrink-0">
          <Icon name="close" className="size-3.5" />
          {t('reset')}
        </Button>
      ) : null}
    </div>
  );
}
