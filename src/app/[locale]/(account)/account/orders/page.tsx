import Link from 'next/link';
import { setRequestLocale } from 'next-intl/server';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/utils/money';
import { formatDate } from '@/lib/utils/date';
import { requireAccount } from '@/features/account/auth/session';
import { listOrders } from '@/features/account/orders/data';

const STATUS: Record<string, { ar: string; en: string; tone: string }> = {
  pending_payment: { ar: 'بانتظار الدفع', en: 'Awaiting payment', tone: 'bg-gold-100 text-navy-800' },
  confirmed: { ar: 'مؤكّد', en: 'Confirmed', tone: 'bg-teal/15 text-teal' },
  processing: { ar: 'قيد التجهيز', en: 'Being packed', tone: 'bg-teal/15 text-teal' },
  shipped: { ar: 'تم الشحن', en: 'Shipped', tone: 'bg-navy-900 text-white' },
  delivered: { ar: 'تم التوصيل', en: 'Delivered', tone: 'bg-success/15 text-[#0f7a3d]' },
  cancelled: { ar: 'ملغي', en: 'Cancelled', tone: 'bg-surface text-ink-muted' },
  returned: { ar: 'مُرتجع', en: 'Returned', tone: 'bg-surface text-ink-muted' },
  refunded: { ar: 'مُسترد', en: 'Refunded', tone: 'bg-surface text-ink-muted' },
};

export default async function OrdersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const account = await requireAccount(locale);
  const lang = locale === 'en' ? 'en' : 'ar';
  const ar = lang === 'ar';
  const orders = await listOrders(account.userId);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-navy-900">
        {ar ? 'طلباتي' : 'My orders'}
      </h1>

      {orders.length === 0 ? (
        <div className="rounded-[22px] border border-line bg-white p-8 text-center">
          <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-surface text-navy-600">
            <Icon name="package" className="size-7" />
          </span>
          <p className="text-[15px] text-ink-muted">
            {ar ? 'لا توجد طلبات بعد.' : 'No orders yet.'}
          </p>
          <div className="mt-5">
            <Button asChild size="lg">
              <Link href={`/${locale}/shop`}>{ar ? 'تصفّح المتجر' : 'Browse the shop'}</Link>
            </Button>
          </div>
        </div>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => {
            const status = STATUS[o.status] ?? {
              ar: o.status,
              en: o.status,
              tone: 'bg-surface text-ink-muted',
            };
            return (
              <li key={o.id}>
                <Link
                  href={`/${locale}/order/${o.orderNo}`}
                  className="block rounded-[20px] border border-line bg-white p-4 transition-all hover:border-line-strong hover:shadow-lift"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="numeric font-bold text-navy-900" dir="ltr">
                        {o.orderNo}
                      </p>
                      <p className="mt-0.5 text-[13px] text-ink-muted">
                        {formatDate(o.createdAt, lang)}
                        {o.city ? ` · ${o.city}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold ${status.tone}`}
                    >
                      {ar ? status.ar : status.en}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
                    <span className="text-[13px] text-ink-muted">
                      {o.itemCount} {ar ? 'قطعة' : o.itemCount === 1 ? 'item' : 'items'}
                    </span>
                    <span className="numeric font-bold text-navy-900">
                      {formatPrice(o.totalHalalas, lang)}
                    </span>
                  </div>

                  {o.trackingNo ? (
                    <p className="numeric mt-2 text-[13px] text-teal" dir="ltr">
                      <Icon name="truck" className="me-1 inline size-3.5" />
                      {o.trackingNo}
                    </p>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
