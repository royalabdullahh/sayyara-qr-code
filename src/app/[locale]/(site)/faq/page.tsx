import type { Metadata } from 'next';
import { setRequestLocale, getTranslations, getLocale } from 'next-intl/server';
import { PageShell } from '@/components/layout/page-shell';
import { Accordion } from '@/components/ui/accordion';
import { EmptyState } from '@/components/ui/states';
import { getFaqs } from '@/lib/data/catalogue';

export const revalidate = 300;

/**
 * Category names.
 *
 * faqs.category holds a fixed key, not display text, so printing it put
 * "GENERAL" and "PRODUCT" in English at the top of the Arabic page. An
 * unknown key falls back to the key itself rather than disappearing.
 */
const CATEGORY: Record<string, { ar: string; en: string }> = {
  general: { ar: 'عام', en: 'General' },
  product: { ar: 'المنتج', en: 'Product' },
  orders: { ar: 'الطلبات والشحن', en: 'Orders and delivery' },
  privacy: { ar: 'الخصوصية', en: 'Privacy' },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'faq' });
  return {
    title: t('title'),
    description: t('subtitle'),
    alternates: { canonical: `/${locale}/faq`, languages: { ar: '/ar/faq', en: '/en/faq' } },
  };
}

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = (await getLocale()) as 'ar' | 'en';
  const t = await getTranslations('faq');
  const faqs = await getFaqs();

  // Group by category, so a long list stays navigable.
  const groups = faqs.reduce<Record<string, typeof faqs>>((acc, f) => {
    (acc[f.category] ??= []).push(f);
    return acc;
  }, {});

  return (
    <PageShell
      eyebrow={l === 'ar' ? 'مساعدة' : 'Help'}
      title={t('title')} lede={t('subtitle')}>
      {faqs.length ? (
        <div className="space-y-8">
          {Object.entries(groups).map(([category, items]) => (
            <section key={category}>
              {Object.keys(groups).length > 1 ? (
                <h2 className="mb-3 text-[15px] font-bold text-navy-800">
                  {CATEGORY[category]?.[l] ?? category}
                </h2>
              ) : null}
              <Accordion
                items={items.map((f) => ({
                  id: f.id,
                  question: f.question[l],
                  answer: f.answer[l],
                }))}
              />
            </section>
          ))}
        </div>
      ) : (
        <EmptyState title={t('subtitle')} />
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqs.map((f) => ({
              '@type': 'Question',
              name: f.question[l],
              acceptedAnswer: { '@type': 'Answer', text: f.answer[l] },
            })),
          }),
        }}
      />
    </PageShell>
  );
}
