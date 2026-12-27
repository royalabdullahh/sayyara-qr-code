import Link from 'next/link';
import { setRequestLocale } from 'next-intl/server';
import { Icon } from '@/components/ui/icon';
import { relativeTime } from '@/lib/utils/date';
import { requireAccount } from '@/features/account/auth/session';
import { listConversations } from '@/features/account/alerts/data';

export default async function AlertsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { locale } = await params;
  const { cursor } = await searchParams;
  setRequestLocale(locale);

  const account = await requireAccount(locale);
  const lang = locale === 'en' ? 'en' : 'ar';
  const { rows, nextCursor } = await listConversations(account.userId, cursor);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-navy-900">
        {lang === 'ar' ? 'التنبيهات' : 'Alerts'}
      </h1>

      {rows.length === 0 ? (
        <div className="rounded-[22px] border border-line bg-white p-8 text-center">
          <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-surface text-navy-600">
            <Icon name="bell" className="size-7" />
          </span>
          <p className="text-[15px] text-ink-muted">
            {lang === 'ar'
              ? 'لا توجد تنبيهات. هذا خبر جيد.'
              : 'No alerts. That is good news.'}
          </p>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-white">
            {rows.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/${locale}/account/alerts/${a.id}`}
                  className="flex items-center gap-3 p-4 transition-colors hover:bg-surface/60"
                >
                  <span
                    className={
                      a.isEmergency
                        ? 'flex size-10 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger'
                        : 'flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-navy-700'
                    }
                  >
                    <Icon name={a.isEmergency ? 'siren' : a.reasonIcon} className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-bold text-navy-900">
                        {lang === 'ar' ? a.reasonLabel.ar : a.reasonLabel.en}
                      </span>
                      {a.unread ? (
                        <span
                          aria-label={lang === 'ar' ? 'جديد' : 'new'}
                          className="size-2 shrink-0 rounded-full bg-gold-500"
                        />
                      ) : null}
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-ink-muted">
                      {a.assetNickname ?? a.tagCode} · {relativeTime(a.lastMessageAt, lang)}
                    </span>
                  </span>
                  <Icon name="back" className="flip-rtl size-4 shrink-0 text-ink-muted" />
                </Link>
              </li>
            ))}
          </ul>

          {nextCursor ? (
            <Link
              href={`/${locale}/account/alerts?cursor=${encodeURIComponent(nextCursor)}`}
              className="flex h-12 items-center justify-center rounded-[14px] border border-line bg-white font-semibold text-navy-800 hover:bg-surface"
            >
              {lang === 'ar' ? 'عرض المزيد' : 'Show more'}
            </Link>
          ) : null}
        </>
      )}
    </div>
  );
}
