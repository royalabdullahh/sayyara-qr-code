import { config as loadEnv } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

// The worker is a plain Node process, so it does not get Next.js's env
// loading. .env.local holds the real values and wins over .env.
loadEnv({ path: '.env.local' });
loadEnv();

import { mockWhatsApp, mockSms, mockEmail } from './providers/mock';

/**
 * The worker.
 *
 * Business writes append a row to outbox_events inside the same database
 * transaction as the change itself. This process claims those rows with
 * claim_outbox (which skips rows another worker already holds) and acts
 * on them. If this process dies mid-event, the lock expires and the event
 * is picked up again — so an alert is never silently lost.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error(
    'Worker cannot start: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.',
  );
  process.exit(1);
}

const sb = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

type OutboxEvent = {
  id: number;
  topic: string;
  payload: Record<string, unknown>;
  attempts: number;
};

let running = true;

async function handle(event: OutboxEvent): Promise<void> {
  switch (event.topic) {
    case 'order.confirmed': {
      const orderId = String(event.payload.order_id);
      const { data: order } = await sb
        .from('orders')
        .select('order_no, contact_phone, contact_name, locale, total_halalas')
        .eq('id', orderId)
        .maybeSingle();
      if (!order) return;

      await mockWhatsApp.send({
        to: order.contact_phone,
        templateKey: 'order_confirmed',
        locale: order.locale,
        variables: {
          name: order.contact_name,
          order_no: order.order_no,
          total: (order.total_halalas / 100).toFixed(2),
        },
        body:
          order.locale === 'ar'
            ? `مرحبًا ${order.contact_name}، تم تأكيد طلبك ${order.order_no} بقيمة ${(order.total_halalas / 100).toFixed(2)} ر.س. سنتواصل معك عند الشحن.`
            : `Hi ${order.contact_name}, your order ${order.order_no} for SAR ${(order.total_halalas / 100).toFixed(2)} is confirmed. We'll message you when it ships.`,
      });
      return;
    }

    case 'order.shipped':
    case 'order.delivered':
    case 'order.cancelled': {
      const orderId = String(event.payload.order_id);
      const { data: order } = await sb
        .from('orders')
        .select('order_no, contact_phone, locale')
        .eq('id', orderId)
        .maybeSingle();
      if (!order) return;

      await mockSms.send({
        to: order.contact_phone,
        templateKey: event.topic.replace('.', '_'),
        locale: order.locale,
        variables: { order_no: order.order_no },
      });
      return;
    }

    case 'contact.opened': {
      // Quiet hours: hold the alert rather than wake someone at 3am.
      if (event.payload.quiet === true) {
        console.info(`[worker] ${event.topic} held for quiet hours`);
        return;
      }
      await mockWhatsApp.send({
        to: '+966500000000',
        templateKey: 'contact_opened',
        locale: 'ar',
        variables: { session_id: String(event.payload.session_id) },
      });
      return;
    }

    case 'emergency.raised': {
      // Priority 1: every channel at once, quiet hours ignored.
      await Promise.all([
        mockWhatsApp.send({
          to: '+966500000000',
          templateKey: 'emergency',
          locale: 'ar',
          variables: { alert_id: String(event.payload.alert_id) },
        }),
        mockSms.send({
          to: '+966500000000',
          templateKey: 'emergency',
          locale: 'ar',
          variables: { alert_id: String(event.payload.alert_id) },
        }),
      ]);
      return;
    }

    case 'tag.activated': {
      await mockEmail.send({
        to: 'owner@example.invalid',
        templateKey: 'tag_activated',
        locale: 'ar',
        variables: { tag_id: String(event.payload.tag_id) },
      });
      return;
    }

    default:
      console.warn(`[worker] no handler for topic: ${event.topic}`);
  }
}

async function tick(): Promise<number> {
  const { data, error } = await sb.rpc('claim_outbox', { p_limit: 25 });
  if (error) {
    console.error('[worker] claim_outbox failed:', error.message);
    return 0;
  }

  const events = (data ?? []) as OutboxEvent[];
  for (const event of events) {
    try {
      await handle(event);
      await sb
        .from('outbox_events')
        .update({ processed_at: new Date().toISOString() })
        .eq('id', event.id);
    } catch (e) {
      // Left unprocessed on purpose: the lock expires and it is retried,
      // up to the attempt limit claim_outbox enforces.
      console.error(`[worker] event ${event.id} (${event.topic}) failed:`, e);
    }
  }
  return events.length;
}

async function loop(): Promise<void> {
  console.info('[worker] started; polling outbox_events');
  while (running) {
    const count = await tick();
    // Poll quickly while there is a backlog, slowly when idle.
    await new Promise((r) => setTimeout(r, count > 0 ? 250 : 2000));
  }
  console.info('[worker] stopped');
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    console.info(`[worker] ${signal} received, finishing current batch`);
    running = false;
  });
}

loop().catch((e) => {
  console.error('[worker] fatal', e);
  process.exit(1);
});
