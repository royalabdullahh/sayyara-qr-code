import type { Metadata } from 'next';
import { setRequestLocale, getTranslations, getLocale } from 'next-intl/server';
import { PageShell } from '@/components/layout/page-shell';
import { TrackForm } from '@/features/checkout/components/track-form';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'track' });
  return {
    title: t('title'),
    description: t('subtitle'),
    alternates: { canonical: `/${locale}/track`, languages: { ar: '/ar/track', en: '/en/track' } },
  };
}

export default async function TrackPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = (await getLocale()) as 'ar' | 'en';
  const t = await getTranslations('track');
  return (
    <PageShell
      eyebrow={l === 'ar' ? 'طلبك' : 'Your order'}
      title={t('title')} lede={t('subtitle')}>
      <TrackForm />
    </PageShell>
  );
}
