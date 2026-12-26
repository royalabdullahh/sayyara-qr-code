import type { Metadata } from 'next';
import { setRequestLocale, getTranslations, getLocale } from 'next-intl/server';
import { PageShell } from '@/components/layout/page-shell';
import { BulkForm } from '@/features/forms/components/bulk-form';
import { getTagTypes } from '@/lib/data/catalogue';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'bulk' });
  return {
    title: t('partnerCta'),
    description: t('subtitle'),
    alternates: { canonical: `/${locale}/partners`, languages: { ar: '/ar/partners', en: '/en/partners' } },
  };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = (await getLocale()) as 'ar' | 'en';
  const t = await getTranslations('bulk');
  const tagTypes = await getTagTypes();

  return (
    <PageShell title={t('partnerCta')} lede={t('subtitle')}>
      <BulkForm kind="partner" locale={l} tagTypes={tagTypes.map((x) => ({ key: x.key, name: x.name }))} />
    </PageShell>
  );
}
