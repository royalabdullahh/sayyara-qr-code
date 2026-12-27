import { getTranslations, setRequestLocale } from 'next-intl/server';
import { requireStaff } from '@/features/admin/auth/require-staff';
import { getOverview } from '@/features/admin/overview/data';
import { PageHeader, StatTile } from '@/features/admin/components/page-header';
import { StatusBadge } from '@/features/admin/components/status-badge';
import { Icon } from '@/components/ui/icon';
import { formatPrice } from '@/lib/utils/money';
import { formatDateTime } from '@/lib/utils/date';
import { adminClient } from '@/lib/supabase/server';
import { can } from '@/features/admin/auth/roles';
import { cn } from '@/lib/utils/cn';

export const dynamic = 'force-dynamic';

type RecentOrder = {
  id: string;
  order_no: string;
  status: string;
  contact_name: string;
  total_halalas: number;
  created_at: string;
};

export default async function OverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ denied?: string }>;
}) {
  const { locale } = await params;
  const { denied } = await searchParams;
  setRequestLocale(locale);

  const staff = await requireStaff(locale, 'overview.read');
  const t = await getTranslations('admin.overview');
  const ts = await getTranslations('admin.shell');
  const lang = locale === 'ar' ? 'ar' : 'en';

  const o = await getOverview();

  let recent: RecentOrder[] = [];
  if (can(staff.role, 'orders.read')) {
    const { data } = await adminClient()
      .from('orders')
      .select('id, order_no, status, contact_name, total_halalas, created_at')
      .order('created_at', { ascending: false })
      .limit(6);
    recent = (data ?? []) as RecentOrder[];
  }

  const delta = (now: number, before: number) => {
    if (before === 0) return now === 0 ? null : 100;
    return Math.round(((now - before) / before) * 100);
  };

  const tiles = [
    { label: t('sales'), value: formatPrice(o.today.revenue_halalas, lang), d: delta(o.today.revenue_halalas, o.weekAgo.revenue_halalas) },
    { label: t('orders'), value: String(o.today.orders_count), d: delta(o.today.orders_count, o.weekAgo.orders_count) },
    { label: t('activations'), value: String(o.today.activations), d: delta(o.today.activations, o.weekAgo.activations) },
    { label: t('scans'), value: String(o.today.scans), d: delta(o.today.scans, o.weekAgo.scans) },
  ];

  const peak = Math.max(1, ...o.last7.map((d) => d.orders_count));

  return (
    <>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />

      {denied ? (
        <p
          role="alert"
          className="mb-4 rounded-[14px] border border-danger/30 bg-danger/5 px-4 py-3 text-[13.5px] font-semibold text-danger"
        >
          {ts('denied')}
        </p>
      ) : null}

      {/* Anything red first: an open emergency outranks a sales figure. */}
      {o.openEmergencies > 0 ? (
        <a
          href={`/${locale}/admin/abuse`}
          className="mb-4 flex items-center gap-3 rounded-[16px] border border-danger/40 bg-danger/[0.06] px-4 py-3.5 transition-colors hover:bg-danger/[0.1]"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-danger text-white">
            <Icon name="siren" className="size-5" />
          </span>
          <span className="flex-1">
            <span className="block text-[14px] font-extrabold text-danger">{t('openEmergencies')}</span>
            <span className="numeric block text-[12.5px] text-ink-muted">{o.openEmergencies}</span>
          </span>
          <Icon name="back" className="size-4 rotate-180 text-danger flip-rtl" />
        </a>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile) => (
          <StatTile
            key={tile.label}
            label={tile.label}
            value={tile.value}
            hint={
              tile.d === null ? (
                <span className="text-ink-muted/70">—</span>
              ) : (
                <span className={cn('font-semibold', tile.d >= 0 ? 'text-[#0f7a3d]' : 'text-danger')}>
                  {tile.d >= 0 ? '▲' : '▼'} {Math.abs(tile.d)}% <span className="font-normal text-ink-muted">{t('vsLastWeek')}</span>
                </span>
              )
            }
          />
        ))}
      </div>

      {/* Seven days of orders. A plain bar row: no chart library for 7 numbers. */}
      <div className="mt-4 rounded-[16px] border border-line bg-white p-4">
        <p className="mb-3 text-[12px] font-semibold text-ink-muted">{t('last7')}</p>
        <div className="flex h-28 items-end gap-1.5">
          {o.last7.map((d) => (
            <div key={d.day} className="group flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <div
                className="w-full rounded-t-[6px] bg-navy-500/85 transition-colors group-hover:bg-navy-700"
                style={{ height: `${Math.max(4, (d.orders_count / peak) * 100)}%` }}
                title={`${d.day}: ${d.orders_count}`}
              />
              <span className="numeric text-[10px] text-ink-muted">{d.day.slice(8)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label={t('deliveryRate')}
          value={o.deliveryRate === null ? '—' : `${o.deliveryRate}%`}
          tone={o.deliveryRate !== null && o.deliveryRate < 85 ? 'danger' : 'success'}
        />
        <StatTile
          label={t('failedMessages')}
          value={String(o.today.messages_failed)}
          tone={o.today.messages_failed > 0 ? 'danger' : 'default'}
        />
        <StatTile
          label={t('unpaidCod')}
          value={String(o.unpaidCod)}
          tone={o.unpaidCod > 0 ? 'teal' : 'default'}
        />
        <StatTile
          label={t('lowStock')}
          value={String(o.lowStock)}
          tone={o.lowStock > 0 ? 'danger' : 'default'}
        />
      </div>

      {recent.length > 0 ? (
        <div className="mt-5">
          <h2 className="mb-2.5 text-[15px] font-extrabold text-navy-900">{t('recentOrders')}</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-[16px] border border-line bg-white">
            {recent.map((r) => (
              <li key={r.id}>
                <a
                  href={`/${locale}/admin/orders/${r.id}`}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface/50"
                >
                  <span className="numeric w-24 shrink-0 text-[13.5px] font-bold text-navy-900">
                    {r.order_no}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] text-ink-muted">{r.contact_name}</span>
                  <StatusBadge status={r.status} />
                  <span className="numeric hidden w-24 shrink-0 text-end text-[13px] font-semibold text-navy-900 sm:block">
                    {formatPrice(r.total_halalas, lang)}
                  </span>
                  <span className="numeric hidden w-36 shrink-0 text-end text-[12px] text-ink-muted lg:block">
                    {formatDateTime(r.created_at, lang)}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}
