import type { Metadata } from 'next';
import { setRequestLocale, getLocale } from 'next-intl/server';
import { PageShell, Prose } from '@/components/layout/page-shell';
import { LEGAL } from '@/features/legal/content';

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const l = locale as 'ar' | 'en';
  return {
    title: LEGAL.complaints.title[l],
    alternates: { canonical: `/${locale}/complaints`, languages: { ar: '/ar/complaints', en: '/en/complaints' } },
  };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = (await getLocale()) as 'ar' | 'en';
  const doc = LEGAL.complaints;

  return (
    <PageShell title={doc.title[l]}>
      {/* Visible warning: nothing on this page is settled law until a
          lawyer has replaced every highlighted placeholder. */}
      <p className="mb-7 rounded-[14px] border border-gold-600/40 bg-gold-100 p-4 text-[14px] font-medium text-navy-800">
        {l === 'ar'
          ? 'مسودة: النصوص المظللة بحاجة إلى مراجعة محامٍ قبل النشر.'
          : 'Draft: the highlighted passages need a lawyer before this page goes live.'}
      </p>
      <Prose>{doc.body(l)}</Prose>
    </PageShell>
  );
}
