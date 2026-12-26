import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-3 rounded-[22px] border border-dashed border-line bg-surface/50 px-6 py-14 text-center', className)}>
      {icon ? <div className="text-ink-muted/60" aria-hidden>{icon}</div> : null}
      <p className="text-lg font-bold text-navy-900">{title}</p>
      {body ? <p className="max-w-sm text-[15px] text-ink-muted">{body}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

/** Grey block used while content loads. Never animated for reduced motion. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-[12px] bg-surface-2', className)} aria-hidden />;
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[22px] border border-line bg-white">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
    </div>
  );
}

export function ErrorState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-[22px] border border-danger/25 bg-danger/5 px-6 py-12 text-center">
      <p className="text-lg font-bold text-navy-900">{title}</p>
      {body ? <p className="max-w-sm text-[15px] text-ink-muted">{body}</p> : null}
      {action}
    </div>
  );
}
