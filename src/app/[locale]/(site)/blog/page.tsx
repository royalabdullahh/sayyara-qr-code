import type { Metadata } from 'next';
import { setRequestLocale, getTranslations, getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { PageShell } from '@/components/layout/page-shell';
import { EmptyState } from '@/components/ui/states';
import { getPosts } from '@/lib/data/blog';
import { formatDate } from '@/lib/utils/date';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'nav' });
  return {
    title: t('blog'),
    alternates: { canonical: `/${locale}/blog`, languages: { ar: '/ar/blog', en: '/en/blog' } },
  };
}

export default async function BlogPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = (await getLocale()) as 'ar' | 'en';
  const t = await getTranslations('nav');
  const posts = await getPosts(l);

  return (
    <PageShell title={t('blog')} wide>
      {posts.length ? (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <li key={p.id}>
              <article className="group h-full overflow-hidden rounded-[22px] border border-line bg-white transition-shadow hover:shadow-[0_18px_48px_-12px_rgb(12_27_47_/_0.16)]">
                <div className="p-5">
                  {p.published_at ? (
                    <time
                      dateTime={p.published_at}
                      className="text-[13px] font-semibold text-ink-muted"
                    >
                      {formatDate(p.published_at, l)}
                    </time>
                  ) : null}
                  <h2 className="mt-2 text-[18px] font-bold leading-snug text-navy-900">
                    <Link href={`/blog/${p.slug}`} className="hover:underline">
                      {p.title}
                    </Link>
                  </h2>
                  {p.excerpt ? (
                    <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{p.excerpt}</p>
                  ) : null}
                </div>
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={l === 'ar' ? 'لا توجد مقالات بعد' : 'No articles yet'}
          body={l === 'ar' ? 'سننشر هنا قريبًا.' : "We'll publish here soon."}
        />
      )}
    </PageShell>
  );
}
