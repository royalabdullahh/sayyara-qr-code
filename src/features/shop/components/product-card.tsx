import { getTranslations, getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TagSticker } from '@/components/brand/tag-sticker';
import { Icon } from '@/components/ui/icon';
import { formatPrice } from '@/lib/utils/money';
import { t as pick, lowestPrice, tagCount, type ProductWithVariants } from '@/lib/data/catalogue';
import { cn } from '@/lib/utils/cn';

/** Illustration and frame tint per category, so cards are distinguishable. */
const CATEGORY_LOOK: Record<string, { icon: string; frame: string }> = {
  car: { icon: 'car', frame: 'from-[#e7edf9] to-white' },
  bike: { icon: 'bike', frame: 'from-[#e9f1ec] to-white' },
  home: { icon: 'door', frame: 'from-[#f3ede3] to-white' },
  items: { icon: 'key', frame: 'from-[#eceaf4] to-white' },
  pets: { icon: 'paw', frame: 'from-[#f6ebe9] to-white' },
  packs: { icon: 'package', frame: 'from-[#fdf3d8] to-white' },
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
  const look = CATEGORY_LOOK[product.category] ?? { icon: 'tag', frame: 'from-surface to-white' };
  const isPack = product.kind === 'bundle';
  const packTags = isPack && lowest ? tagCount(lowest.contents ?? []) : 0;

  return (
    <article
      className={cn(
        'ring-gradient group relative flex flex-col overflow-hidden rounded-[24px] bg-white',
        'shadow-[var(--shadow-soft)] transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[var(--shadow-float)]',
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
        className={cn(
          'relative block aspect-[4/3] overflow-hidden bg-gradient-to-br',
          look.frame,
        )}
      >
        {/* A drawn product shot: sharp everywhere and needs no photography
            before launch. Replace with real photos when they exist. The
            category icon sits behind it so the four cards differ. */}
        <Icon
          name={look.icon}
          className="absolute -bottom-[8%] -start-[6%] size-[52%] text-navy-900/[0.09]"
          strokeWidth={1.1}
        />
        <TagSticker
          className="absolute left-1/2 top-1/2 w-[42%] -translate-x-1/2 -translate-y-1/2 rotate-[-6deg] transition-transform duration-320 group-hover:rotate-0 group-hover:scale-105"
          label=""
        />
        {isPack && packTags ? (
          <span className="absolute bottom-3 start-3 rounded-full bg-navy-900/90 px-2.5 py-1 text-[11px] font-bold text-white">
            {packTags} {locale === 'ar' ? 'ملصقات' : 'tags'}
          </span>
        ) : null}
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
