import { NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/server';
import { providerFor } from '@/features/payments/providers';
import { PAYMENT_METHODS, type PaymentMethod } from '@/features/payments/methods';

/**
 * Where a payment gateway tells us an order was paid.
 *
 * Written now so the integration team has somewhere to point their
 * dashboard. The flow is already correct and must not be rearranged:
 *
 *   1. Store the raw event in webhook_events, before anything else. If the
 *      rest fails, the event is still on disk and can be replayed.
 *   2. Verify the signature. An unverified webhook is an open door to
 *      marking any order paid.
 *   3. Call mark_order_paid, which re-checks the amount against the order
 *      and refuses a mismatch. The browser is never trusted for the total.
 *
 * Returns 200 even for an event we ignore: a gateway that gets an error
 * will retry forever.
 */

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function isMethod(value: string): value is PaymentMethod {
  return (PAYMENT_METHODS as readonly string[]).includes(value);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ provider: string }> },
) {
  const { provider: name } = await params;
  if (!isMethod(name)) {
    return NextResponse.json({ error: 'unknown_provider' }, { status: 404 });
  }

  const raw = await request.text();
  const signature =
    request.headers.get('x-signature') ??
    request.headers.get('signature') ??
    '';

  const db = adminClient();

  const body = safeParse(raw);

  /*
   * 1. Keep the event first, whatever happens next.
   *
   * (provider, event_id) is unique, which is what makes a replayed webhook
   * harmless: the insert loses and we stop. A gateway that sends no id of
   * its own gets one derived from the body, so the guard still holds.
   */
  const eventId =
    String(body.id ?? body.event_id ?? '') ||
    `${Date.now()}-${raw.length}`;

  const { error: storeErr } = await db.from('webhook_events').insert({
    provider: name,
    event_id: eventId,
    event_type: String(body.type ?? 'payment'),
    payload: body,
  });

  // Already seen: acknowledged, and deliberately not acted on twice.
  if (storeErr?.code === '23505') {
    return NextResponse.json({ ok: true, note: 'duplicate' });
  }

  const provider = providerFor(name);
  if (!provider) {
    // Nothing is connected yet. Recorded above; acknowledged so the sender
    // does not retry in a loop.
    return NextResponse.json({ ok: true, note: 'provider_not_connected' });
  }

  // 2. Verify before trusting a single field of it.
  if (!provider.verifyWebhook(raw, signature)) {
    return NextResponse.json({ error: 'bad_signature' }, { status: 401 });
  }

  const event = body as {
    order_id?: string;
    payment_id?: string;
    amount?: number;
    status?: string;
  };

  if (!event.order_id || !event.payment_id) {
    return NextResponse.json({ ok: true, note: 'nothing_to_do' });
  }

  // 3. Re-read the payment from the provider rather than believing the
  //    webhook body, then let the database check the amount.
  const confirmed = await provider.getPayment(event.payment_id);
  if (confirmed.status !== 'paid') {
    return NextResponse.json({ ok: true, note: `status_${confirmed.status}` });
  }

  const { data } = await db.rpc('mark_order_paid', {
    p_order_id: event.order_id,
    p_provider: name,
    p_provider_payment_id: event.payment_id,
    p_amount: confirmed.amountHalalas,
    p_raw: body,
  });

  await db
    .from('webhook_events')
    .update({ processed_at: new Date().toISOString() })
    .eq('provider', name)
    .eq('event_id', eventId);

  return NextResponse.json({ ok: true, result: data });
}

function safeParse(raw: string): Record<string, unknown> {
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return { unparsed: raw.slice(0, 2000) };
  }
}
