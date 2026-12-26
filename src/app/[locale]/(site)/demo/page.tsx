import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { DemoScan } from '@/features/scan/components/demo-scan';
import { getReasonsForType, getTagTypes } from '@/lib/data/catalogue';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'hero' });
  return {
    title: t('secondaryCta'),
    description: t('subtitle'),
    alternates: { canonical: `/${locale}/demo`, languages: { ar: '/ar/demo', en: '/en/demo' } },
  };
}

export default async function DemoPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const reasons = await getReasonsForType('car');
  const types = await getTagTypes();
  const car = types.find((t) => t.key === 'car');

  return (
    <div className="bg-surface/40 py-6">
      <DemoScan
        title={car?.scan_title ?? { ar: 'تواصل مع مالك السيارة', en: 'Contact the car owner' }}
        icon={car?.icon ?? 'car'}
        reasons={reasons.map((r) => ({ key: r.key, label: r.label, icon: r.icon }))}
      />
    </div>
  );
}
