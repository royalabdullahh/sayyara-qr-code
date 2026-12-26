import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Personal and single-use pages: nothing to index, and indexing a
      // scan URL would publish someone's tag.
      disallow: ['/api/', '/dev/', '/*/cart', '/*/checkout', '/*/order/', '/t/'],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
