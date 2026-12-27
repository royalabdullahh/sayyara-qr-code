import { NextResponse } from 'next/server';
import crypto from 'node:crypto';

/**
 * Supabase "Send SMS" auth hook.
 *
 * Supabase calls this instead of its own SMS provider, so the one-time code
 * goes out through whatever we choose. Today that is the mock, which writes
 * the code to the server console.
 *
 * Switching it on is described in docs/PROGRESS.md. Until then Supabase
 * sends codes itself and this route is simply never called.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type HookPayload = {
  user: { id: string; phone?: string };
  sms: { otp: string };
};

/**
 * Standard Webhooks signature, which is what Supabase sends:
 *   webhook-id, webhook-timestamp, webhook-signature
 * signed over `${id}.${timestamp}.${body}` with a base64 secret prefixed
 * by "v1,whsec_".
 */
function verify(raw: string, headers: Headers, secret: string): boolean {
  const id = headers.get('webhook-id');
  const timestamp = headers.get('webhook-timestamp');
  const signature = headers.get('webhook-signature');
  if (!id || !timestamp || !signature) return false;

  // A replayed request is refused even with a valid signature.
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;

  const key = Buffer.from(secret.replace(/^v1,whsec_/, '').replace(/^whsec_/, ''), 'base64');
  const expected = crypto
    .createHmac('sha256', key)
    .update(`${id}.${timestamp}.${raw}`)
    .digest('base64');

  // The header may carry several space-separated versions.
  for (const part of signature.split(' ')) {
    const value = part.startsWith('v1,') ? part.slice(3) : part;
    const a = Buffer.from(value);
    const b = Buffer.from(expected);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
  }
  return false;
}

export async function POST(request: Request) {
  const secret = process.env.SUPABASE_SMS_HOOK_SECRET;
  if (!secret) {
    // Refuse rather than accept unsigned calls: an open endpoint here would
    // leak every sign-in code to anyone who found it.
    return NextResponse.json({ error: 'hook_not_configured' }, { status: 501 });
  }

  const raw = await request.text();
  if (!verify(raw, request.headers, secret)) {
    return NextResponse.json({ error: 'bad_signature' }, { status: 401 });
  }

  let payload: HookPayload;
  try {
    payload = JSON.parse(raw) as HookPayload;
  } catch {
    return NextResponse.json({ error: 'bad_payload' }, { status: 400 });
  }

  const phone = payload.user?.phone;
  const otp = payload.sms?.otp;
  if (!phone || !otp) return NextResponse.json({ error: 'bad_payload' }, { status: 400 });

  // The mock provider lives in the worker, which is a separate process, so
  // the code is written here where Supabase can reach it.
  console.info(
    `\n  ──────── SIGN-IN CODE ────────\n  +${phone.replace(/^\+/, '')}   ${otp}\n  ──────────────────────────────\n`,
  );

  return NextResponse.json({});
}
