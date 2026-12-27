'use client';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils/cn';

/**
 * One badge for every status in the system, so a colour always means the
 * same thing. The tones follow the rule in the brief: success is green,
 * pending is gold on navy (gold never sits as text on a light ground),
 * failure is red, work in progress is teal, and nothing-yet is muted.
 */

const TONES = {
  success: 'bg-success/15 text-[#0f7a3d]',
  danger: 'bg-danger/12 text-danger',
  progress: 'bg-teal/15 text-[#12686d]',
  pending: 'bg-navy-900 text-gold-500',
  neutral: 'bg-surface text-ink-muted',
} as const;

type Tone = keyof typeof TONES;

const STATUS_TONE: Record<string, Tone> = {
  // tags
  generated: 'neutral',
  printed: 'neutral',
  sold: 'progress',
  active: 'success',
  paused: 'pending',
  lost: 'danger',
  retired: 'neutral',
  // batches
  queued: 'pending',
  generating: 'progress',
  ready: 'success',
  sent_to_printer: 'progress',
  received: 'success',
  failed: 'danger',
  // orders
  pending_payment: 'pending',
  confirmed: 'pending',
  processing: 'progress',
  shipped: 'progress',
  delivered: 'success',
  cancelled: 'danger',
  returned: 'danger',
  refunded: 'neutral',
  // payments
  pending: 'pending',
  authorized: 'progress',
  paid: 'success',
  partially_refunded: 'neutral',
  voided: 'neutral',
  // publishing and requests
  draft: 'neutral',
  scheduled: 'pending',
  published: 'success',
  archived: 'neutral',
  new: 'pending',
  in_progress: 'progress',
  done: 'success',
  rejected: 'danger',
  approved: 'success',
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const t = useTranslations('admin.status');
  const tone = STATUS_TONE[status] ?? 'neutral';
  // A status the database adds later must still render, so fall back to
  // the raw value rather than throwing on a missing message.
  let label = status;
  try {
    label = t(status);
  } catch {
    /* unknown status: show it as it came */
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-bold',
        TONES[tone],
        className,
      )}
    >
      {label}
    </span>
  );
}

export function statusTone(status: string): Tone {
  return STATUS_TONE[status] ?? 'neutral';
}
