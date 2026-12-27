'use server';
import { z } from 'zod';
import { cookies } from 'next/headers';
import { userClient, adminClient } from '@/lib/supabase/server';
import {
  audit,
  callerIp,
  fail,
  ok,
  rateLimit,
  verifyTurnstile,
  type ActionResult,
} from '@/lib/action';
import { toE164Saudi } from '@/lib/utils/phone';
import { POLICY_VERSION, isInternalPath } from './session';
import { mergeGuestCart } from './merge';

/**
 * Phone sign-in. No password anywhere in the customer portal: a password is
 * one more thing to lose, and every person here already has the phone the
 * tag alerts go to.
 */

const sendInput = z.object({
  phone: z.string().min(6),
  turnstileToken: z.string().optional(),
});

/**
 * Three limits, because they stop three different things: one number being
 * hammered, one number being used to burn credit, and one machine walking
 * through a range of numbers.
 */
export async function sendCode(raw: unknown): Promise<ActionResult<{ phone: string }>> {
  const parsed = sendInput.safeParse(raw);
  if (!parsed.success) return fail('bad_phone', 'phone');

  const phone = toE164Saudi(parsed.data.phone);
  if (!phone) return fail('bad_phone', 'phone');

  if (!(await verifyTurnstile(parsed.data.turnstileToken))) return fail('turnstile');

  const ip = await callerIp();
  if (!rateLimit(`otp:min:${phone}`, 1, 60_000).allowed) return fail('too_soon');
  if (!rateLimit(`otp:hour:${phone}`, 5, 60 * 60_000).allowed) return fail('too_many_for_number');
  if (!rateLimit(`otp:ip:${ip}`, 20, 60 * 60_000).allowed) return fail('too_many_for_ip');

  const sb = await userClient();
  const { error } = await sb.auth.signInWithOtp({
    phone,
    options: { shouldCreateUser: true },
  });

  if (error) {
    console.error('[account] sendCode failed:', error.message);
    // Never say whether the number is known: that would turn this form into
    // a way of finding out who is a customer.
    return fail('send_failed');
  }

  return ok({ phone });
}

const verifyInput = z.object({
  phone: z.string().min(6),
  code: z.string().regex(/^\d{4,8}$/),
  next: z.string().optional(),
});

export async function verifyCode(
  raw: unknown,
): Promise<ActionResult<{ next: string; isNew: boolean }>> {
  const parsed = verifyInput.safeParse(raw);
  if (!parsed.success) return fail('bad_code', 'code');

  const phone = toE164Saudi(parsed.data.phone);
  if (!phone) return fail('bad_phone', 'phone');

  const ip = await callerIp();
  // Tighter than sending: this is the one that guesses a six-digit secret.
  if (!rateLimit(`otp:verify:${phone}`, 8, 15 * 60_000).allowed) return fail('too_many_attempts');
  if (!rateLimit(`otp:verify:ip:${ip}`, 30, 60 * 60_000).allowed) return fail('too_many_attempts');

  const sb = await userClient();
  const { data, error } = await sb.auth.verifyOtp({
    phone,
    token: parsed.data.code,
    type: 'sms',
  });

  if (error || !data.user) return fail('bad_code', 'code');

  const db = adminClient();

  // handle_new_user creates the profile row on sign-up. Make sure the phone
  // is on it either way: everything else keys off phone_e164.
  const { data: before } = await db
    .from('profiles')
    .select('id, phone_e164')
    .eq('id', data.user.id)
    .maybeSingle<{ id: string; phone_e164: string | null }>();

  await db
    .from('profiles')
    .upsert({ id: data.user.id, phone_e164: phone }, { onConflict: 'id' });

  // Orders placed as a guest with this same number now belong to the account.
  const [, claimed] = await Promise.all([
    mergeGuestCart(data.user.id),
    db
      .from('orders')
      .update({ user_id: data.user.id })
      .eq('contact_phone', phone)
      .is('user_id', null)
      .select('id'),
  ]);

  await audit({
    action: 'account.signed_in',
    entity: 'profiles',
    entityId: data.user.id,
    actorId: data.user.id,
    changes: { claimed_orders: claimed.data?.length ?? 0 },
  });

  const isNew = !before?.phone_e164;
  const next =
    parsed.data.next && isInternalPath(parsed.data.next) ? parsed.data.next : '';

  return ok({ next, isNew });
}

const consentInput = z.object({
  privacy: z.literal(true),
  marketing: z.boolean().default(false),
  locale: z.enum(['ar', 'en']),
  name: z.string().trim().max(120).optional(),
});

/** First login: accept the terms, and optionally give a name. */
export async function acceptConsent(raw: unknown): Promise<ActionResult<null>> {
  const parsed = consentInput.safeParse(raw);
  if (!parsed.success) return fail('consent_required', 'privacy');

  const sb = await userClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return fail('not_signed_in');

  const db = adminClient();
  const userId = auth.user.id;

  // privacy_policy and terms are separate kinds in the schema; accepting the
  // form accepts both, and each is recorded on its own so either can be
  // withdrawn later without the other.
  const rows = [
    { kind: 'privacy_policy' as const },
    { kind: 'terms' as const },
    ...(parsed.data.marketing ? [{ kind: 'marketing' as const }] : []),
  ].map((r) => ({
    user_id: userId,
    kind: r.kind,
    policy_version: POLICY_VERSION,
    locale: parsed.data.locale,
  }));

  await db.from('consents').insert(rows);
  await db
    .from('profiles')
    .update({
      locale: parsed.data.locale,
      marketing_opt_in: parsed.data.marketing,
      ...(parsed.data.name ? { full_name: parsed.data.name } : {}),
    })
    .eq('id', userId);

  await audit({
    action: 'account.consented',
    entity: 'consents',
    entityId: userId,
    actorId: userId,
    changes: { version: POLICY_VERSION, marketing: parsed.data.marketing },
  });

  return ok(null);
}

export async function signOut(): Promise<ActionResult<null>> {
  const sb = await userClient();
  await sb.auth.signOut();
  // The guest cart cookie belongs to the browser, not the account; leaving
  // it would hand the next person this device's cart.
  (await cookies()).delete('sq_cart');
  return ok(null);
}
