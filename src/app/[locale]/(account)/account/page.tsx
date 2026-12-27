import Link from 'next/link';
import { setRequestLocale } from 'next-intl/server';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import { relativeTime } from '@/lib/utils/date';
import { requireAccount } from '@/features/account/auth/session';
import { listTags } from '@/features/account/tags/data';
import { listConversations } from '@/features/account/alerts/data';
import { TagCard } from '@/features/account/components/tag-card';

const COPY = {
  ar: {
    hello: (n: string | null) => (n ? `أهلًا ${n}` : 'أهلًا بك'),
    noTags: 'لا يوجد ملصق مُفعّل بعد',
    noTagsLede: 'فعّل ملصقك الأول وستكون جاهزًا خلال دقيقة.',
    activate: 'تفعيل ملصق',
    myTags: 'ملصقاتي',
    seeAll: 'عرض الكل',
    alerts: 'آخر التنبيهات',
    noAlerts: 'لا توجد تنبيهات. هذا خبر جيد.',
    shop: 'تصفّح المتجر',
    nextStep: 'خطوة ناقصة',
    addAsset: 'أضف سيارة أو غرضًا لهذا الملصق',
  },
  en: {
    hello: (n: string | null) => (n ? `Hello ${n}` : 'Welcome'),
    noTags: 'No tag activated yet',
    noTagsLede: 'Activate your first tag and you are ready in a minute.',
    activate: 'Activate a tag',
    myTags: 'My tags',
    seeAll: 'See all',
    alerts: 'Latest alerts',
    noAlerts: 'No alerts. That is good news.',
    shop: 'Browse the shop',
    nextStep: 'Something is missing',
    addAsset: 'Add a vehicle or item to this tag',
  },
};

export default async function AccountHome({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const account = await requireAccount(locale);
  const lang = locale === 'en' ? 'en' : 'ar';
  const t = COPY[lang];

  const [tags, alerts] = await Promise.all([
    listTags(account.userId),
    listConversations(account.userId, undefined, 5),
  ]);

  const active = tags.filter((x) => x.status !== 'retired');
  // A tag with no asset cannot show a stranger anything useful, so it is the
  // one piece of unfinished setup worth interrupting someone about.
  const needsAsset = active.filter((x) => !x.asset && x.status === 'active');

  return (
    <div className="space-y-7">
      {/* A greeting band, so the portal opens with something warm rather
          than a bare heading on a white page. */}
      <div className="relative overflow-hidden rounded-[22px] bg-navy-900 p-6 md:p-7">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(22rem 14rem at 85% -30%, rgb(245 212 88 / .20), transparent 62%),' +
              'radial-gradient(18rem 12rem at 0% 130%, rgb(29 156 156 / .26), transparent 65%)',
          }}
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white md:text-[30px]">
              {t.hello(account.name?.split(' ')[0] ?? null)}
            </h1>
            {active.length > 0 ? (
              <p className="mt-1.5 text-[15px] text-white/70">
                <span className="numeric font-bold text-gold-500">{active.length}</span>{' '}
                {lang === 'ar'
                  ? active.length === 1
                    ? 'ملصق يعمل'
                    : 'ملصقات تعمل'
                  : active.length === 1
                    ? 'tag working'
                    : 'tags working'}
              </p>
            ) : null}
          </div>

          <Link
            href={`/${locale}/account/activate`}
            className="flex h-11 items-center gap-2 rounded-full bg-gold-500 px-5 text-[14px] font-bold text-navy-900 transition-colors hover:bg-gold-600"
          >
            <Icon name="qr" className="size-4" />
            {t.activate}
          </Link>
        </div>
      </div>

      {needsAsset.length > 0 ? (
        <div className="rounded-[20px] border border-gold-600/40 bg-gold-100 p-4">
          <p className="flex items-center gap-2 text-[13px] font-bold text-navy-900">
            <Icon name="alert" className="size-4" />
            {t.nextStep}
          </p>
          <p className="mt-1.5 text-[15px] text-navy-800">{t.addAsset}</p>
          <div className="mt-3">
            <Button asChild size="sm">
              <Link href={`/${locale}/account/tags/${needsAsset[0]!.code}`}>
                {needsAsset[0]!.code}
              </Link>
            </Button>
          </div>
        </div>
      ) : null}

      {active.length === 0 ? (
        <div className="rounded-[22px] border border-line bg-white p-8 text-center shadow-soft">
          <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-surface text-navy-600">
            <Icon name="qr" className="size-7" />
          </span>
          <h2 className="text-lg font-extrabold text-navy-900">{t.noTags}</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-[15px] leading-relaxed text-ink-muted">
            {t.noTagsLede}
          </p>
          <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href={`/${locale}/account/activate`}>{t.activate}</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href={`/${locale}/shop`}>{t.shop}</Link>
            </Button>
          </div>
        </div>
      ) : (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-navy-900">{t.myTags}</h2>
            <Link
              href={`/${locale}/account/tags`}
              className="flex h-11 items-center text-[14px] font-semibold text-navy-600 underline-offset-4 hover:underline"
            >
              {t.seeAll}
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {active.slice(0, 4).map((tag) => (
              <TagCard key={tag.id} tag={tag} locale={lang} />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-navy-900">{t.alerts}</h2>
          {alerts.rows.length > 0 ? (
            <Link
              href={`/${locale}/account/alerts`}
              className="flex h-11 items-center text-[14px] font-semibold text-navy-600 underline-offset-4 hover:underline"
            >
              {t.seeAll}
            </Link>
          ) : null}
        </div>

        {alerts.rows.length === 0 ? (
          <p className="rounded-[18px] border border-line bg-surface/60 p-5 text-[15px] text-ink-muted">
            {t.noAlerts}
          </p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-white">
            {alerts.rows.map((a) => (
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
        )}
      </section>
    </div>
  );
}
