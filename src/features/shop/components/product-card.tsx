import { getTranslations, getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TagSticker } from '@/components/brand/tag-sticker';
import { Icon } from '@/components/ui/icon';
import { formatPrice } from '@/lib/utils/money';
import { t as pick, lowestPrice, type ProductWithVariants } from '@/lib/data/catalogue';
import { cn } from '@/lib/utils/cn';

/** Which illustration to show for a product, by its category. */
const CATEGORY_ICON: Record<string, string> = {
  car: 'car',
  bike: 'bike',
  home: 'door',
  items: 'key',
  pets: 'paw',
  packs: 'package',
};

export async function ProductCard({
  product,
  className,
}: {
  product: ProductWithVariants;
  className?: string;
}) {
  const t = await getTranslations('products');
  const locale = (await getLocale()) as 'ar' | 'en';

  const price = lowestPrice(product);
  const inStock = product.variants.some((v) => v.stock_qty > 0);
  const lowest = product.variants.find((v) => v.price_halalas === price);
  const low = inStock && lowest && lowest.stock_qty > 0 && lowest.stock_qty <= lowest.low_stock_at;
  const badge = product.badge ? pick(product.badge, locale) : null;

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-[22px] border border-line bg-white',
        'transition-all duration-220 hover:-translate-y-1 hover:shadow-[0_18px_48px_-12px_rgb(12_27_47_/_0.18)]',
        className,
      )}
    >
      {badge ? (
        <Badge
          tone="navy"
          className="absolute start-1/2 top-3 z-10 -translate-x-1/2 shadow-sm rtl:translate-x-1/2"
        >
          <Star className="size-3 fill-gold-500 text-gold-500" aria-hidden />
          {badge}
        </Badge>
      ) : null}

      <Link
        href={`/shop/${product.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-[linear-gradient(150deg,var(--color-surface),#fff)]"
      >
        {/* A drawn product shot: sharp everywhere and needs no photography
            before launch. Replace with real photos when they exist. */}
        <TagSticker
          className="absolute left-1/2 top-1/2 w-[46%] -translate-x-1/2 -translate-y-1/2 rotate-[-6deg] transition-transform duration-320 group-hover:rotate-0 group-hover:scale-105"
          label=""
        />
        <Icon
          name={CATEGORY_ICON[product.category] ?? 'tag'}
          className="absolute bottom-3 end-3 size-7 text-navy-900/10"
        />
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4 text-center md:p-5">
        <div className="flex-1">
          <h3 className="text-[15px] font-bold leading-snug text-navy-900">
            <Link href={`/shop/${product.slug}`} className="after:absolute after:inset-0">
              {pick(product.name, locale)}
            </Link>
          </h3>
          {product.summary ? (
            <p className="mt-1 text-[13px] leading-snug text-ink-muted">
              {pick(product.summary, locale)}
            </p>
          ) : null}
        </div>

        <p className="mx-auto w-fit rounded-full bg-surface px-4 py-1.5">
          <span className="numeric text-[17px] font-extrabold text-navy-900">
            {formatPrice(price, locale)}
          </span>
        </p>

        {low ? (
          <p className="text-[12px] font-semibold text-danger">
            {t('lowStock', { count: lowest!.stock_qty })}
          </p>
        ) : null}

        <Button
          asChild
          block
          size="sm"
          variant={inStock ? 'primary' : 'outline'}
          className="relative z-10"
        >
          <Link href={`/shop/${product.slug}`}>
            <span>{inStock ? t('addToCart') : t('outOfStock')}</span>
            {inStock ? <ArrowRight className="flip-rtl size-4" aria-hidden /> : null}
          </Link>
        </Button>
      </div>
    </article>
  );
}
