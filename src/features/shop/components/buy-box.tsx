'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { Check, Loader2, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { addToCart } from '@/features/cart/actions';
import { formatPrice } from '@/lib/utils/money';
import { cn } from '@/lib/utils/cn';
import type { I18nText, VariantContentRow } from '@/lib/supabase/types';

export type BuyVariant = {
  id: string;
  sku: string;
  name: I18nText;
  priceHalalas: number;
  compareAtHalalas: number | null;
  stockQty: number;
  lowStockAt: number;
  contents: VariantContentRow[];
};

/**
 * Choose a pack, choose a quantity, add to the cart.
 *
 * The button is disabled while the action is in flight, and the action
 * itself is rate limited, so an impatient double click cannot add twice.
 */
export function BuyBox({
  variants,
  tagTypeNames,
}: {
  variants: BuyVariant[];
  /** tag type key -> its translated name, for the pack contents list. */
  tagTypeNames: Record<string, I18nText>;
}) {
  const t = useTranslations('products');
  const tc = useTranslations('cart');
  const locale = useLocale() as 'ar' | 'en';
  const router = useRouter();

  const [variantId, setVariantId] = useState(variants[0]?.id ?? '');
  const [qty, setQty] = useState(1);
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const variant = variants.find((v) => v.id === variantId) ?? variants[0];
  if (!variant) return null;

  const inStock = variant.stockQty > 0;
  const low = inStock && variant.stockQty <= variant.lowStockAt;

  function add() {
    setError(null);
    start(async () => {
      const res = await addToCart({ variantId: variant.id, qty, locale });
      if (res.ok) {
        setDone(true);
        router.refresh();
        setTimeout(() => setDone(false), 2500);
      } else {
        setError(
          res.error === 'out_of_stock'
            ? t('outOfStock')
            : res.error === 'cart_unavailable'
              ? tc('codeInvalid')
              : t('outOfStock'),
        );
      }
    });
  }

  return (
    <div className="space-y-5">
      {/* Pack choice, only when there is a real choice to make */}
      {variants.length > 1 ? (
        <fieldset>
          <legend className="mb-2 text-[13px] font-bold text-navy-800">{t('contents')}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {variants.map((v) => {
              const on = v.id === variantId;
              return (
                <label
                  key={v.id}
                  className={cn(
                    'flex cursor-pointer items-center justify-between gap-3 rounded-[14px] border p-3.5 transition-colors',
                    on ? 'border-navy-900 bg-navy-900/[0.03]' : 'border-line hover:border-navy-500',
                    v.stockQty === 0 && 'cursor-not-allowed opacity-50',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="variant"
                      value={v.id}
                      checked={on}
                      disabled={v.stockQty === 0}
                      onChange={() => {
                        setVariantId(v.id);
                        setQty(1);
                      }}
                      className="size-4 accent-navy-900"
                    />
                    <span className="text-[14px] font-semibold text-navy-900">
                      {v.name[locale]}
                    </span>
                  </span>
                  <span className="numeric text-[14px] font-bold text-navy-900">
                    {formatPrice(v.priceHalalas, locale)}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {/* What is in the pack */}
      {variant.contents.length ? (
        <div className="rounded-[16px] bg-surface p-4">
          <p className="text-[13px] font-bold text-navy-800">{t('contents')}</p>
          <ul className="mt-2.5 space-y-1.5">
            {variant.contents.map((c) => (
              <li
                key={`${c.tag_type}-${c.form}`}
                className="flex items-center gap-2 text-[14px] text-ink-muted"
              >
                <Icon name={c.tag_type === 'motorcycle' ? 'bike' : c.tag_type} className="size-4" />
                <span className="numeric font-bold text-navy-900">{c.qty}×</span>
                <span>{tagTypeNames[c.tag_type]?.[locale] ?? c.tag_type}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex items-end gap-3">
        <div>
          <label htmlFor="qty" className="mb-1.5 block text-[13px] font-bold text-navy-800">
            {tc('quantity')}
          </label>
          <div className="flex h-12 items-center overflow-hidden rounded-[14px] border border-line">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              aria-label="-"
              className="h-full w-11 text-lg font-bold text-navy-900 transition-colors hover:bg-surface disabled:opacity-40"
            >
              −
            </button>
            <input
              id="qty"
              readOnly
              value={qty}
              className="numeric h-full w-12 border-x border-line text-center text-[15px] font-bold text-navy-900"
            />
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(q + 1, variant.stockQty, 50))}
              disabled={qty >= Math.min(variant.stockQty, 50)}
              aria-label="+"
              className="h-full w-11 text-lg font-bold text-navy-900 transition-colors hover:bg-surface disabled:opacity-40"
            >
              +
            </button>
          </div>
        </div>

        <p className="flex-1 pb-1 text-end">
          <span className="numeric text-[28px] font-extrabold leading-none text-navy-900">
            {formatPrice(variant.priceHalalas * qty, locale)}
          </span>
          <span className="mt-1 block text-[12px] text-ink-muted">{t('vatIncluded')}</span>
        </p>
      </div>

      <Button block size="lg" onClick={add} disabled={!inStock || pending}>
        {pending ? (
          <Loader2 className="size-5 animate-spin" aria-hidden />
        ) : done ? (
          <Check className="size-5" aria-hidden />
        ) : (
          <ShoppingBag className="size-5" aria-hidden />
        )}
        <span>{!inStock ? t('outOfStock') : done ? tc('codeApplied') : t('addToCart')}</span>
      </Button>

      {low ? (
        <p className="text-center text-[13px] font-semibold text-danger">
          {t('lowStock', { count: variant.stockQty })}
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="text-center text-[13px] font-semibold text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
