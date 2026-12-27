'use client';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';

/**
 * Cursor paging, not page numbers.
 *
 * The database functions take the last row's (created_at, id) and return
 * the next slice, so there is no COUNT over the whole table and page 400
 * costs the same as page 2. The trade is that you can step forward and
 * back through the stack of cursors, but not jump to page 37 — which no
 * one does on an operational list anyway.
 */
export function CursorPager({
  hasNext,
  hasPrev,
  onNext,
  onPrev,
  count,
  perPage,
  onPerPage,
  loading,
}: {
  hasNext: boolean;
  hasPrev: boolean;
  onNext: () => void;
  onPrev: () => void;
  count: number;
  perPage?: number;
  onPerPage?: (n: number) => void;
  loading?: boolean;
}) {
  const t = useTranslations('admin.table');

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
      <p className="numeric text-[12.5px] text-ink-muted">{t('rows', { n: count })}</p>

      <div className="flex items-center gap-2">
        {onPerPage ? (
          <label className="flex items-center gap-1.5 text-[12.5px] text-ink-muted">
            <span className="hidden sm:inline">{t('perPage')}</span>
            <select
              value={perPage}
              onChange={(e) => onPerPage(Number(e.target.value))}
              className="numeric h-9 rounded-[10px] border border-line bg-white px-2 text-[13px] text-navy-900 focus:outline-2 focus:outline-offset-2 focus:outline-gold-500"
            >
              {[25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <Button variant="outline" size="sm" onClick={onPrev} disabled={!hasPrev || loading}>
          <Icon name="back" className="size-4 flip-rtl" />
          <span className="hidden sm:inline">{t('prev')}</span>
        </Button>
        <Button variant="outline" size="sm" onClick={onNext} disabled={!hasNext || loading}>
          <span className="hidden sm:inline">{t('next')}</span>
          <Icon name="back" className="size-4 rotate-180 flip-rtl" />
        </Button>
      </div>
    </div>
  );
}
