import { config as loadEnv } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

// The worker is a plain Node process, so it does not get Next.js's env
// loading. .env.local holds the real values and wins over .env.
loadEnv({ path: '.env.local' });
loadEnv();

import { mockWhatsApp, mockSms, mockEmail } from './providers/mock';
import {
  sendOnce,
  sendWithFallback,
  ownerOf,
  alertContacts,
  type Db,
} from './messages';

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
      const sessionId = String(event.payload.session_id);

      /*
       * Quiet hours are decided by open_contact_session, in SQL, against the
       * owner's own timezone-aware window. The flag is read here rather than
       * recomputed, so the two can never disagree.
       */
      if (event.payload.quiet === true) {
        console.info(`[worker] ${event.topic} held for quiet hours`);
        return;
      }

      const { data: session } = await sb
        .from('contact_sessions')
        .select('id, tag_id, reason, scanner_locale')
        .eq('id', sessionId)
        .maybeSingle();

      const s = session as {
        id: string;
        tag_id: string;
        reason: string;
        scanner_locale: 'ar' | 'en';
      } | null;
      if (!s) return;

      const owner = await ownerOf(sb as Db, s.tag_id);
      if (!owner) return;

      const { data: reason } = await sb
        .from('contact_reasons')
        .select('message')
        .eq('key', s.reason)
        .maybeSingle();

      const text =
        (reason as { message: { ar: string; en: string } } | null)?.message?.[owner.locale] ??
        s.reason;

      const { data: tag } = await sb
        .from('tags')
        .select('code')
        .eq('id', s.tag_id)
        .maybeSingle();
      const code = (tag as { code: string } | null)?.code ?? '';

      const variables = { reason: text, code, session_id: s.id };
      const link = `${process.env.SITE_URL ?? 'http://localhost:3000'}/${owner.locale}/account/alerts/${s.id}`;

      await sendWithFallback(sb as Db, {
        dedupeKey: `contact:${s.id}`,
        userId: owner.userId,
        sessionId: s.id,
        templateKey: 'contact_opened',
        locale: owner.locale,
        to: owner.phone,
        variables,
        body:
          owner.locale === 'ar'
            ? `${text}\n\nالرد: ${link}`
            : `${text}\n\nReply: ${link}`,
      });

      // Anyone who agreed to normal alerts, such as a spouse who drives it.
      for (const contact of await alertContacts(sb as Db, owner.userId, false)) {
        await sendOnce(sb as Db, {
          dedupeKey: `contact:${s.id}:contact:${contact.phone}`,
          userId: owner.userId,
          sessionId: s.id,
          channel: 'whatsapp',
          templateKey: 'contact_opened_contact',
          locale: owner.locale,
          to: contact.phone,
          variables,
        });
      }

      await sb
        .from('contact_sessions')
        .update({ status: 'delivered', delivered_at: new Date().toISOString() })
        .eq('id', s.id)
        .eq('status', 'open');
      return;
    }

    case 'emergency.raised': {
      const sessionId = String(event.payload.session_id);
      const alertId = String(event.payload.alert_id);

      const { data: alert } = await sb
        .from('emergency_alerts')
        .select('id, tag_id, lat, lng, note')
        .eq('id', alertId)
        .maybeSingle();

      const a = alert as {
        id: string;
        tag_id: string;
        lat: number | null;
        lng: number | null;
        note: string | null;
      } | null;
      if (!a) return;

      const owner = await ownerOf(sb as Db, a.tag_id);
      if (!owner) return;

      const where =
        a.lat != null && a.lng != null
          ? `https://www.google.com/maps/search/?api=1&query=${a.lat},${a.lng}`
          : null;

      const body =
        owner.locale === 'ar'
          ? ['حالة طارئة بخصوص ملصقك.', a.note, where].filter(Boolean).join('\n')
          : ['Emergency reported on your tag.', a.note, where].filter(Boolean).join('\n');

      const variables = { alert_id: a.id, has_location: String(Boolean(where)) };

      /*
       * Both channels at once, quiet hours ignored, and every agreed contact
       * in parallel. An emergency is the one case where the cost of a
       * duplicate buzz is clearly lower than the cost of a missed one.
       */
      const targets: { phone: string; key: string }[] = [
        { phone: owner.phone, key: 'owner' },
        ...(await alertContacts(sb as Db, owner.userId, true)).map((c) => ({
          phone: c.phone,
          key: `contact:${c.phone}`,
        })),
      ];

      await Promise.all(
        targets.flatMap((target) =>
          (['whatsapp', 'sms'] as const).map((channel) =>
            sendOnce(sb as Db, {
              dedupeKey: `emergency:${a.id}:${target.key}:${channel}`,
              userId: owner.userId,
              sessionId,
              channel,
              templateKey: 'emergency',
              locale: owner.locale,
              to: target.phone,
              variables,
              body,
            }),
          ),
        ),
      );
      return;
    }

    case 'contact.consent_requested': {
      const contactId = String(event.payload.contact_id);

      const { data: contact } = await sb
        .from('emergency_contacts')
        .select('id, name, phone_e164, owner_id')
        .eq('id', contactId)
        .maybeSingle();

      const c = contact as {
        id: string;
        name: string;
        phone_e164: string;
        owner_id: string;
      } | null;
      if (!c) return;

      const { data: profile } = await sb
        .from('profiles')
        .select('full_name, locale')
        .eq('id', c.owner_id)
        .maybeSingle();

      const p = profile as { full_name: string | null; locale: 'ar' | 'en' } | null;
      const who = p?.full_name ?? '';
      const locale = p?.locale ?? 'ar';

      // Asking, not telling: the contact has to agree before they are ever
      // messaged about an emergency.
      await sendOnce(sb as Db, {
        dedupeKey: `contact-consent:${c.id}`,
        userId: c.owner_id,
        sessionId: null,
        channel: 'whatsapp',
        templateKey: 'contact_consent',
        locale,
        to: c.phone_e164,
        variables: { owner: who, contact_id: c.id },
        body:
          locale === 'ar'
            ? `أضافك ${who} كجهة طوارئ في SAYYARAQR. هل توافق؟ للرفض أرسل: إيقاف`
            : `${who} added you as an emergency contact on SAYYARAQR. Do you agree? Reply STOP to decline.`,
      });
      return;
    }

    case 'reminder.due': {
      const reminderId = String(event.payload.reminder_id);

      const { data: reminder } = await sb
        .from('reminders')
        .select('id, owner_id, asset_id, kind, due_on')
        .eq('id', reminderId)
        .maybeSingle();

      const r = reminder as {
        id: string;
        owner_id: string;
        asset_id: string;
        kind: string;
        due_on: string;
      } | null;
      if (!r) return;

      const { data: profile } = await sb
        .from('profiles')
        .select('phone_e164, locale')
        .eq('id', r.owner_id)
        .maybeSingle();

      const p = profile as { phone_e164: string | null; locale: 'ar' | 'en' } | null;
      if (!p?.phone_e164) return;

      const { data: asset } = await sb
        .from('assets')
        .select('nickname')
        .eq('id', r.asset_id)
        .maybeSingle();

      const name = (asset as { nickname: string } | null)?.nickname ?? '';

      await sendOnce(sb as Db, {
        dedupeKey: `reminder:${r.id}:${r.due_on}`,
        userId: r.owner_id,
        sessionId: null,
        channel: 'whatsapp',
        templateKey: `reminder_${r.kind}`,
        locale: p.locale ?? 'ar',
        to: p.phone_e164,
        variables: { asset: name, kind: r.kind, due_on: r.due_on },
      });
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
