import type { MetadataRoute } from 'next';
import { getProducts } from '@/lib/data/catalogue';
import { getPosts } from '@/lib/data/blog';
import { routing } from '@/i18n/routing';

const STATIC = [
  '', '/shop', '/how-it-works', '/demo', '/faq', '/about', '/contact',
  '/bulk', '/partners', '/blog', '/track', '/privacy', '/terms',
  '/returns', '/shipping', '/complaints',
];

/**
 * Every page in both languages, each entry carrying the alternates so a
 * search engine knows the two URLs are the same page.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  const products = await getProducts();
  const [postsAr, postsEn] = await Promise.all([getPosts('ar'), getPosts('en')]);

  const entry = (path: string, priority: number): MetadataRoute.Sitemap[number][] =>
    routing.locales.map((locale) => ({
      url: `${base}/${locale}${path}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority,
      alternates: {
        languages: Object.fromEntries(
          routing.locales.map((l) => [l, `${base}/${l}${path}`]),
        ),
      },
    }));

  return [
    ...STATIC.flatMap((p) => entry(p, p === '' ? 1 : 0.7)),
    ...products.flatMap((p) => entry(`/shop/${p.slug}`, 0.9)),
    ...postsAr.map((p) => ({
      url: `${base}/ar/blog/${p.slug}`,
      lastModified: p.published_at ? new Date(p.published_at) : new Date(),
      priority: 0.5,
    })),
    ...postsEn.map((p) => ({
      url: `${base}/en/blog/${p.slug}`,
      lastModified: p.published_at ? new Date(p.published_at) : new Date(),
      priority: 0.5,
    })),
  ];
}
