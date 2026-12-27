import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

/**
 * The title block every admin page opens with. Denser than the marketing
 * site: 24px rather than 40, and the actions sit on the same line from sm up.
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-5 flex flex-wrap items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <h1 className="text-[22px] font-extrabold leading-tight text-navy-900 md:text-[26px]">
          {title}
        </h1>
        {subtitle ? <p className="mt-1 text-[13.5px] text-ink-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/** A labelled figure. Used on the overview and at the top of detail pages. */
export function StatTile({
  label,
  value,
  hint,
  tone = 'default',
  icon,
}: {
  label: string;
  value: string;
  hint?: ReactNode;
  tone?: 'default' | 'danger' | 'success' | 'teal';
  icon?: ReactNode;
}) {
  return (
    <div
      className={cn(
        'rounded-[16px] border bg-white p-4',
        tone === 'danger'
          ? 'border-danger/30 bg-danger/[0.04]'
          : tone === 'success'
            ? 'border-success/30 bg-success/[0.04]'
            : tone === 'teal'
              ? 'border-teal/30 bg-teal/[0.04]'
              : 'border-line',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] font-semibold text-ink-muted">{label}</p>
        {icon ? <span className="shrink-0 text-ink-muted/70">{icon}</span> : null}
      </div>
      <p className="numeric mt-1.5 text-[26px] font-extrabold leading-none text-navy-900">{value}</p>
      {hint ? <div className="mt-1.5 text-[12px] text-ink-muted">{hint}</div> : null}
    </div>
  );
}
