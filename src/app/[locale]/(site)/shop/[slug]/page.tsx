import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ChevronLeft, Truck, ShieldCheck, Undo2 } from 'lucide-react';
import { BuyBox } from '@/features/shop/components/buy-box';
import { ProductCard } from '@/features/shop/components/product-card';
import { TagSticker } from '@/components/brand/tag-sticker';
import { Badge } from '@/components/ui/badge';
import {
  getProductBySlug,
  getProducts,
  getTagTypes,
  getShippingZones,
  t as pick,
  lowestPrice,
} from '@/lib/data/catalogue';
import { formatPrice } from '@/lib/utils/money';
import type { I18nText } from '@/lib/supabase/types';

export const revalidate = 60;

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  const l = locale as 'ar' | 'en';

  return {
    title: pick(product.name, l),
    description: pick(product.summary, l),
    alternates: {
      canonical: `/${locale}/shop/${slug}`,
      languages: { ar: `/ar/shop/${slug}`, en: `/en/shop/${slug}` },
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const l = locale as 'ar' | 'en';

  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const t = await getTranslations('products');
  const tc = await getTranslations('checkout');

  const tagTypes = await getTagTypes();
  const tagTypeNames: Record<string, I18nText> = Object.fromEntries(
    tagTypes.map((tt) => [tt.key, tt.name]),
  );

  const zones = await getShippingZones();
  const fastest = zones.reduce((a, b) => (a.eta_days_min <= b.eta_days_min ? a : b));

  const related = (await getProducts())
    .filter((p) => p.id !== product.id && (p.category === product.category || p.kind === 'bundle'))
    .slice(0, 4);

  const price = lowestPrice(product);
  const inStock = product.variants.some((v) => v.stock_qty > 0);

  return (
    <div className="section">
      <div className="container-site">
        <nav aria-label="Breadcrumb" className="mb-6">
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted transition-colors hover:text-navy-900"
          >
            <ChevronLeft className="flip-rtl size-4" aria-hidden />
            {t('title')}
          </Link>
        </nav>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
          {/* Gallery. Drawn art until real product photos exist. */}
          <div>
            <div className="relative grid aspect-square place-items-center overflow-hidden rounded-[22px] border border-line bg-[linear-gradient(150deg,var(--color-surface),#fff)]">
              {product.badge ? (
                <Badge tone="navy" className="absolute start-4 top-4">
                  {pick(product.badge, l)}
                </Badge>
              ) : null}
              <TagSticker className="w-[52%]" label={pick(product.name, l)} />
            </div>
          </div>

          <div>
            <h1 className="text-[28px] leading-tight text-navy-900 md:text-[36px]">
              {pick(product.name, l)}
            </h1>
            {product.summary ? (
              <p className="mt-2.5 text-[16px] leading-relaxed text-ink-muted">
                {pick(product.summary, l)}
              </p>
            ) : null}

            <div className="mt-6">
              <BuyBox
                variants={product.variants.map((v) => ({
                  id: v.id,
                  sku: v.sku,
                  name: v.name,
                  priceHalalas: v.price_halalas,
                  compareAtHalalas: v.compare_at_halalas,
                  stockQty: v.stock_qty,
                  lowStockAt: v.low_stock_at,
                  contents: v.contents ?? [],
                }))}
                tagTypeNames={tagTypeNames}
              />
            </div>

            <ul className="mt-7 grid gap-3 border-t border-line pt-6 sm:grid-cols-3">
              <li className="flex items-start gap-2.5">
                <Truck className="mt-0.5 size-5 shrink-0 text-navy-600" aria-hidden />
                <span className="text-[13px] leading-snug text-ink-muted">
                  {tc('estimatedDelivery', {
                    min: fastest.eta_days_min,
                    max: fastest.eta_days_max,
                  })}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-navy-600" aria-hidden />
                <span className="text-[13px] leading-snug text-ink-muted">{t('vatIncluded')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Undo2 className="mt-0.5 size-5 shrink-0 text-navy-600" aria-hidden />
                <span className="text-[13px] leading-snug text-ink-muted">
                  {l === 'ar' ? 'إرجاع خلال 14 يومًا' : '14-day returns'}
                </span>
              </li>
            </ul>
          </div>
        </div>

        {related.length ? (
          <section className="mt-20">
            <h2 className="mb-6 text-[22px] text-navy-900 md:text-[28px]">{t('viewAll')}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      {/* Rich result in search: name, price, availability. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: pick(product.name, l),
            description: pick(product.summary, l),
            sku: product.variants[0]?.sku,
            brand: { '@type': 'Brand', name: 'SAYYARAQR' },
            offers: {
              '@type': 'Offer',
              price: (price / 100).toFixed(2),
              priceCurrency: 'SAR',
              availability: inStock
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
            },
          }),
        }}
      />
    </div>
  );
}
