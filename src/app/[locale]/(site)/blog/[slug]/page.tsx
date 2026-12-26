import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ChevronLeft } from 'lucide-react';
import { PageShell, Prose } from '@/components/layout/page-shell';
import { getPost, getPosts } from '@/lib/data/blog';
import { formatDate } from '@/lib/utils/date';

export const revalidate = 300;
// Articles are added in the admin after the build, so a slug that was not
// prerendered must still render on demand.
export const dynamicParams = true;

export async function generateStaticParams() {
  const [ar, en] = await Promise.all([getPosts('ar'), getPosts('en')]);
  return [...ar, ...en].map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = await getPost(locale as 'ar' | 'en', slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt ?? undefined,
    alternates: { canonical: `/${locale}/blog/${slug}` },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.excerpt ?? undefined,
      publishedTime: post.published_at ?? undefined,
    },
  };
}

/**
 * Renders the article body.
 *
 * Markdown is split into paragraphs and headings by hand rather than with
 * a parser that emits raw HTML, so nothing an author writes can inject
 * markup into the page.
 */
function Body({ md }: { md: string }) {
  const blocks = md.split(/\n{2,}/).filter(Boolean);
  return (
    <>
      {blocks.map((block, i) => {
        const h2 = /^##\s+(.*)$/.exec(block);
        if (h2) return <h2 key={i}>{h2[1]}</h2>;
        const h3 = /^###\s+(.*)$/.exec(block);
        if (h3) return <h3 key={i}>{h3[1]}</h3>;
        if (/^[-*]\s+/m.test(block)) {
          const items = block.split('\n').map((x) => x.replace(/^[-*]\s+/, ''));
          return (
            <ul key={i}>
              {items.map((item, j) => (
                <li key={j}>{item}</li>
              ))}
            </ul>
          );
        }
        return <p key={i}>{block}</p>;
      })}
    </>
  );
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const l = (await getLocale()) as 'ar' | 'en';
  const post = await getPost(l, slug);
  if (!post) notFound();

  return (
    <PageShell title={post.title}>
      <Link
        href="/blog"
        className="mb-6 inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-navy-900"
      >
        <ChevronLeft className="flip-rtl size-4" aria-hidden />
        {l === 'ar' ? 'كل المقالات' : 'All articles'}
      </Link>

      {post.published_at ? (
        <time dateTime={post.published_at} className="block text-[14px] text-ink-muted">
          {formatDate(post.published_at, l)}
        </time>
      ) : null}

      <Prose>
        <Body md={post.body_md} />
      </Prose>
    </PageShell>
  );
}
