import { setRequestLocale, getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { Link } from '@/i18n/routing';
import { ProductCard } from '@/features/shop/components/product-card';
import { EmptyState } from '@/components/ui/states';
import { getProducts } from '@/lib/data/catalogue';
import { cn } from '@/lib/utils/cn';

export const revalidate = 60;

const CATEGORIES = ['all', 'car', 'bike', 'home', 'items', 'pets', 'packs'] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'products' });
  return {
    title: t('title'),
    description: t('subtitle'),
    alternates: { canonical: `/${locale}/shop`, languages: { ar: '/ar/shop', en: '/en/shop' } },
  };
}

export default async function ShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { category } = await searchParams;

  const t = await getTranslations('products');
  const tc = await getTranslations('categories');

  const active = CATEGORIES.includes(category as (typeof CATEGORIES)[number])
    ? (category as (typeof CATEGORIES)[number])
    : 'all';

  const all = await getProducts();
  const shown = active === 'all' ? all : all.filter((p) => p.category === active);

  return (
    <div className="section">
      <div className="container-site">
        <header className="mb-8 text-center md:mb-12">
          <h1 className="text-[30px] leading-tight text-navy-900 md:text-[42px]">{t('title')}</h1>
          <p className="mt-2 text-[15px] text-ink-muted md:text-base">{t('subtitle')}</p>
        </header>

        {/* The filter lives in the URL, so a filtered shop can be shared,
            bookmarked and indexed. */}
        <nav aria-label={tc('all')} className="mb-8 flex flex-wrap justify-center gap-2">
          {CATEGORIES.map((c) => (
            <Link
              key={c}
              href={c === 'all' ? '/shop' : `/shop?category=${c}`}
              scroll={false}
              aria-current={active === c ? 'page' : undefined}
              className={cn(
                'rounded-full px-4 py-2 text-[14px] font-semibold transition-colors',
                active === c
                  ? 'bg-navy-900 text-white'
                  : 'border border-line bg-white text-navy-800 hover:bg-surface',
              )}
            >
              {tc(c)}
            </Link>
          ))}
        </nav>

        {shown.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {shown.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <EmptyState title={t('empty')} />
        )}
      </div>
    </div>
  );
}
