'use client';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';

/**
 * The one table every admin list uses.
 *
 * Desktop gets a real <table> so a screen reader announces the columns.
 * Under md the same rows render as cards, because eight columns on a 390px
 * screen is a horizontal scrollbar nobody uses. Both come from the same
 * column definitions, so a column added once appears in both.
 */

export type Column<T> = {
  key: string;
  header: string;
  /** What to draw in the cell. */
  cell: (row: T) => ReactNode;
  /** Sort key sent to the server. Omit for a column that cannot be sorted. */
  sort?: string;
  /** Hide this column on the card layout — used for repetition. */
  cardHidden?: boolean;
  /** Show as the card's heading rather than a labelled field. */
  cardTitle?: boolean;
  className?: string;
  align?: 'start' | 'end';
};

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  onRowClick,
  sort,
  onSortChange,
  empty,
  loading,
  className,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  sort?: { by: string; dir: 'asc' | 'desc' };
  onSortChange?: (by: string) => void;
  empty?: ReactNode;
  loading?: boolean;
  className?: string;
}) {
  const t = useTranslations('admin.table');

  if (!loading && rows.length === 0) {
    return <>{empty ?? <TableEmpty />}</>;
  }

  const titleCol = columns.find((c) => c.cardTitle) ?? columns[0];

  return (
    <div className={cn('relative', className)} aria-busy={loading || undefined}>
      {loading ? (
        <div className="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full w-1/3 animate-[shimmer_1.2s_linear_infinite] bg-gold-500" />
        </div>
      ) : null}

      {/* Desktop */}
      <div className="hidden overflow-hidden rounded-[16px] border border-line bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13.5px]">
            <thead>
              <tr className="border-b border-line bg-surface/60">
                {columns.map((c) => {
                  const active = sort?.by === c.sort;
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      aria-sort={active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                      className={cn(
                        'whitespace-nowrap px-3.5 py-2.5 text-[11.5px] font-bold uppercase tracking-wide text-ink-muted',
                        c.align === 'end' ? 'text-end' : 'text-start',
                      )}
                    >
                      {c.sort && onSortChange ? (
                        <button
                          type="button"
                          onClick={() => onSortChange(c.sort!)}
                          className="inline-flex items-center gap-1 rounded hover:text-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                        >
                          {c.header}
                          <span aria-hidden className={cn('text-[9px]', active ? 'text-navy-900' : 'text-ink-muted/40')}>
                            {active ? (sort!.dir === 'asc' ? '▲' : '▼') : '▾'}
                          </span>
                        </button>
                      ) : (
                        c.header
                      )}
                    </th>
                  );
                })}
                {onRowClick ? <th scope="col" className="w-10" aria-label={t('details')} /> : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'border-b border-line/70 last:border-0',
                    onRowClick && 'cursor-pointer transition-colors hover:bg-surface/50',
                  )}
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={cn(
                        'px-3.5 py-2.5 align-middle text-navy-900',
                        c.align === 'end' ? 'text-end' : 'text-start',
                        c.className,
                      )}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                  {onRowClick ? (
                    <td className="px-2 text-ink-muted/50">
                      <Icon name="back" className="size-4 rotate-180 flip-rtl" />
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Phone: the same rows as cards */}
      <ul className="space-y-2.5 md:hidden">
        {rows.map((row) => {
          const body = (
            <>
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0 font-bold text-navy-900">{titleCol?.cell(row)}</div>
                {onRowClick ? (
                  <Icon name="back" className="mt-0.5 size-4 shrink-0 rotate-180 text-ink-muted/50 flip-rtl" />
                ) : null}
              </div>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                {columns
                  .filter((c) => c !== titleCol && !c.cardHidden)
                  .map((c) => (
                    <div key={c.key} className="min-w-0">
                      <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-ink-muted">
                        {c.header}
                      </dt>
                      <dd className="truncate text-[13px] text-navy-900">{c.cell(row)}</dd>
                    </div>
                  ))}
              </dl>
            </>
          );

          return (
            <li key={rowKey(row)}>
              {onRowClick ? (
                <button
                  type="button"
                  onClick={() => onRowClick(row)}
                  className="w-full rounded-[16px] border border-line bg-white p-3.5 text-start transition-colors hover:bg-surface/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                >
                  {body}
                </button>
              ) : (
                <div className="rounded-[16px] border border-line bg-white p-3.5">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function TableEmpty({ title, body }: { title?: string; body?: string }) {
  return <TableEmptyInner title={title} body={body} />;
}

function TableEmptyInner({ title, body }: { title?: string; body?: string }) {
  const t = useTranslations('admin.table');
  return (
    <div className="flex flex-col items-center gap-2 rounded-[16px] border border-dashed border-line bg-surface/40 px-6 py-12 text-center">
      <Icon name="search" className="size-6 text-ink-muted/50" />
      <p className="text-[15px] font-bold text-navy-900">{title ?? t('empty')}</p>
      {body ? <p className="max-w-sm text-[13px] text-ink-muted">{body}</p> : null}
    </div>
  );
}
