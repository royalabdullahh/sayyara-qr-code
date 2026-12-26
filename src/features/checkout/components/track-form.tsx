'use client';
import { useState, useTransition } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Loader2, Package, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, PhoneInput } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { trackOrder } from '../actions';
import { formatPrice } from '@/lib/utils/money';
import { formatDate } from '@/lib/utils/date';

type Found = {
  orderNo: string;
  status: string;
  paymentStatus: string;
  totalHalalas: number;
  createdAt: string;
};

/** The six steps an order goes through, in order. */
const FLOW = ['confirmed', 'processing', 'shipped', 'delivered'] as const;

export function TrackForm() {
  const t = useTranslations('track');
  const ts = useTranslations('orderStatus');
  const locale = useLocale() as 'ar' | 'en';

  const [orderNo, setOrderNo] = useState('');
  const [phone, setPhone] = useState('');
  const [pending, start] = useTransition();
  const [found, setFound] = useState<Found | null>(null);
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    setError(null);
    setFound(null);

    start(async () => {
      const res = await trackOrder({ orderNo, phone });
      if (res.ok) setFound(res.data);
      else setError(res.error === 'too_many_requests' ? t('tooMany') : t('notFound'));
    });
  }

  const stepIndex = found ? FLOW.indexOf(found.status as (typeof FLOW)[number]) : -1;

  return (
    <>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label={t('orderNo')} required htmlFor="orderNo">
          <Input
            id="orderNo"
            dir="ltr"
            placeholder="SC-10001"
            value={orderNo}
            onChange={(e) => setOrderNo(e.target.value.toUpperCase())}
          />
        </Field>

        <Field label={t('phone')} required htmlFor="phone">
          <PhoneInput id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>

        <Button type="submit" size="lg" disabled={pending || !orderNo || !phone}>
          {pending ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : (
            <Search className="size-5" aria-hidden />
          )}
          <span>{t('submit')}</span>
        </Button>
      </form>

      {error ? (
        <p role="alert" className="mt-5 rounded-[14px] bg-danger/10 p-4 text-[15px] font-semibold text-danger">
          {error}
        </p>
      ) : null}

      {found ? (
        <div className="mt-7 rounded-[22px] border border-line bg-white p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="numeric text-[18px] font-extrabold text-navy-900">
              {found.orderNo}
            </span>
            <Badge tone={found.status === 'delivered' ? 'success' : 'navy'}>
              {ts(found.status as 'confirmed')}
            </Badge>
          </div>

          <dl className="mt-4 space-y-2 text-[15px]">
            <div className="flex justify-between">
              <dt className="text-ink-muted">{formatDate(found.createdAt, locale)}</dt>
              <dd className="numeric font-bold text-navy-900">
                {formatPrice(found.totalHalalas, locale)}
              </dd>
            </div>
          </dl>

          {/* Progress through the stages, if the order is on the normal path */}
          {stepIndex >= 0 ? (
            <ol className="mt-6 flex gap-1.5">
              {FLOW.map((step, i) => (
                <li key={step} className="flex-1">
                  <div
                    className={
                      i <= stepIndex ? 'h-1.5 rounded-full bg-gold-500' : 'h-1.5 rounded-full bg-line'
                    }
                  />
                  <p
                    className={`mt-2 text-[11px] font-semibold leading-tight ${
                      i <= stepIndex ? 'text-navy-900' : 'text-ink-muted'
                    }`}
                  >
                    {ts(step)}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-5 flex items-center gap-2 text-[14px] text-ink-muted">
              <Package className="size-4" aria-hidden />
              {ts(found.status as 'cancelled')}
            </p>
          )}
        </div>
      ) : null}
    </>
  );
}
