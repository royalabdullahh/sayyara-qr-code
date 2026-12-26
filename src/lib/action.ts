import 'server-only';
import { headers } from 'next/headers';
import { z } from 'zod';
import { adminClient } from '@/lib/supabase/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';

/**
 * One place where every Server Action's input is validated and rate
 * limited, so no individual action can forget to do it.
 */

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; field?: string };

export function fail(error: string, field?: string): ActionResult<never> {
  return { ok: false, error, field };
}
export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

/**
 * A fixed-window limiter held in memory.
 *
 * Good enough for one server and for development. With more than one
 * instance this must move to Valkey, because each process would otherwise
 * keep its own count — see src/worker for the shared client.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  const hit = buckets.get(key);

  if (!hit || hit.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterMs: 0 };
  }
  if (hit.count >= limit) {
    return { allowed: false, retryAfterMs: hit.resetAt - now };
  }
  hit.count += 1;
  return { allowed: true, retryAfterMs: 0 };
}

// Stops the map growing without bound on a long-running server.
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
  }, 60_000).unref?.();
}

/** The caller's IP, as far as the proxy chain reports it. */
export async function callerIp(): Promise<string> {
  const h = await headers();
  const fwd = h.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]!.trim();
  return h.get('x-real-ip') ?? '0.0.0.0';
}

export async function callerAgent(): Promise<string> {
  return (await headers()).get('user-agent') ?? 'unknown';
}

/**
 * Wraps an action: parses input with Zod, applies a rate limit keyed by
 * IP, and turns a thrown error into a result the form can show.
 */
export function action<I extends z.ZodTypeAny, O>(opts: {
  input: I;
  /** Requests allowed per window, per IP. */
  limit?: { requests: number; windowMs: number; name: string };
  handler: (input: z.infer<I>) => Promise<ActionResult<O>>;
}) {
  return async (raw: unknown): Promise<ActionResult<O>> => {
    const parsed = opts.input.safeParse(raw);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      return fail(first?.message ?? 'invalid_input', first?.path.join('.'));
    }

    if (opts.limit) {
      const ip = await callerIp();
      const { allowed } = rateLimit(
        `${opts.limit.name}:${ip}`,
        opts.limit.requests,
        opts.limit.windowMs,
      );
      if (!allowed) return fail('too_many_requests');
    }

    try {
      return await opts.handler(parsed.data);
    } catch (e) {
      // The message may name a table or a constraint, so it is logged on
      // the server and never returned to the browser.
      console.error('[action] unhandled', e);
      return fail('server_error');
    }
  };
}

/** Appends to audit_logs. Never throws: an audit failure must not fail the action. */
export async function audit(entry: {
  action: string;
  entity: string;
  entityId?: string;
  actorId?: string | null;
  changes?: Record<string, unknown>;
}): Promise<void> {
  if (!hasSupabase() || !hasServiceRole()) return;
  try {
    await adminClient()
      .from('audit_logs')
      // audit_logs is service-role only, so this is typed loosely on purpose.
      .insert({
        actor_id: entry.actorId ?? null,
        action: entry.action,
        entity: entry.entity,
        entity_id: entry.entityId ?? null,
        changes: entry.changes ?? {},
      } as never);
  } catch (e) {
    console.error('[audit] failed', e);
  }
}

/** Verifies a Cloudflare Turnstile token. Test keys always pass. */
export async function verifyTurnstile(token: string | undefined): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || secret.startsWith('1x0000')) return true; // documented test key
  if (!token) return false;

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret, response: token, remoteip: await callerIp() }),
    });
    const body = (await res.json()) as { success?: boolean };
    return body.success === true;
  } catch {
    return false;
  }
}
