import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { CheckCircle2, Package, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { adminClient } from '@/lib/supabase/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';
import { formatPrice } from '@/lib/utils/money';
import { maskPhone } from '@/lib/utils/phone';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'orderResult' });
  return { title: t('thanks'), robots: { index: false } };
}

export default async function OrderPage({
  params,
}: {
  params: Promise<{ locale: string; orderNo: string }>;
}) {
  const { locale, orderNo } = await params;
  setRequestLocale(locale);
  const l = locale as 'ar' | 'en';
  const t = await getTranslations('orderResult');
  const ts = await getTranslations('orderStatus');

  if (!hasSupabase() || !hasServiceRole()) notFound();

  const { data: order } = await adminClient()
    .from('orders')
    .select('order_no, status, total_halalas, contact_phone, contact_name')
    .eq('order_no', orderNo.toUpperCase())
    .maybeSingle()
    .overrideTypes<{
      order_no: string;
      status: string;
      total_halalas: number;
      contact_phone: string;
      contact_name: string;
    } | null>();

  if (!order) notFound();

  return (
    <div className="section">
      <div className="container-site max-w-xl text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-success/15">
          <CheckCircle2 className="size-9 text-[#0f7a3d]" aria-hidden />
        </span>

        <h1 className="mt-5 text-[30px] text-navy-900 md:text-[38px]">{t('thanks')}</h1>
        <p className="mt-2 text-[16px] text-ink-muted">{t('received')}</p>

        <div className="mt-7 rounded-[22px] border border-line bg-white p-6 text-start">
          <dl className="space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[14px] text-ink-muted">{t('orderNo')}</dt>
              <dd className="numeric rounded-full bg-surface px-3.5 py-1 text-[15px] font-extrabold text-navy-900">
                {order.order_no}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[14px] text-ink-muted">
                <Package className="me-1.5 inline size-4 align-text-bottom" aria-hidden />
                {ts(order.status as 'confirmed')}
              </dt>
              <dd className="numeric text-[16px] font-extrabold text-navy-900">
                {formatPrice(order.total_halalas, l)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line pt-3.5">
              <dt className="text-[14px] text-ink-muted">
                <Phone className="me-1.5 inline size-4 align-text-bottom" aria-hidden />
                {order.contact_name}
              </dt>
              {/* Masked, because this page can be reopened from history. */}
              <dd className="numeric text-[14px] text-ink-muted">
                {maskPhone(order.contact_phone)}
              </dd>
            </div>
          </dl>
        </div>

        <p className="mt-5 text-[15px] text-ink-muted">{t('willContact')}</p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/track">{t('trackOrder')}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">{t('backHome')}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
