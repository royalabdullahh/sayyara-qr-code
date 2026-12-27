'use server';
import { z } from 'zod';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { adminClient } from '@/lib/supabase/server';
import {
  callerIp,
  callerAgent,
  fail,
  ok,
  rateLimit,
  verifyTurnstile,
  type ActionResult,
} from '@/lib/action';
import { randomToken, sha256, visitorHash } from '@/lib/utils/crypto';

/**
 * Opening a conversation from the scan page.
 *
 * The visitor has no account and never gets one. Their only key to the
 * conversation is a random token in a cookie; the database stores its hash,
 * so a leaked database cannot be used to read anyone's messages.
 */

const COOKIE_PREFIX = 'sq_scan_';
const COOKIE_MAX_AGE = 60 * 60 * 24; // matches contact_sessions.expires_at

const sendInput = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9A-HJKMNP-TV-Z]{6,16}$/),
  reason: z.string().trim().regex(/^[a-z][a-z0-9_]{1,30}$/),
  // The screen allows 200 even though the column takes 500: a stranger
  // typing on a phone in the sun does not want a paragraph.
  body: z.string().trim().max(200).optional(),
  locale: z.enum(['ar', 'en']).default('ar'),
  turnstileToken: z.string().optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  accuracy: z.coerce.number().int().min(0).max(100_000).optional(),
});

export type SendOutcome = { sessionId: string; token: string };

export async function sendAlert(raw: unknown): Promise<ActionResult<SendOutcome>> {
  const parsed = sendInput.safeParse(raw);
  if (!parsed.success) return fail('invalid_input');
  const input = parsed.data;

  const ip = await callerIp();
  const agent = await callerAgent();

  // Per tag and per visitor, not just per IP: a whole office behind one
  // address should not lock each other out, but one person should not be
  // able to send forty messages to the same car.
  const salt = process.env.VISITOR_HASH_SALT ?? 'dev-visitor-salt';
  const visitor = visitorHash(ip, agent, salt);

  if (!rateLimit(`scan:visitor:${visitor}:${input.code}`, 3, 10 * 60_000).allowed) {
    return fail('too_many');
  }
  if (!rateLimit(`scan:ip:${ip}`, 20, 60 * 60_000).allowed) return fail('too_many');

  if (!(await verifyTurnstile(input.turnstileToken))) return fail('turnstile');

  const token = randomToken();

  const { data, error } = await adminClient().rpc('open_contact_session', {
    p_code: input.code,
    p_reason: input.reason,
    p_token_hash: sha256(token),
    p_visitor_hash: visitor,
    p_locale: input.locale,
    p_body: input.body ?? null,
    p_attachment: null,
    p_lat: input.lat ?? null,
    p_lng: input.lng ?? null,
    p_accuracy: input.accuracy ?? null,
  });

  if (error) {
    console.error('[scan] open_contact_session failed', error.message);
    return fail('server_error');
  }

  const result = data as { ok: boolean; error?: string; session_id?: string };

  if (!result.ok) {
    // A blocked visitor is told the same thing as someone whose owner has
    // messages switched off. Telling them they are blocked only teaches
    // them to come back from another phone.
    if (result.error === 'blocked' || result.error === 'messages_off') {
      return fail('unavailable');
    }
    return fail(result.error ?? 'server_error');
  }

  const sessionId = result.session_id!;

  (await cookies()).set(`${COOKIE_PREFIX}${sessionId}`, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/t',
    maxAge: COOKIE_MAX_AGE,
  });

  return ok({ sessionId, token });
}

/**
 * The same thing as a plain form submission, for a phone where the
 * JavaScript has not arrived yet. It redirects instead of returning, which
 * is what a form post expects.
 */
export async function sendAlertForm(formData: FormData): Promise<void> {
  const code = String(formData.get('code') ?? '');
  const locale = String(formData.get('locale') ?? 'ar') === 'en' ? 'en' : 'ar';

  const res = await sendAlert({
    code,
    reason: String(formData.get('reason') ?? ''),
    body: String(formData.get('body') ?? '') || undefined,
    locale,
    turnstileToken: String(formData.get('turnstileToken') ?? '') || undefined,
  });

  if (!res.ok) {
    redirect(`/t/${encodeURIComponent(code)}?error=${res.error}&lang=${locale}`);
  }
  redirect(`/t/${encodeURIComponent(code)}/sent/${res.data.sessionId}?lang=${locale}`);
}

/** Confirms the cookie really belongs to this conversation. */
export async function visitorHoldsSession(sessionId: string): Promise<boolean> {
  const token = (await cookies()).get(`${COOKIE_PREFIX}${sessionId}`)?.value;
  if (!token) return false;

  const { data } = await adminClient()
    .from('contact_sessions')
    .select('id')
    .eq('id', sessionId)
    .eq('token_hash', sha256(token))
    .maybeSingle<{ id: string }>();

  return Boolean(data);
}

/** The visitor may add one more message after the first. */
export async function addVisitorMessage(raw: unknown): Promise<ActionResult<null>> {
  const parsed = z
    .object({
      sessionId: z.string().uuid(),
      body: z.string().trim().min(1).max(200),
    })
    .safeParse(raw);
  if (!parsed.success) return fail('invalid_input');

  if (!(await visitorHoldsSession(parsed.data.sessionId))) return fail('not_found');

  const db = adminClient();
  const { data: session } = await db
    .from('contact_sessions')
    .select('status, expires_at')
    .eq('id', parsed.data.sessionId)
    .maybeSingle<{ status: string; expires_at: string }>();

  if (!session) return fail('not_found');
  if (['resolved', 'expired', 'blocked'].includes(session.status)) return fail('closed');
  if (new Date(session.expires_at) < new Date()) return fail('closed');

  // One extra message only: this is not a chat app, and an owner being
  // messaged repeatedly by a stranger is the thing the limit protects.
  const { count } = await db
    .from('contact_messages')
    .select('id', { count: 'exact', head: true })
    .eq('session_id', parsed.data.sessionId)
    .eq('sender', 'scanner');

  if ((count ?? 0) >= 2) return fail('limit_reached');

  const { error } = await db.from('contact_messages').insert({
    session_id: parsed.data.sessionId,
    sender: 'scanner',
    body: parsed.data.body,
  });

  if (error) {
    console.error('[scan] addVisitorMessage failed', error);
    return fail('server_error');
  }
  return ok(null);
}

/**
 * Records the scan. Called after the page has been sent, so a slow write
 * never delays the thing the person actually came for.
 */
export async function recordScan(code: string): Promise<void> {
  try {
    const ip = await callerIp();
    const agent = await callerAgent();
    const salt = process.env.VISITOR_HASH_SALT ?? 'dev-visitor-salt';
    const h = await headers();

    await adminClient().rpc('record_scan', {
      p_code: code.toUpperCase(),
      p_visitor_hash: visitorHash(ip, agent, salt),
      p_device: deviceOf(agent),
      // Geo headers are set by the CDN; absent in development.
      p_city: h.get('x-vercel-ip-city') ?? h.get('cf-ipcity') ?? null,
      p_country: h.get('x-vercel-ip-country') ?? h.get('cf-ipcountry') ?? null,
    });
  } catch (e) {
    // A scan that is not counted is a reporting gap, not a failure the
    // visitor should ever see.
    console.error('[scan] recordScan failed', e);
  }
}

/** A coarse device label. Never the full user agent, which is identifying. */
function deviceOf(agent: string): string {
  if (/iPhone|iPad|iPod/i.test(agent)) return 'ios';
  if (/Android/i.test(agent)) return 'android';
  if (/Windows|Macintosh|Linux/i.test(agent)) return 'desktop';
  return 'other';
}
