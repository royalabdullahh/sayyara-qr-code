import { cn } from '@/lib/utils/cn';
import type { ComponentProps } from 'react';

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'rounded-[22px] border border-line bg-white',
        'shadow-[0_6px_24px_-8px_rgb(12_27_47_/_0.12)]',
        className,
      )}
      {...props}
    />
  );
}

export function CardBody({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('p-5 md:p-6', className)} {...props} />;
}

export function CardTitle({ className, ...props }: ComponentProps<'h3'>) {
  return <h3 className={cn('text-lg font-bold text-navy-900', className)} {...props} />;
}

export function CardText({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('text-[15px] leading-relaxed text-ink-muted', className)} {...props} />;
}

/** A soft panel used for the trust strip and "why us" tiles. */
export function SoftCard({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('rounded-[18px] border border-line/70 bg-surface p-5 text-center', className)}
      {...props}
    />
  );
}
