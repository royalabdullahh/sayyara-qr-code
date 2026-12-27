'use server';
import { z } from 'zod';
import { adminClient } from '@/lib/supabase/server';
import { adminAction, ok } from '../auth/action';
import { toE164Saudi } from '@/lib/utils/phone';

/**
 * The quick search in the header: an order number, a tag code or a phone.
 *
 * It does not guess which one was typed — it asks for all three and
 * labels what comes back, because "1234" is a plausible fragment of any
 * of them and a wrong guess is worse than three cheap indexed lookups.
 */

export type QuickHit = {
  kind: 'order' | 'tag' | 'customer';
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  icon: string;
};

export const quickSearch = adminAction({
  permission: 'overview.read',
  name: 'search.quick',
  input: z.object({ q: z.string().min(2).max(60) }),
  handler: async ({ q }, staff) => {
    const sb = adminClient();
    const term = q.trim();
    const hits: QuickHit[] = [];

    // A phone may be typed as 05…, 5…, or +966…; search the stored form too.
    const e164 = toE164Saudi(term);
    const like = `%${term.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;

    const canOrders = staff.role === 'super_admin' || ['operations', 'support', 'finance'].includes(staff.role);
    const canTags = staff.role === 'super_admin' || ['operations', 'support'].includes(staff.role);

    if (canOrders) {
      const filter = e164
        ? `order_no.ilike.${like},contact_name.ilike.${like},contact_phone.ilike.%${e164}%`
        : `order_no.ilike.${like},contact_name.ilike.${like},contact_phone.ilike.${like}`;
      const { data } = await sb
        .from('orders')
        .select('id, order_no, contact_name, status')
        .or(filter)
        .order('created_at', { ascending: false })
        .limit(5);

      for (const o of (data ?? []) as { id: string; order_no: string; contact_name: string; status: string }[]) {
        hits.push({
          kind: 'order',
          id: o.id,
          title: o.order_no,
          subtitle: o.contact_name,
          href: `/orders/${o.id}`,
          icon: 'package',
        });
      }
    }

    if (canTags) {
      const { data } = await sb
        .from('tags')
        .select('id, code, type, status')
        .ilike('code', `%${term.toUpperCase().replace(/[%_\\]/g, (m) => `\\${m}`)}%`)
        .order('created_at', { ascending: false })
        .limit(5);

      for (const tg of (data ?? []) as { id: string; code: string; type: string; status: string }[]) {
        hits.push({
          kind: 'tag',
          id: tg.id,
          title: tg.code,
          subtitle: tg.type,
          href: `/tags/${tg.id}`,
          icon: 'qr',
        });
      }
    }

    return ok(hits);
  },
});
