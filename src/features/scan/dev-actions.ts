'use server';
import { z } from 'zod';
import { adminClient } from '@/lib/supabase/server';
import { fail, ok, type ActionResult } from '@/lib/action';

/**
 * Replies as the owner, without being signed in as them.
 *
 * Only for /dev/outbox, so the message loop can be tested with two browser
 * windows. It refuses outright in production: it would otherwise let anyone
 * who found the route answer on an owner's behalf.
 */
export async function devReplyAsOwner(raw: unknown): Promise<ActionResult<null>> {
  if (process.env.NODE_ENV === 'production') return fail('not_available');

  const parsed = z
    .object({
      sessionId: z.string().uuid(),
      presetKey: z.enum(['coming_now', 'five_minutes', 'cannot_come']),
    })
    .safeParse(raw);
  if (!parsed.success) return fail('invalid_input');

  const db = adminClient();
  const { data: session } = await db
    .from('contact_sessions')
    .select('id, status')
    .eq('id', parsed.data.sessionId)
    .maybeSingle<{ id: string; status: string }>();

  if (!session) return fail('not_found');

  const { error } = await db.from('contact_messages').insert({
    session_id: parsed.data.sessionId,
    sender: 'owner',
    preset_key: parsed.data.presetKey,
  });
  if (error) return fail('server_error');

  await db
    .from('contact_sessions')
    .update({ status: 'acknowledged', acknowledged_at: new Date().toISOString() })
    .eq('id', parsed.data.sessionId)
    .in('status', ['open', 'delivered']);

  return ok(null);
}
