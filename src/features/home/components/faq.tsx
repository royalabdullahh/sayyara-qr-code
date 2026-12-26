import { getTranslations, getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight, HelpCircle } from 'lucide-react';
import { Section } from '@/components/ui/section';
import { Button } from '@/components/ui/button';
import { Accordion } from '@/components/ui/accordion';
import { getFaqs } from '@/lib/data/catalogue';

export async function FaqBlock() {
  const t = await getTranslations('faq');
  const locale = (await getLocale()) as 'ar' | 'en';
  const faqs = (await getFaqs()).slice(0, 5);

  if (!faqs.length) return null;

  return (
    <Section id="faq" tone="panel">
      <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <span className="grid size-14 place-items-center rounded-2xl bg-[linear-gradient(135deg,#17304f,#0a1728)] shadow-[var(--shadow-lift)]">
            <HelpCircle className="size-7 text-gold-500" aria-hidden />
          </span>
          <h2 className="mt-5 text-[28px] leading-tight text-navy-900 md:text-[36px]">
            {t('title')}
          </h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-ink-muted">{t('subtitle')}</p>
          <Button asChild variant="outline" className="mt-6">
            <Link href="/faq">
              <span>{t('viewAll')}</span>
              <ArrowRight className="flip-rtl size-4" aria-hidden />
            </Link>
          </Button>
        </div>

        <Accordion
          items={faqs.map((f) => ({
            id: f.id,
            question: f.question[locale],
            answer: f.answer[locale],
          }))}
        />
      </div>

      {/* Search engines show these answers directly. */}
      <script
        type="application/ld+json"
        // The content is our own, from the database, and JSON.stringify
        // escapes it; nothing here comes from a visitor.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqs.map((f) => ({
              '@type': 'Question',
              name: f.question[locale],
              acceptedAnswer: { '@type': 'Answer', text: f.answer[locale] },
            })),
          }),
        }}
      />
    </Section>
  );
}
