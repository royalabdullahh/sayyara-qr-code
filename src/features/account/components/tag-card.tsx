import Link from 'next/link';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';
import { relativeTime } from '@/lib/utils/date';
import type { OwnedTag } from '../tags/data';

/**
 * One tag, as a card. Used on the portal home and the tag list.
 *
 * The status is the loudest thing on it, because "is my tag working" is the
 * only question most people open this screen to answer.
 */

const STATUS: Record<
  OwnedTag['status'],
  { ar: string; en: string; tone: string; dot: string }
> = {
  active: { ar: 'يعمل', en: 'Working', tone: 'bg-success/15 text-[#0f7a3d]', dot: 'bg-success' },
  paused: { ar: 'موقوف مؤقتًا', en: 'Paused', tone: 'bg-teal/15 text-teal', dot: 'bg-teal' },
  lost: { ar: 'مفقود', en: 'Lost', tone: 'bg-danger/10 text-danger', dot: 'bg-danger' },
  retired: { ar: 'متقاعد', en: 'Retired', tone: 'bg-surface text-ink-muted', dot: 'bg-ink-muted' },
  generated: { ar: 'غير مُفعّل', en: 'Not activated', tone: 'bg-gold-100 text-navy-800', dot: 'bg-gold-600' },
  printed: { ar: 'غير مُفعّل', en: 'Not activated', tone: 'bg-gold-100 text-navy-800', dot: 'bg-gold-600' },
  sold: { ar: 'غير مُفعّل', en: 'Not activated', tone: 'bg-gold-100 text-navy-800', dot: 'bg-gold-600' },
};

export function TagCard({
  tag,
  locale,
}: {
  tag: OwnedTag;
  locale: 'ar' | 'en';
}) {
  const ar = locale === 'ar';
  const status = STATUS[tag.status];
  const name = tag.asset?.nickname ?? (ar ? tag.typeName.ar : tag.typeName.en);

  const subtitle = [tag.asset?.make, tag.asset?.model, tag.asset?.colour]
    .filter(Boolean)
    .join(' · ');

  return (
    <Link
      href={`/${locale}/account/tags/${tag.code}`}
      className={cn(
        'group block rounded-[20px] border border-line bg-white p-4 transition-all duration-150',
        'hover:border-line-strong hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500',
      )}
    >
      <div className="flex items-start gap-3.5">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-navy-900 text-gold-500">
          <Icon name={tag.icon} className="size-6" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-bold text-navy-900">{name}</p>
              {subtitle ? (
                <p className="mt-0.5 truncate text-[13px] text-ink-muted">{subtitle}</p>
              ) : null}
            </div>
            <span
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold',
                status.tone,
              )}
            >
              <span aria-hidden className={cn('size-1.5 rounded-full', status.dot)} />
              {ar ? status.ar : status.en}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-4 text-[13px] text-ink-muted">
            <span className="numeric" dir="ltr">
              {tag.code}
            </span>
            {tag.scanCount > 0 ? (
              <span className="flex items-center gap-1">
                <Icon name="search" className="size-3.5" />
                <span className="numeric">{tag.scanCount}</span>
              </span>
            ) : null}
            {tag.lastScannedAt ? (
              <span className="truncate">{relativeTime(tag.lastScannedAt, locale)}</span>
            ) : null}
          </div>
        </div>
      </div>
    </Link>
  );
}
