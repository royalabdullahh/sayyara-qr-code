import Link from 'next/link';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Icon } from '@/components/ui/icon';
import { PlateDisplay } from '@/components/ui/plate-input';
import { formatDateTime, relativeTime } from '@/lib/utils/date';
import { getSettings } from '@/lib/data/catalogue';
import { requireAccount } from '@/features/account/auth/session';
import { getTag, listScans } from '@/features/account/tags/data';
import { TagSettingsForm } from '@/features/account/tags/tag-settings-form';

export default async function TagDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; code: string }>;
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { locale, code } = await params;
  const { cursor } = await searchParams;
  setRequestLocale(locale);

  const account = await requireAccount(locale);
  const lang = locale === 'en' ? 'en' : 'ar';
  const ar = lang === 'ar';

  const tag = await getTag(account.userId, code);
  // Not found and not yours are the same answer on purpose: a 404 here must
  // not confirm that a code exists.
  if (!tag) notFound();

  const [scans, settings] = await Promise.all([
    listScans(account.userId, tag.code, cursor),
    getSettings(),
  ]);

  const features = (settings.features ?? {}) as { calls?: boolean };
  const name = tag.asset?.nickname ?? (ar ? tag.typeName.ar : tag.typeName.en);

  return (
    <div className="space-y-7">
      <div>
        <Link
          href={`/${locale}/account/tags`}
          className="mb-3 inline-flex h-11 items-center gap-1.5 text-[14px] font-semibold text-navy-600 hover:underline"
        >
          <Icon name="back" className="flip-rtl size-4" />
          {ar ? 'ملصقاتي' : 'My tags'}
        </Link>

        <div className="flex items-start gap-3.5">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-[16px] bg-navy-900 text-gold-500">
            <Icon name={tag.icon} className="size-7" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-extrabold text-navy-900">{name}</h1>
            <p className="numeric mt-0.5 text-[14px] text-ink-muted" dir="ltr">
              {tag.code}
            </p>
          </div>
        </div>
      </div>

      {tag.asset ? (
        <section className="rounded-[20px] border border-line bg-white p-5">
          <h2 className="mb-3 text-[13px] font-bold uppercase tracking-wide text-ink-muted">
            {ar ? 'التفاصيل' : 'Details'}
          </h2>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {([
              [ar ? 'الماركة' : 'Make', tag.asset.make],
              [ar ? 'الموديل' : 'Model', tag.asset.model],
              [ar ? 'اللون' : 'Colour', tag.asset.colour],
              [ar ? 'تفاصيل' : 'Notes', tag.asset.details],
            ] as const)
              .filter(([, v]) => Boolean(v))
              .map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[13px] text-ink-muted">{label}</dt>
                  <dd className="font-semibold text-navy-900">{value}</dd>
                </div>
              ))}
          </dl>

          {tag.asset.plateDigits ? (
            <div className="mt-4">
              <p className="mb-2 text-[13px] text-ink-muted">{ar ? 'اللوحة' : 'Plate'}</p>
              <PlateDisplay
                digits={tag.asset.plateDigits}
                lettersLatin={tag.asset.plateLettersEn ?? ''}
              />
            </div>
          ) : null}
        </section>
      ) : (
        <p className="rounded-[18px] border border-gold-600/40 bg-gold-100 p-4 text-[15px] text-navy-800">
          {ar
            ? 'لم تُضف سيارة أو غرضًا لهذا الملصق بعد.'
            : 'No vehicle or item is attached to this tag yet.'}
        </p>
      )}

      <section>
        <h2 className="mb-3 text-lg font-extrabold text-navy-900">
          {ar ? 'الإعدادات' : 'Settings'}
        </h2>
        <TagSettingsForm
          tag={tag}
          locale={locale}
          callsEnabled={features.calls === true}
        />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-extrabold text-navy-900">
          {ar ? 'سجل المسح' : 'Scan history'}
        </h2>

        {scans.rows.length === 0 ? (
          <p className="rounded-[18px] border border-line bg-surface/60 p-5 text-[15px] text-ink-muted">
            {ar ? 'لم يمسح أحد هذا الملصق بعد.' : 'Nobody has scanned this tag yet.'}
          </p>
        ) : (
          <>
            <ul className="divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-white">
              {scans.rows.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0">
                    <p className="font-semibold text-navy-900">
                      {formatDateTime(s.createdAt, lang)}
                    </p>
                    <p className="mt-0.5 text-[13px] text-ink-muted">
                      {[s.city, s.country].filter(Boolean).join(', ') ||
                        (ar ? 'موقع غير معروف' : 'Location unknown')}
                    </p>
                  </div>
                  <span className="shrink-0 text-[13px] text-ink-muted">
                    {relativeTime(s.createdAt, lang)}
                  </span>
                </li>
              ))}
            </ul>

            {scans.nextCursor ? (
              <Link
                href={`/${locale}/account/tags/${tag.code}?cursor=${encodeURIComponent(scans.nextCursor)}`}
                className="mt-3 flex h-12 items-center justify-center rounded-[14px] border border-line bg-white font-semibold text-navy-800 hover:bg-surface"
              >
                {ar ? 'عرض المزيد' : 'Show more'}
              </Link>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
