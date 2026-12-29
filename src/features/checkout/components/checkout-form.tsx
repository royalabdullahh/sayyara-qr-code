'use client';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { Banknote, Loader2, Lock, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, PhoneInput, Select, Textarea } from '@/components/ui/input';
import { placeOrder, quoteDelivery } from '../actions';
import { formatPrice } from '@/lib/utils/money';
import { isValidSaudiMobile } from '@/lib/utils/phone';
import { cn } from '@/lib/utils/cn';
import type { Cart } from '@/features/cart/cart-store';
import { METHOD_LABELS, type PaymentMethod } from '@/features/payments/methods';

type Quote = {
  feeHalalas: number;
  codFeeHalalas: number;
  codEnabled: boolean;
  etaMin: number;
  etaMax: number;
  freeShipping: boolean;
};

export function CheckoutForm({
  cart,
  cities,
  vatPercent,
  pendingMethods = [],
}: {
  cart: Cart;
  /** Cities the courier serves, from shipping_zones. */
  cities: { value: string; label: string }[];
  vatPercent: number;
  /**
   * Methods switched on in the admin that have no provider behind them
   * yet. Shown greyed out, never selectable.
   */
  pendingMethods?: PaymentMethod[];
}) {
  const t = useTranslations('checkout');
  const tc = useTranslations('cart');
  const tf = useTranslations('forms');
  const locale = useLocale() as 'ar' | 'en';
  const router = useRouter();

  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    city: '',
    district: '',
    street: '',
    building_no: '',
    postal_code: '',
    notes: '',
  });

  /**
   * One key per attempt at this cart. Kept in a ref so a re-render does
   * not change it: that is what makes a double submit land on one order.
   */
  const idempotencyKey = useRef<string>(crypto.randomUUID());

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => {
      if (!e[key]) return e;
      const next = { ...e };
      delete next[key];
      return next;
    });
  }

  // Delivery cost depends on the city, so it is fetched when one is picked.
  useEffect(() => {
    let cancelled = false;
    if (!form.city) {
      // Resolved, not set synchronously, so this never cascades a render.
      Promise.resolve().then(() => {
        if (!cancelled) setQuote(null);
      });
    } else {
      quoteDelivery({ city: form.city }).then((res) => {
        if (!cancelled) setQuote(res.ok ? res.data : null);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [form.city]);

  const totals = useMemo(() => {
    const shipping = quote?.feeHalalas ?? 0;
    const cod = quote?.codFeeHalalas ?? 0;
    const total = cart.subtotalHalalas + shipping + cod;
    const vat = Math.round((total * vatPercent) / (100 + vatPercent));
    return { shipping, cod, total, vat };
  }, [cart.subtotalHalalas, quote, vatPercent]);

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = tf('required');
    if (!isValidSaudiMobile(form.phone)) next.phone = tf('invalidPhone');
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) {
      next.email = tf('invalidEmail');
    }
    if (!form.city) next.city = tf('required');
    if (form.district.trim().length < 2) next.district = tf('required');
    if (form.street.trim().length < 2) next.street = tf('required');
    if (form.postal_code && !/^\d{5}$/.test(form.postal_code)) {
      next.postal_code = tf('error');
    }
    setErrors(next);

    // Move focus to the first problem, so the error is not missed.
    const first = Object.keys(next)[0];
    if (first) document.getElementById(first)?.focus();
    return Object.keys(next).length === 0;
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    setFormError(null);
    if (!validate()) return;

    start(async () => {
      const res = await placeOrder({
        name: form.name,
        phone: form.phone,
        email: form.email || undefined,
        address: {
          city: form.city,
          district: form.district,
          street: form.street,
          building_no: form.building_no,
          postal_code: form.postal_code,
          notes: form.notes,
        },
        method: 'cod',
        locale,
        idempotencyKey: idempotencyKey.current,
      });

      if (res.ok) {
        router.push(`/order/${res.data.orderNo}`);
        return;
      }

      // An out-of-stock or expired-discount refusal needs a fresh key, or
      // the retry would replay the same rejected attempt.
      if (res.error === 'out_of_stock' || res.error === 'discount_invalid') {
        idempotencyKey.current = crypto.randomUUID();
        router.refresh();
      }
      setFormError(
        res.error === 'out_of_stock'
          ? locale === 'ar'
            ? 'نفد المخزون من أحد المنتجات. راجع سلتك.'
            : 'One of the items just sold out. Please check your cart.'
          : res.error === 'no_delivery'
            ? locale === 'ar'
              ? 'لا نوصل إلى هذه المدينة بعد.'
              : "We don't deliver to that city yet."
            : tf('error'),
      );
    });
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-start lg:gap-10">
      <div className="space-y-6">
        {/* Contact */}
        <fieldset className="rounded-[22px] border border-line bg-white p-5 md:p-6">
          <legend className="px-2 text-[15px] font-bold text-navy-900">{t('contact')}</legend>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label={t('name')} required error={errors.name} htmlFor="name">
              <Input
                id="name"
                name="name"
                autoComplete="name"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                error={Boolean(errors.name)}
              />
            </Field>

            <Field label={t('phone')} required error={errors.phone} htmlFor="phone">
              <PhoneInput
                id="phone"
                name="phone"
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
                error={Boolean(errors.phone)}
              />
            </Field>

            <Field
              label={t('email')}
              error={errors.email}
              htmlFor="email"
              hint={tf('optional')}
            >
              <Input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                dir="ltr"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                error={Boolean(errors.email)}
              />
            </Field>
          </div>
        </fieldset>

        {/* Address */}
        <fieldset className="rounded-[22px] border border-line bg-white p-5 md:p-6">
          <legend className="px-2 text-[15px] font-bold text-navy-900">{t('address')}</legend>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label={t('city')} required error={errors.city} htmlFor="city">
              <Select
                id="city"
                name="city"
                value={form.city}
                onChange={(e) => set('city', e.target.value)}
                error={Boolean(errors.city)}
              >
                <option value="">{t('selectCity')}</option>
                {cities.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label={t('district')} required error={errors.district} htmlFor="district">
              <Input
                id="district"
                name="district"
                autoComplete="address-level3"
                value={form.district}
                onChange={(e) => set('district', e.target.value)}
                error={Boolean(errors.district)}
              />
            </Field>

            <Field label={t('street')} required error={errors.street} htmlFor="street">
              <Input
                id="street"
                name="street"
                autoComplete="address-line1"
                value={form.street}
                onChange={(e) => set('street', e.target.value)}
                error={Boolean(errors.street)}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label={t('buildingNo')} htmlFor="building_no">
                <Input
                  id="building_no"
                  name="building_no"
                  inputMode="numeric"
                  value={form.building_no}
                  onChange={(e) => set('building_no', e.target.value)}
                />
              </Field>
              <Field label={t('postalCode')} error={errors.postal_code} htmlFor="postal_code">
                <Input
                  id="postal_code"
                  name="postal_code"
                  inputMode="numeric"
                  maxLength={5}
                  dir="ltr"
                  value={form.postal_code}
                  onChange={(e) => set('postal_code', e.target.value)}
                  error={Boolean(errors.postal_code)}
                />
              </Field>
            </div>

            <div className="sm:col-span-2">
              <Field label={t('notes')} htmlFor="notes">
                <Textarea
                  id="notes"
                  name="notes"
                  rows={2}
                  maxLength={300}
                  value={form.notes}
                  onChange={(e) => set('notes', e.target.value)}
                />
              </Field>
            </div>
          </div>
        </fieldset>

        {/* Payment. Only methods switched on in site_settings appear. */}
        <fieldset className="rounded-[22px] border border-line bg-white p-5 md:p-6">
          <legend className="px-2 text-[15px] font-bold text-navy-900">{t('payment')}</legend>
          <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-[14px] border-2 border-navy-900 bg-navy-900/[0.03] p-4">
            <input
              type="radio"
              name="payment"
              value="cod"
              defaultChecked
              className="mt-1 size-4 accent-navy-900"
            />
            <Banknote className="mt-0.5 size-5 shrink-0 text-navy-700" aria-hidden />
            <span>
              <span className="block text-[15px] font-bold text-navy-900">{t('cod')}</span>
              <span className="mt-0.5 block text-[13px] text-ink-muted">{t('codBody')}</span>
            </span>
          </label>

          {/*
           * Methods that are prepared but have no provider behind them.
           *
           * Shown greyed rather than hidden: the client wants to see the
           * shape of the finished checkout, and a visitor learns that
           * online payment is coming. They cannot be selected, so nobody
           * can start an order we could not take money for.
           */}
          {pendingMethods.length > 0 ? (
            <div className="mt-3 space-y-2">
              {pendingMethods.map((m) => (
                <div
                  key={m}
                  className="flex items-center gap-3 rounded-[14px] border border-dashed border-line bg-surface/50 p-4 opacity-70"
                >
                  <input
                    type="radio"
                    name="payment"
                    value={m}
                    disabled
                    className="size-4"
                    aria-label={METHOD_LABELS[m][locale]}
                  />
                  <span className="flex-1 text-[15px] font-semibold text-ink-muted">
                    {METHOD_LABELS[m][locale]}
                  </span>
                  <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[12px] font-semibold text-ink-muted">
                    {locale === 'ar' ? 'قريبًا' : 'Coming soon'}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </fieldset>
      </div>

      {/* Summary */}
      <aside className="rounded-[22px] border border-line bg-white p-5 md:p-6 lg:sticky lg:top-24">
        <h2 className="text-[17px] font-bold text-navy-900">{t('summary')}</h2>

        <ul className="mt-4 space-y-2.5 border-b border-line pb-4">
          {cart.lines.map((l) => (
            <li key={l.variantId} className="flex justify-between gap-3 text-[14px]">
              <span className="text-ink-muted">
                <span className="numeric font-bold text-navy-900">{l.qty}×</span>{' '}
                {l.productName[locale]}
              </span>
              <span className="numeric shrink-0 font-semibold text-navy-900">
                {formatPrice(l.lineTotalHalalas, locale)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="mt-4 space-y-2.5 text-[15px]">
          <div className="flex justify-between">
            <dt className="text-ink-muted">{tc('subtotal')}</dt>
            <dd className="numeric font-semibold">{formatPrice(cart.subtotalHalalas, locale)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-muted">{tc('shipping')}</dt>
            <dd className={cn('numeric font-semibold', quote?.freeShipping && 'text-[#0f7a3d]')}>
              {!quote ? '—' : quote.freeShipping ? tc('freeShipping') : formatPrice(totals.shipping, locale)}
            </dd>
          </div>
          {totals.cod > 0 ? (
            <div className="flex justify-between">
              <dt className="text-ink-muted">{tc('codFee')}</dt>
              <dd className="numeric font-semibold">{formatPrice(totals.cod, locale)}</dd>
            </div>
          ) : null}

          <div className="flex justify-between border-t border-line pt-3 text-[18px]">
            <dt className="font-bold text-navy-900">{tc('total')}</dt>
            <dd className="numeric font-extrabold text-navy-900">
              {formatPrice(totals.total, locale)}
            </dd>
          </div>
          <p className="text-[12px] text-ink-muted">
            {tc('vatNote')} ({formatPrice(totals.vat, locale)})
          </p>
        </dl>

        {quote ? (
          <p className="mt-4 flex items-start gap-2 rounded-[12px] bg-surface p-3 text-[13px] text-ink-muted">
            <Truck className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t('estimatedDelivery', { min: quote.etaMin, max: quote.etaMax })}
          </p>
        ) : null}

        <Button type="submit" block size="lg" className="mt-5" disabled={pending || !cart.lines.length}>
          {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
          <span>{pending ? t('placing') : t('placeOrder')}</span>
        </Button>

        {formError ? (
          <p role="alert" className="mt-3 rounded-[12px] bg-danger/10 p-3 text-center text-[13px] font-semibold text-danger">
            {formError}
          </p>
        ) : null}

        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[12px] text-ink-muted">
          <Lock className="size-3" aria-hidden />
          {t('agreeNote')}
        </p>
      </aside>
    </form>
  );
}
