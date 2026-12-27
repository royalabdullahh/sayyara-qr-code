'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { adminClient } from '@/lib/supabase/server';
import { audit, fail, ok, rateLimit, type ActionResult } from '@/lib/action';
import { assertAccount, AccountError } from '../auth/session';

/**
 * The owner's side of a conversation.
 *
 * Replies are written straight to contact_messages; the scan page reads
 * them live. Nothing here can see or send the scanner's phone number.
 */

function guard(e: unknown): ActionResult<never> | null {
  if (e instanceof AccountError) return fail(e.code);
  return null;
}

/** Confirms the session belongs to this person, and is still open. */
async function ownedSession(
  sessionId: string,
  ownerId: string,
): Promise<{ id: string; tagId: string; status: string; expiresAt: string } | null> {
  const { data } = await adminClient()
    .from('contact_sessions')
    .select('id, tag_id, status, expires_at')
    .eq('id', sessionId)
    .eq('owner_id', ownerId)
    .maybeSingle<{ id: string; tag_id: string; status: string; expires_at: string }>();

  return data
    ? { id: data.id, tagId: data.tag_id, status: data.status, expiresAt: data.expires_at }
    : null;
}

const replyInput = z.object({
  sessionId: z.string().uuid(),
  presetKey: z.enum(['coming_now', 'five_minutes', 'cannot_come']).optional(),
  body: z.string().trim().max(500).optional(),
});

export async function reply(raw: unknown): Promise<ActionResult<{ id: number }>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = replyInput.safeParse(raw);
  if (!parsed.success) return fail('invalid_input');
  const { sessionId, presetKey, body } = parsed.data;

  // contact_messages requires at least one of preset, body or attachment.
  if (!presetKey && !body) return fail('empty_message', 'body');

  if (!rateLimit(`reply:${account.userId}`, 30, 5 * 60_000).allowed) {
    return fail('too_many_attempts');
  }

  const session = await ownedSession(sessionId, account.userId);
  if (!session) return fail('not_found');
  if (['resolved', 'expired', 'blocked'].includes(session.status)) return fail('closed');
  if (new Date(session.expiresAt) < new Date()) return fail('closed');

  const db = adminClient();
  const { data, error } = await db
    .from('contact_messages')
    .insert({
      session_id: sessionId,
      sender: 'owner',
      preset_key: presetKey ?? null,
      body: body || null,
    })
    .select('id')
    .single<{ id: number }>();

  if (error || !data) {
    console.error('[account] reply failed', error);
    return fail('server_error');
  }

  // Replying is the clearest possible signal the owner has seen it.
  if (session.status === 'open' || session.status === 'delivered') {
    await db
      .from('contact_sessions')
      .update({ status: 'acknowledged', acknowledged_at: new Date().toISOString() })
      .eq('id', sessionId)
      .eq('owner_id', account.userId);
  }

  revalidatePath('/[locale]/(account)/account/alerts/[id]', 'page');
  return ok({ id: data.id });
}

/** Opening a conversation marks it seen, so the unread count means something. */
export async function acknowledge(raw: unknown): Promise<ActionResult<null>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = z.object({ sessionId: z.string().uuid() }).safeParse(raw);
  if (!parsed.success) return fail('invalid_input');

  const session = await ownedSession(parsed.data.sessionId, account.userId);
  if (!session) return fail('not_found');
  if (session.status !== 'open' && session.status !== 'delivered') return ok(null);

  await adminClient()
    .from('contact_sessions')
    .update({ status: 'acknowledged', acknowledged_at: new Date().toISOString() })
    .eq('id', parsed.data.sessionId)
    .eq('owner_id', account.userId);

  return ok(null);
}

export async function resolveSession(raw: unknown): Promise<ActionResult<null>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = z.object({ sessionId: z.string().uuid() }).safeParse(raw);
  if (!parsed.success) return fail('invalid_input');

  const session = await ownedSession(parsed.data.sessionId, account.userId);
  if (!session) return fail('not_found');

  await adminClient()
    .from('contact_sessions')
    .update({ status: 'resolved' })
    .eq('id', parsed.data.sessionId)
    .eq('owner_id', account.userId);

  revalidatePath('/[locale]/(account)/account/alerts', 'page');
  return ok(null);
}

/**
 * Blocks whoever opened this conversation from using that tag again.
 *
 * The block is on the visitor_hash, which is a daily-rotating pseudonym
 * rather than an identity, so it is a cooling-off measure, not a ban. An
 * emergency still gets through, by design.
 */
export async function blockSender(raw: unknown): Promise<ActionResult<null>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = z.object({ sessionId: z.string().uuid() }).safeParse(raw);
  if (!parsed.success) return fail('invalid_input');

  const db = adminClient();
  const { data: session } = await db
    .from('contact_sessions')
    .select('id, tag_id, visitor_hash')
    .eq('id', parsed.data.sessionId)
    .eq('owner_id', account.userId)
    .maybeSingle<{ id: string; tag_id: string; visitor_hash: string | null }>();

  if (!session) return fail('not_found');
  if (!session.visitor_hash) return fail('no_visitor');

  await db
    .from('blocked_visitors')
    .upsert(
      { tag_id: session.tag_id, visitor_hash: session.visitor_hash },
      { onConflict: 'tag_id,visitor_hash' },
    );

  await db
    .from('contact_sessions')
    .update({ status: 'blocked' })
    .eq('id', session.id)
    .eq('owner_id', account.userId);

  await audit({
    action: 'visitor.blocked',
    entity: 'contact_sessions',
    entityId: session.id,
    actorId: account.userId,
  });

  revalidatePath('/[locale]/(account)/account/alerts', 'page');
  return ok(null);
}

const reportInput = z.object({
  sessionId: z.string().uuid(),
  reason: z.string().trim().min(1).max(500),
});

export async function reportAbuse(raw: unknown): Promise<ActionResult<null>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = reportInput.safeParse(raw);
  if (!parsed.success) return fail('invalid_input');

  const session = await ownedSession(parsed.data.sessionId, account.userId);
  if (!session) return fail('not_found');

  const { error } = await adminClient().from('abuse_reports').insert({
    session_id: parsed.data.sessionId,
    tag_id: session.tagId,
    // reported_by names the side, not the person: staff open the message
    // text from the report, and the owner's id is already in audit_logs.
    reported_by: 'owner',
    reason: parsed.data.reason,
  });

  if (error) {
    console.error('[account] reportAbuse failed', error);
    return fail('server_error');
  }

  await audit({
    action: 'abuse.reported',
    entity: 'contact_sessions',
    entityId: parsed.data.sessionId,
    actorId: account.userId,
  });

  return ok(null);
}
