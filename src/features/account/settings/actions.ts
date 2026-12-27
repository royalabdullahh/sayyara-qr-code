'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { userClient, adminClient } from '@/lib/supabase/server';
import { audit, fail, ok, type ActionResult } from '@/lib/action';
import { assertAccount, AccountError, POLICY_VERSION } from '../auth/session';

function guard(e: unknown): ActionResult<never> | null {
  if (e instanceof AccountError) return fail(e.code);
  return null;
}

const profileInput = z.object({
  name: z.string().trim().max(120),
  locale: z.enum(['ar', 'en']),
  whatsappEnabled: z.boolean(),
  marketingOptIn: z.boolean(),
});

export async function saveProfile(raw: unknown): Promise<ActionResult<null>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = profileInput.safeParse(raw);
  if (!parsed.success) return fail('invalid_input');
  const input = parsed.data;

  const db = adminClient();
  const { error } = await db
    .from('profiles')
    .update({
      full_name: input.name || null,
      locale: input.locale,
      whatsapp_enabled: input.whatsappEnabled,
      marketing_opt_in: input.marketingOptIn,
      updated_at: new Date().toISOString(),
    })
    .eq('id', account.userId);

  if (error) {
    console.error('[account] saveProfile failed', error);
    return fail('server_error');
  }

  // Marketing consent is a consent record, not just a flag: withdrawing it
  // has to be provable later, so the change is written to consents too.
  if (input.marketingOptIn !== account.marketingOptIn) {
    if (input.marketingOptIn) {
      await db.from('consents').insert({
        user_id: account.userId,
        kind: 'marketing',
        policy_version: POLICY_VERSION,
        locale: input.locale,
      });
    } else {
      await db
        .from('consents')
        .update({ withdrawn_at: new Date().toISOString() })
        .eq('user_id', account.userId)
        .eq('kind', 'marketing')
        .is('withdrawn_at', null);
    }
  }

  await audit({
    action: 'account.profile_updated',
    entity: 'profiles',
    entityId: account.userId,
    actorId: account.userId,
  });

  revalidatePath('/[locale]/(account)/account/settings', 'page');
  return ok(null);
}

/**
 * Asks for a copy of everything we hold.
 *
 * It is a request rather than a download because the export is assembled by
 * the worker: doing it in the request would block for as long as the person
 * has data, and the law allows thirty days.
 */
export async function requestExport(): Promise<ActionResult<{ dueAt: string }>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const db = adminClient();

  // One open request at a time; asking twice should not mean two exports.
  const { data: existing } = await db
    .from('data_requests')
    .select('id, due_at')
    .eq('user_id', account.userId)
    .eq('kind', 'export')
    .in('status', ['new', 'in_progress'])
    .maybeSingle<{ id: string; due_at: string }>();

  if (existing) return ok({ dueAt: existing.due_at });

  const { data, error } = await db
    .from('data_requests')
    .insert({ user_id: account.userId, kind: 'export' })
    .select('due_at')
    .single<{ due_at: string }>();

  if (error || !data) {
    console.error('[account] requestExport failed', error);
    return fail('server_error');
  }

  await audit({
    action: 'account.export_requested',
    entity: 'data_requests',
    actorId: account.userId,
  });

  return ok({ dueAt: data.due_at });
}

/**
 * Deletion.
 *
 * Tags are freed so they can be activated again, personal data goes, and the
 * order rows stay without a login attached — a sale has to remain on the
 * books after the buyer leaves, and `on delete set null` on orders.user_id
 * is what makes that possible.
 */
export async function deleteAccount(raw: unknown): Promise<ActionResult<null>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = z.object({ confirm: z.literal(true) }).safeParse(raw);
  if (!parsed.success) return fail('confirm_required');

  const db = adminClient();
  const userId = account.userId;

  // Recorded before anything is removed, so the fact of the deletion
  // survives the deletion itself.
  await db.from('data_requests').insert({
    user_id: userId,
    kind: 'delete',
    status: 'in_progress',
  });
  await audit({
    action: 'account.deleted',
    entity: 'profiles',
    entityId: userId,
    actorId: userId,
  });

  // Free the tags: clear the owner, drop settings and history, and return
  // them to a state from which they can be activated again.
  const { data: tags } = await db
    .from('tags')
    .select('id')
    .eq('owner_id', userId)
    .overrideTypes<{ id: string }[]>();

  const tagIds = (tags ?? []).map((t) => t.id);
  if (tagIds.length) {
    await db.from('tag_settings').delete().in('tag_id', tagIds);
    await db.from('scan_events').delete().in('tag_id', tagIds);
    await db.from('blocked_visitors').delete().in('tag_id', tagIds);
    await db
      .from('tags')
      .update({
        owner_id: null,
        asset_id: null,
        status: 'printed',
        activated_at: null,
        scan_count: 0,
        last_scanned_at: null,
      })
      .in('id', tagIds);
  }

  // Keep the order history, lose the link to a person.
  await db.from('orders').update({ user_id: null }).eq('user_id', userId);

  // Everything that cascades from profiles goes with the auth user: assets,
  // consents, emergency contacts, reminders, listings, contact sessions.
  const { error } = await db.auth.admin.deleteUser(userId);
  if (error) {
    console.error('[account] deleteUser failed', error);
    return fail('server_error');
  }

  const sb = await userClient();
  await sb.auth.signOut();
  (await cookies()).delete('sq_cart');

  return ok(null);
}
