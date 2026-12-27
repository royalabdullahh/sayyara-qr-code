'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';

/**
 * The side panel a row opens into.
 *
 * It slides from the end edge, which is the left in Arabic and the right
 * in English — hence `end-0` and a translate that follows the direction.
 * Escape closes it, focus moves inside on open and the background is inert
 * to a screen reader while it is up.
 */
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  footer,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  const t = useTranslations('admin.table');
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    // Move focus in, so the keyboard is not left behind on the table.
    panel.current?.focus();
    // Stop the page behind from scrolling under the panel.
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label={t('close')}
        onClick={onClose}
        className="absolute inset-0 bg-navy-950/45 backdrop-blur-[2px]"
      />
      <div
        ref={panel}
        tabIndex={-1}
        className={cn(
          'absolute inset-y-0 end-0 flex w-full flex-col bg-page shadow-[var(--shadow-float)] outline-none',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-lg',
        )}
      >
        <div className="flex shrink-0 items-start gap-3 border-b border-line bg-white px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[17px] font-extrabold text-navy-900">{title}</h2>
            {subtitle ? <div className="mt-0.5 text-[13px] text-ink-muted">{subtitle}</div> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="-me-1 grid size-10 shrink-0 place-items-center rounded-[10px] text-ink-muted hover:bg-surface hover:text-navy-900"
          >
            <Icon name="close" className="size-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>

        {footer ? (
          <div className="shrink-0 border-t border-line bg-white px-5 py-3.5">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}

/** A labelled line inside a drawer. */
export function DrawerField({
  label,
  children,
  numeric,
}: {
  label: string;
  children: ReactNode;
  numeric?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line/70 py-2.5 last:border-0">
      <dt className="shrink-0 text-[12.5px] font-semibold text-ink-muted">{label}</dt>
      <dd className={cn('min-w-0 text-end text-[13.5px] font-medium text-navy-900', numeric && 'numeric')}>
        {children}
      </dd>
    </div>
  );
}
