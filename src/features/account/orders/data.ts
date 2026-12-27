import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';

/** The customer's own orders. Scoped by user_id on every query. */

export type AccountOrder = {
  id: string;
  orderNo: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalHalalas: number;
  createdAt: string;
  city: string | null;
  trackingNo: string | null;
  itemCount: number;
};

export async function listOrders(userId: string): Promise<AccountOrder[]> {
  if (!hasSupabase() || !hasServiceRole()) return [];

  const db = adminClient();
  const { data } = await db
    .from('orders')
    .select(
      'id, order_no, status, payment_status, payment_method, total_halalas, created_at, shipping_address',
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50)
    .overrideTypes<
      {
        id: string;
        order_no: string;
        status: string;
        payment_status: string;
        payment_method: string;
        total_halalas: number;
        created_at: string;
        shipping_address: { city?: string } | null;
      }[]
    >();

  if (!data?.length) return [];

  const ids = data.map((o) => o.id);
  const [{ data: items }, { data: shipments }] = await Promise.all([
    db
      .from('order_items')
      .select('order_id, qty')
      .in('order_id', ids)
      .overrideTypes<{ order_id: string; qty: number }[]>(),
    db
      .from('shipments')
      .select('order_id, tracking_no')
      .in('order_id', ids)
      .overrideTypes<{ order_id: string; tracking_no: string | null }[]>(),
  ]);

  const counts = new Map<string, number>();
  for (const i of items ?? []) {
    counts.set(i.order_id, (counts.get(i.order_id) ?? 0) + i.qty);
  }
  const tracking = new Map((shipments ?? []).map((s) => [s.order_id, s.tracking_no]));

  return data.map((o) => ({
    id: o.id,
    orderNo: o.order_no,
    status: o.status,
    paymentStatus: o.payment_status,
    paymentMethod: o.payment_method,
    totalHalalas: o.total_halalas,
    createdAt: o.created_at,
    city: o.shipping_address?.city ?? null,
    trackingNo: tracking.get(o.id) ?? null,
    itemCount: counts.get(o.id) ?? 0,
  }));
}
