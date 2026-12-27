import type { SupabaseClient } from '@supabase/supabase-js';
import { mockWhatsApp, mockSms } from './providers/mock';

/**
 * Sending an alert, once.
 *
 * Every send is written to notifications with its dedupe_key BEFORE the
 * provider is called. The column is unique, so a retried job that already
 * sent the message loses the insert and stops — which is what makes a retry
 * safe rather than a second buzz on someone's phone at 2am.
 */

/**
 * Untyped on purpose, like adminClient() in the app: the worker reaches
 * tables the generated public types do not model (notifications, outbox,
 * emergency contacts). Each query states the shape it expects locally.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = SupabaseClient<any, 'public', any>;

export type SendPlan = {
  dedupeKey: string;
  userId: string | null;
  sessionId: string | null;
  orderId?: string | null;
  channel: 'whatsapp' | 'sms' | 'email';
  templateKey: string;
  locale: 'ar' | 'en';
  to: string;
  variables: Record<string, string>;
  body?: string;
};

/**
 * Claims the right to send, by inserting the notification row.
 * Returns null when another attempt already has it.
 */
async function claim(db: Db, plan: SendPlan): Promise<string | null> {
  const { data, error } = await db
    .from('notifications')
    .insert({
      dedupe_key: plan.dedupeKey,
      user_id: plan.userId,
      session_id: plan.sessionId,
      order_id: plan.orderId ?? null,
      channel: plan.channel,
      template_key: plan.templateKey,
      // No phone numbers and no medical data here: the schema says so, and
      // this payload is read by staff in the admin.
      payload: { locale: plan.locale, ...plan.variables },
      status: 'sending',
    })
    .select('id')
    .single();

  if (error) {
    // 23505 is the unique violation on dedupe_key: already sent or sending.
    if (error.code === '23505') return null;
    console.error('[worker] could not claim notification', error.message);
    return null;
  }
  return (data as { id: string }).id;
}

async function finish(
  db: Db,
  id: string,
  status: 'sent' | 'failed',
  providerMessageId?: string,
  error?: string,
): Promise<void> {
  await db
    .from('notifications')
    .update({
      status,
      provider_message_id: providerMessageId ?? null,
      last_error: error ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
}

/** Sends one message, or does nothing if it has already gone. */
export async function sendOnce(db: Db, plan: SendPlan): Promise<boolean> {
  const id = await claim(db, plan);
  if (!id) return false;

  const provider = plan.channel === 'whatsapp' ? mockWhatsApp : mockSms;

  try {
    const result = await provider.send({
      to: plan.to,
      templateKey: plan.templateKey,
      locale: plan.locale,
      variables: plan.variables,
      body: plan.body,
    });

    if (result.ok) {
      await finish(db, id, 'sent', result.providerMessageId);
      return true;
    }
    await finish(db, id, 'failed', undefined, result.error);
    return false;
  } catch (e) {
    await finish(db, id, 'failed', undefined, e instanceof Error ? e.message : 'unknown');
    return false;
  }
}

/**
 * WhatsApp, then SMS if it did not arrive.
 *
 * The fallback is not instant: WhatsApp usually reports delivery within a
 * few seconds, and sending both every time would double the cost and buzz
 * twice. Sixty seconds is the agreed wait.
 */
export async function sendWithFallback(
  db: Db,
  base: Omit<SendPlan, 'channel' | 'dedupeKey'> & { dedupeKey: string },
): Promise<void> {
  const whatsappSent = await sendOnce(db, {
    ...base,
    channel: 'whatsapp',
    dedupeKey: `${base.dedupeKey}:whatsapp`,
  });

  if (!whatsappSent) {
    // The claim failed (already sent) or the provider refused. Either way
    // the SMS attempt is itself deduped, so this is safe to run.
    await sendOnce(db, {
      ...base,
      channel: 'sms',
      dedupeKey: `${base.dedupeKey}:sms`,
    });
    return;
  }

  // Check back later; another process may also be waiting, which is why the
  // SMS send is deduped rather than guarded by this timer.
  setTimeout(() => {
    void (async () => {
      const { data } = await db
        .from('notifications')
        .select('status')
        .eq('dedupe_key', `${base.dedupeKey}:whatsapp`)
        .maybeSingle();

      const status = (data as { status: string } | null)?.status;
      if (status === 'delivered' || status === 'read') return;

      await sendOnce(db, {
        ...base,
        channel: 'sms',
        dedupeKey: `${base.dedupeKey}:sms`,
      });
    })();
  }, 60_000).unref?.();
}

/** The owner's phone and language for a tag. */
export async function ownerOf(
  db: Db,
  tagId: string,
): Promise<{ userId: string; phone: string; locale: 'ar' | 'en'; whatsapp: boolean } | null> {
  const { data: tag } = await db
    .from('tags')
    .select('owner_id')
    .eq('id', tagId)
    .maybeSingle();

  const ownerId = (tag as { owner_id: string | null } | null)?.owner_id;
  if (!ownerId) return null;

  const { data: profile } = await db
    .from('profiles')
    .select('phone_e164, locale, whatsapp_enabled')
    .eq('id', ownerId)
    .maybeSingle();

  const p = profile as {
    phone_e164: string | null;
    locale: 'ar' | 'en';
    whatsapp_enabled: boolean;
  } | null;

  if (!p?.phone_e164) return null;
  return {
    userId: ownerId,
    phone: p.phone_e164,
    locale: p.locale ?? 'ar',
    whatsapp: p.whatsapp_enabled,
  };
}

/** Contacts who agreed to receive the owner's normal alerts. */
export async function alertContacts(
  db: Db,
  ownerId: string,
  emergencyOnly: boolean,
): Promise<{ name: string; phone: string }[]> {
  let query = db
    .from('emergency_contacts')
    .select('name, phone_e164, gets_normal_alerts')
    .eq('owner_id', ownerId)
    .not('verified_at', 'is', null)
    .is('opted_out_at', null)
    .order('priority');

  if (!emergencyOnly) query = query.eq('gets_normal_alerts', true);

  const { data } = await query;
  return ((data ?? []) as { name: string; phone_e164: string }[]).map((c) => ({
    name: c.name,
    phone: c.phone_e164,
  }));
}
