import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight } from 'lucide-react';
import { HowItWorks } from '@/features/home/components/how-it-works';
import { PrivacyBlock } from '@/features/home/components/privacy';
import { Situations } from '@/features/home/components/situations';
import { Button } from '@/components/ui/button';
import { Section } from '@/components/ui/section';
import { Reveal } from '@/components/ui/reveal';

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

      {/*
       * A closing section, not a bare div.
       *
       * It used to be a container with bottom padding only, so the button
       * floated in an unexplained gap after the dark block above. Section
       * gives it the page's own ground, its blooms and symmetrical space.
       */}
      <Section tone="page" className="text-center">
        <Reveal>
          <h2 className="text-[26px] font-extrabold text-navy-900 md:text-[34px]">
            {locale === 'ar' ? 'جرّبه بنفسك' : 'See it for yourself'}
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-ink-muted md:text-base">
            {locale === 'ar'
              ? 'افتح صفحة مسح تجريبية وأرسل تنبيهًا، بدون أي ملصق.'
              : 'Open a demo scan page and send an alert, with no tag needed.'}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/demo">
                <span>{t('secondaryCta')}</span>
                <ArrowRight className="flip-rtl size-5" aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/shop">
                {locale === 'ar' ? 'تصفّح المنتجات' : 'Browse the products'}
              </Link>
            </Button>
          </div>
        </Reveal>
      </Section>
    </>
  );
}
