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
    <PageShell
      eyebrow={l === 'ar' ? 'المساعدة' : 'Support'}
      title={doc.title[l]}
      lede={
        l === 'ar'
          ? 'آخر تحديث: مسودة قيد المراجعة القانونية.'
          : 'Last updated: draft, under legal review.'
      }
    >
      {/* Visible warning: nothing on this page is settled law until a
          lawyer has replaced every highlighted placeholder. */}
      <div className="mb-8 flex items-start gap-3 rounded-[18px] border border-gold-600/35 bg-[linear-gradient(135deg,var(--color-gold-100),white)] p-4 md:p-5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gold-500/25 text-gold-700">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <p className="text-[14px] font-medium leading-relaxed text-navy-800">
          {l === 'ar'
            ? 'مسودة: النصوص المظللة بالأصفر بحاجة إلى مراجعة محامٍ قبل النشر.'
            : 'Draft: the passages highlighted in yellow need a lawyer before this page goes live.'}
        </p>
      </div>
      <Prose>{doc.body(l)}</Prose>
    </PageShell>
  );
}
