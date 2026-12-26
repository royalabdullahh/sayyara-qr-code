'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { ArrowRight, Loader2, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/states';
import { TagSticker } from '@/components/brand/tag-sticker';
import { setCartQty, removeFromCart, applyDiscount, clearDiscount } from '../actions';
import { formatPrice } from '@/lib/utils/money';
import type { Cart } from '../cart-store';

export function CartView({ cart }: { cart: Cart }) {
  const t = useTranslations('cart');
  const locale = useLocale() as 'ar' | 'en';
  const router = useRouter();
  const [pending, start] = useTransition();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState(false);

  function change(variantId: string, qty: number) {
    start(async () => {
      await setCartQty({ variantId, qty });
      router.refresh();
    });
  }

  function remove(variantId: string) {
    start(async () => {
      await removeFromCart({ variantId });
      router.refresh();
    });
  }

  function submitCode() {
    if (!code.trim()) return;
    setCodeError(false);
    start(async () => {
      const res = await applyDiscount({ code });
      if (!res.ok) setCodeError(true);
      else setCode('');
      router.refresh();
    });
  }

  if (!cart.lines.length) {
    return (
      <EmptyState
        icon={<ShoppingBag className="size-10" />}
        title={t('empty')}
        body={t('emptyBody')}
        action={
          <Button asChild>
            <Link href="/shop">
              <span>{t('continueShopping')}</span>
              <ArrowRight className="flip-rtl size-4" aria-hidden />
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-start lg:gap-10">
      <ul className="space-y-3">
        {cart.lines.map((line) => (
          <li
            key={line.variantId}
            className="flex gap-4 rounded-[18px] border border-line bg-white p-4"
          >
            <Link
              href={`/shop/${line.productSlug}`}
              className="grid size-20 shrink-0 place-items-center rounded-[12px] bg-surface"
            >
              <TagSticker className="w-12" label="" />
            </Link>

            <div className="min-w-0 flex-1">
              <h2 className="text-[15px] font-bold leading-snug text-navy-900">
                <Link href={`/shop/${line.productSlug}`} className="hover:underline">
                  {line.productName[locale]}
                </Link>
              </h2>
              <p className="mt-0.5 text-[13px] text-ink-muted">{line.variantName[locale]}</p>

              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="flex h-11 items-center overflow-hidden rounded-full border border-line">
                  <button
                    type="button"
                    onClick={() => change(line.variantId, line.qty - 1)}
                    disabled={pending || line.qty <= 1}
                    aria-label="-"
                    className="h-full w-11 font-bold text-navy-900 transition-colors hover:bg-surface disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="numeric w-10 text-center text-[14px] font-bold">{line.qty}</span>
                  <button
                    type="button"
                    onClick={() => change(line.variantId, line.qty + 1)}
                    disabled={pending || line.qty >= Math.min(line.stockQty, 50)}
                    aria-label="+"
                    className="h-full w-11 font-bold text-navy-900 transition-colors hover:bg-surface disabled:opacity-40"
                  >
                    +
                  </button>
                </div>

                <span className="numeric text-[15px] font-extrabold text-navy-900">
                  {formatPrice(line.lineTotalHalalas, locale)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => remove(line.variantId)}
              disabled={pending}
              aria-label={`${t('remove')}: ${line.productName[locale]}`}
              className="h-fit rounded-full p-2 text-ink-muted transition-colors hover:bg-danger/10 hover:text-danger"
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>

      <aside className="rounded-[22px] border border-line bg-white p-5 md:p-6 lg:sticky lg:top-24">
        <h2 className="text-[17px] font-bold text-navy-900">{t('title')}</h2>

        {/* Discount code */}
        <div className="mt-4">
          {cart.discountCode ? (
            <div className="flex items-center justify-between gap-2 rounded-[12px] bg-success/10 px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-[14px] font-bold text-[#0f7a3d]">
                <Tag className="size-4" aria-hidden />
                {cart.discountCode}
              </span>
              <button
                type="button"
                onClick={() => start(async () => { await clearDiscount({}); router.refresh(); })}
                aria-label={t('remove')}
                className="rounded-full p-1 text-[#0f7a3d] transition-colors hover:bg-success/20"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && submitCode()}
                placeholder={t('discountCode')}
                aria-label={t('discountCode')}
                error={codeError}
                className="h-11 flex-1"
              />
              <Button variant="outline" size="sm" onClick={submitCode} disabled={pending}>
                {t('apply')}
              </Button>
            </div>
          )}
          {codeError ? (
            <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
              {t('codeInvalid')}
            </p>
          ) : null}
        </div>

        <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-[15px]">
          <div className="flex justify-between">
            <dt className="text-ink-muted">{t('subtotal')}</dt>
            <dd className="numeric font-semibold text-navy-900">
              {formatPrice(cart.subtotalHalalas, locale)}
            </dd>
          </div>
          {/* Shipping and any discount are worked out at checkout, where the
              delivery city is known. Showing a guess here would be a lie. */}
          <div className="flex justify-between">
            <dt className="text-ink-muted">{t('shipping')}</dt>
            <dd className="text-[14px] text-ink-muted">{t('checkout')}</dd>
          </div>
        </dl>

        <Button asChild block size="lg" className="mt-5">
          <Link href="/checkout">
            {pending ? (
              <Loader2 className="size-5 animate-spin" aria-hidden />
            ) : (
              <span>{t('checkout')}</span>
            )}
            <ArrowRight className="flip-rtl size-5" aria-hidden />
          </Link>
        </Button>

        <p className="mt-3 text-center text-[12px] text-ink-muted">{t('vatNote')}</p>
      </aside>
    </div>
  );
}
