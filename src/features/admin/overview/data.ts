import 'server-only';
import { adminClient } from '@/lib/supabase/server';

/**
 * The overview reads daily_stats, which refresh_daily_stats() fills, rather
 * than counting the live tables: the figures are the same ones the reports
 * use, and the page costs one small indexed range scan however big the
 * system gets.
 */

export type DayRow = {
  day: string;
  orders_count: number;
  revenue_halalas: number;
  activations: number;
  scans: number;
  alerts: number;
  emergencies: number;
  messages_sent: number;
  messages_failed: number;
};

export type Overview = {
  today: DayRow;
  weekAgo: DayRow;
  last7: DayRow[];
  deliveryRate: number | null;
  openEmergencies: number;
  unpaidCod: number;
  lowStock: number;
  failedJobs: number;
};

const EMPTY = (day: string): DayRow => ({
  day,
  orders_count: 0,
  revenue_halalas: 0,
  activations: 0,
  scans: 0,
  alerts: 0,
  emergencies: 0,
  messages_sent: 0,
  messages_failed: 0,
});

/** Today in Riyadh, as YYYY-MM-DD. The business day is never the server's. */
export function riyadhToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date());
}

function daysBack(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

export async function getOverview(): Promise<Overview> {
  const sb = adminClient();
  const today = riyadhToday();
  const from = daysBack(today, 7);

  // Today's row is only as fresh as the last refresh; ask for one now so a
  // dashboard opened at 09:00 does not show yesterday evening's numbers.
  await sb.rpc('refresh_daily_stats', { p_day: today }).then(
    () => undefined,
    () => undefined, // a failed refresh must not blank the page
  );

  const { data: stats } = await sb
    .from('daily_stats')
    .select('*')
    .gte('day', from)
    .lte('day', today)
    .order('day', { ascending: true });

  const rows = (stats ?? []) as DayRow[];
  const byDay = new Map(rows.map((r) => [r.day, r]));

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const day = daysBack(today, 6 - i);
    return byDay.get(day) ?? EMPTY(day);
  });

  const [delivered, shippedPlus, emergencies, unpaid, low, jobs] = await Promise.all([
    countRows('orders', [['eq', 'status', 'delivered']]),
    countRows('orders', [['in', 'status', ['shipped', 'delivered', 'returned']]]),
    countRows('emergency_alerts', [['is', 'resolved_at', null]]),
    countRows('orders', [
      ['eq', 'payment_method', 'cod'],
      ['eq', 'payment_status', 'pending'],
      ['in', 'status', ['shipped', 'delivered']],
    ]),
    lowStockCount(sb),
    countRows('outbox_events', [
      ['is', 'processed_at', null],
      ['gte', 'attempts', 20],
    ]),
  ]);

  return {
    today: byDay.get(today) ?? EMPTY(today),
    weekAgo:
      byDay.get(daysBack(today, 7)) ??
      (await oneDay(sb, daysBack(today, 7))) ??
      EMPTY(daysBack(today, 7)),
    last7,
    deliveryRate: shippedPlus > 0 ? Math.round((delivered / shippedPlus) * 100) : null,
    openEmergencies: emergencies,
    unpaidCod: unpaid,
    lowStock: low,
    failedJobs: jobs,
  };
}

type Filter =
  | ['eq', string, string | number]
  | ['is', string, null]
  | ['gte', string, string | number]
  | ['in', string, (string | number)[]];

/**
 * A HEAD count with filters. Returns 0 rather than throwing: a figure that
 * cannot be read is worth less than a dashboard that fails to open.
 */
async function countRows(table: string, filters: Filter[]): Promise<number> {
  try {
    let q = adminClient().from(table).select('*', { count: 'exact', head: true });
    for (const f of filters) {
      if (f[0] === 'eq') q = q.eq(f[1], f[2]);
      else if (f[0] === 'is') q = q.is(f[1], f[2]);
      else if (f[0] === 'gte') q = q.gte(f[1], f[2]);
      else q = q.in(f[1], f[2]);
    }
    const { count } = await q;
    return count ?? 0;
  } catch {
    return 0;
  }
}

async function oneDay(sb: ReturnType<typeof adminClient>, day: string): Promise<DayRow | null> {
  const { data } = await sb.from('daily_stats').select('*').eq('day', day).maybeSingle();
  return (data as DayRow | null) ?? null;
}

/** Variants at or under their own warning level. */
async function lowStockCount(sb: ReturnType<typeof adminClient>): Promise<number> {
  try {
    const { data } = await sb
      .from('product_variants')
      .select('stock_qty, low_stock_at, is_active')
      .eq('is_active', true);
    const rows = (data ?? []) as { stock_qty: number; low_stock_at: number }[];
    return rows.filter((r) => r.stock_qty <= r.low_stock_at).length;
  } catch {
    return 0;
  }
}
