import type { Metadata } from 'next';
import { setRequestLocale, getTranslations, getLocale } from 'next-intl/server';
import { PageShell } from '@/components/layout/page-shell';
import { ContactForm } from '@/features/forms/components/contact-form';
import { getSettings } from '@/lib/data/catalogue';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'footer' });
  return {
    title: t('contact'),
    alternates: { canonical: `/${locale}/contact`, languages: { ar: '/ar/contact', en: '/en/contact' } },
  };
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = (await getLocale()) as 'ar' | 'en';
  const t = await getTranslations('footer');
  const settings = await getSettings();
  const support = (settings.support ?? {}) as { phone?: string | null; email?: string | null; hours?: string | null };

  return (
    <PageShell
      eyebrow={l === 'ar' ? 'تواصل' : 'Contact'}
      title={t('contact')}
      lede={l === 'ar' ? 'اكتب لنا وسنرد خلال يوم عمل واحد.' : "Write to us and we'll reply within one working day."}
    >
      {support.phone || support.email ? (
        <ul className="mb-8 space-y-2 rounded-[18px] bg-surface p-5 text-[15px]">
          {support.phone ? (
            <li>
              <a href={`tel:${support.phone}`} className="numeric font-semibold text-navy-600 underline underline-offset-4">
                {support.phone}
              </a>
            </li>
          ) : null}
          {support.email ? (
            <li>
              <a href={`mailto:${support.email}`} className="font-semibold text-navy-600 underline underline-offset-4">
                {support.email}
              </a>
            </li>
          ) : null}
          {support.hours ? <li className="text-ink-muted">{support.hours}</li> : null}
        </ul>
      ) : null}

      <ContactForm locale={l} />
    </PageShell>
  );
}
