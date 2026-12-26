'use client';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';
import type { I18nText } from '@/lib/supabase/types';

export type Reason = { key: string; label: I18nText; icon: string };

/**
 * The buttons a scanner taps. Shared by the real scan page and the
 * homepage demo, so what people try on the homepage is literally the
 * product, not a mock-up of it.
 */
export function ReasonGrid({
  reasons,
  locale,
  onPick,
  selected,
  disabled,
  compact,
  className,
}: {
  reasons: Reason[];
  locale: 'ar' | 'en';
  onPick: (key: string) => void;
  selected?: string | null;
  disabled?: boolean;
  /** Tighter layout, for the phone frame in the homepage demo. */
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn('grid gap-2', compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3', className)}
    >
      {reasons.map((r) => {
        const isOn = selected === r.key;
        return (
          <button
            key={r.key}
            type="button"
            disabled={disabled}
            onClick={() => onPick(r.key)}
            aria-pressed={isOn}
            className={cn(
              'flex items-center gap-2.5 rounded-[14px] border p-3 text-start transition-all duration-150',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500',
              compact ? 'text-[12px]' : 'text-[14px]',
              isOn
                ? 'border-navy-900 bg-navy-900 text-white'
                : 'border-line bg-white text-navy-900 hover:border-navy-500 hover:bg-surface',
              disabled && 'cursor-not-allowed opacity-50',
            )}
          >
            <Icon
              name={r.icon}
              className={cn(compact ? 'size-4' : 'size-5', 'shrink-0')}
              strokeWidth={2.2}
            />
            <span className="font-semibold leading-tight">{r.label[locale]}</span>
          </button>
        );
      })}
    </div>
  );
}
