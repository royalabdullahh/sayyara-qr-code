import { getTranslations, getLocale } from 'next-intl/server';
import { BellRing, QrCode, ScanLine, TrendingUp } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/section';

/** Sample figures, clearly labelled as a preview of the owner dashboard. */
const STATS = [
  { key: 'stat1', value: 128, Icon: ScanLine },
  { key: 'stat2', value: 9, Icon: BellRing },
  { key: 'stat3', value: 3, Icon: QrCode },
] as const;

export async function DashboardPreview() {
  const t = await getTranslations('dashboard');
  const locale = (await getLocale()) as 'ar' | 'en';
  const nf = new Intl.NumberFormat(locale === 'ar' ? 'ar-SA-u-nu-latn' : 'en');

  return (
    <Section id="dashboard" tone="surface">
      <SectionHeader
        eyebrow={locale === 'ar' ? 'لوحة التحكم' : 'Dashboard'}
        title={t('title')}
        subtitle={t('subtitle')}
      />

      <div className="mx-auto max-w-4xl overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_18px_48px_-12px_rgb(12_27_47_/_0.14)]">
        <div className="flex items-center gap-1.5 border-b border-line bg-surface/60 px-4 py-3">
          <span className="size-2.5 rounded-full bg-danger/40" aria-hidden />
          <span className="size-2.5 rounded-full bg-gold-500/60" aria-hidden />
          <span className="size-2.5 rounded-full bg-success/40" aria-hidden />
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-3 md:p-7">
          {STATS.map(({ key, value, Icon }) => (
            <div key={key} className="rounded-[18px] border border-line bg-surface/50 p-5">
              <div className="flex items-center justify-between">
                <Icon className="size-5 text-navy-600" aria-hidden />
                <TrendingUp className="size-4 text-success" aria-hidden />
              </div>
              <p className="numeric mt-3 text-[30px] font-extrabold leading-none text-navy-900">
                {nf.format(value)}
              </p>
              <p className="mt-1.5 text-[13px] font-semibold text-ink-muted">{t(key)}</p>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
