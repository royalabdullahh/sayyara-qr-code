import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { can, type Role } from '../auth/roles';
import type { Alert } from '../components/topbar';

/**
 * What needs a person's attention right now, for the bell in the header.
 *
 * Counts only, and only the ones this role could act on: a number nobody
 * may open is noise. Each one is a HEAD request, so the bell costs no rows.
 * A failed count returns 0 rather than breaking the whole page: the bell is
 * an aid, not the reason the dashboard loads.
 */

type Filter = { column: string; op: 'eq' | 'is' | 'gte'; value: string | number | null };

async function countRows(table: string, filters: Filter[]): Promise<number> {
  try {
    let q = adminClient().from(table).select('*', { count: 'exact', head: true });
    for (const f of filters) {
      if (f.op === 'eq') q = q.eq(f.column, f.value);
      else if (f.op === 'is') q = q.is(f.column, f.value as null);
      else q = q.gte(f.column, f.value);
    }
    const { count } = await q;
    return count ?? 0;
  } catch {
    return 0;
  }
}

export async function alertsFor(role: Role, locale: string): Promise<Alert[]> {
  const ar = locale === 'ar';
  const wanted: {
    key: string;
    permission: Parameters<typeof can>[1];
    table: string;
    filters: Filter[];
    href: string;
    tone: Alert['tone'];
    label: [string, string];
  }[] = [
    {
      key: 'emergencies',
      permission: 'abuse.read',
      table: 'emergency_alerts',
      filters: [{ column: 'resolved_at', op: 'is', value: null }],
      href: '/abuse',
      tone: 'danger',
      label: ['طوارئ مفتوحة', 'Open emergencies'],
    },
    {
      key: 'toPack',
      permission: 'orders.read',
      table: 'orders',
      filters: [{ column: 'status', op: 'eq', value: 'confirmed' }],
      href: '/orders?status=confirmed',
      tone: 'gold',
      label: ['طلبات بانتظار التعبئة', 'Orders to pack'],
    },
    {
      key: 'tickets',
      permission: 'tickets.read',
      table: 'support_tickets',
      filters: [{ column: 'status', op: 'eq', value: 'new' }],
      href: '/tickets',
      tone: 'teal',
      label: ['تذاكر دعم جديدة', 'New support tickets'],
    },
    {
      key: 'reviews',
      permission: 'reviews.moderate',
      table: 'reviews',
      filters: [{ column: 'status', op: 'eq', value: 'pending' }],
      href: '/reviews',
      tone: 'teal',
      label: ['تقييمات بانتظار المراجعة', 'Reviews to check'],
    },
    {
      key: 'jobs',
      permission: 'jobs.retry',
      table: 'outbox_events',
      filters: [
        { column: 'processed_at', op: 'is', value: null },
        { column: 'attempts', op: 'gte', value: 20 },
      ],
      href: '/jobs',
      tone: 'danger',
      label: ['مهام فاشلة', 'Failed jobs'],
    },
  ];

  const allowed = wanted.filter((w) => can(role, w.permission));
  const counts = await Promise.all(allowed.map((w) => countRows(w.table, w.filters)));

  return allowed
    .map((w, i) => ({
      key: w.key,
      label: ar ? w.label[0] : w.label[1],
      href: w.href,
      count: counts[i]!,
      tone: w.tone,
    }))
    .filter((a) => a.count > 0);
}
