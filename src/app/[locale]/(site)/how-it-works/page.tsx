import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight } from 'lucide-react';
import { HowItWorks } from '@/features/home/components/how-it-works';
import { PrivacyBlock } from '@/features/home/components/privacy';
import { Situations } from '@/features/home/components/situations';
import { Button } from '@/components/ui/button';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'how' });
  return {
    title: t('title'),
    description: t('subtitle'),
    alternates: {
      canonical: `/${locale}/how-it-works`,
      languages: { ar: '/ar/how-it-works', en: '/en/how-it-works' },
    },
  };
}

export default async function HowItWorksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('hero');

  return (
    <>
      <HowItWorks />
      <Situations />
      <PrivacyBlock />
      <div className="container-site pb-20 text-center">
        <Button asChild size="lg">
          <Link href="/demo">
            <span>{t('secondaryCta')}</span>
            <ArrowRight className="flip-rtl size-5" aria-hidden />
          </Link>
        </Button>
      </div>
    </>
  );
}
