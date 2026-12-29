import { getTranslations, getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/section';
import { Button } from '@/components/ui/button';
import { ProductCard } from '@/features/shop/components/product-card';
import { EmptyState } from '@/components/ui/states';
import { Reveal, RevealStagger } from '@/components/ui/reveal';
import { getProducts } from '@/lib/data/catalogue';

/** The four single tags. Packs get their own section below. */
export async function Products() {
  const t = await getTranslations('products');
  const locale = (await getLocale()) as 'ar' | 'en';
  const all = await getProducts();
  const singles = all.filter((p) => p.kind === 'single').slice(0, 4);

  return (
    <Section id="products" tone="band">
      <SectionHeader
        eyebrow={locale === 'ar' ? 'المنتجات' : 'Products'}
        title={t('title')}
        subtitle={t('subtitle')}
      />

      {singles.length ? (
        <>
          <RevealStagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {singles.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </RevealStagger>
          <Reveal className="mt-10 text-center">
            <Button asChild variant="outline" size="lg">
              <Link href="/shop">
                <span>{t('viewAll')}</span>
                <ArrowRight className="flip-rtl size-5" aria-hidden />
              </Link>
            </Button>
          </Reveal>
        </>
      ) : (
        <EmptyState title={t('empty')} />
      )}
    </Section>
  );
}
