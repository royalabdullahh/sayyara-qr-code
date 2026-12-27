'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { adminClient } from '@/lib/supabase/server';
import { audit, fail, ok, type ActionResult } from '@/lib/action';
import { toE164Saudi } from '@/lib/utils/phone';
import { assertAccount, AccountError } from '../auth/session';

/**
 * Emergency contacts and reminders.
 *
 * A contact is someone else's phone number, so it is never simply added:
 * the person is asked to agree first, and can opt out at any time. Until
 * they agree, verified_at is null and the worker skips them.
 */

function guard(e: unknown): ActionResult<never> | null {
  if (e instanceof AccountError) return fail(e.code);
  return null;
}

const contactInput = z.object({
  name: z.string().trim().min(1, 'name_required').max(80),
  relation: z.string().trim().max(40).optional(),
  phone: z.string().min(6),
  priority: z.coerce.number().int().min(1).max(5).default(1),
  getsNormalAlerts: z.boolean().default(false),
});

export async function addEmergencyContact(
  raw: unknown,
): Promise<ActionResult<{ id: string }>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = contactInput.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return fail(first?.message ?? 'invalid_input', first?.path.join('.'));
  }

  const phone = toE164Saudi(parsed.data.phone);
  if (!phone) return fail('bad_phone', 'phone');
  if (phone === account.phone) return fail('own_number', 'phone');

  const db = adminClient();

  // The schema caps it at five by convention, not by constraint, so the
  // count is checked here before the insert.
  const { count } = await db
    .from('emergency_contacts')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', account.userId);

  if ((count ?? 0) >= 5) return fail('too_many_contacts');

  const { data, error } = await db
    .from('emergency_contacts')
    .insert({
      owner_id: account.userId,
      name: parsed.data.name,
      relation: parsed.data.relation || null,
      phone_e164: phone,
      priority: parsed.data.priority,
      gets_normal_alerts: parsed.data.getsNormalAlerts,
    })
    .select('id')
    .single<{ id: string }>();

  if (error) {
    // The unique index on (owner_id, phone_e164) is the likely cause.
    if (error.code === '23505') return fail('already_added', 'phone');
    console.error('[account] addEmergencyContact failed', error);
    return fail('server_error');
  }

  // Asks them to agree. The worker sends it; nothing is sent from here.
  await db.from('outbox_events').insert({
    topic: 'contact.consent_requested',
    payload: { contact_id: data.id, owner_id: account.userId },
  });

  await audit({
    action: 'contact.added',
    entity: 'emergency_contacts',
    entityId: data.id,
    actorId: account.userId,
  });

  revalidatePath('/[locale]/(account)/account/safety', 'page');
  return ok({ id: data.id });
}

export async function removeEmergencyContact(raw: unknown): Promise<ActionResult<null>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = z.object({ id: z.string().uuid() }).safeParse(raw);
  if (!parsed.success) return fail('invalid_input');

  const { data } = await adminClient()
    .from('emergency_contacts')
    .delete()
    .eq('id', parsed.data.id)
    .eq('owner_id', account.userId)
    .select('id');

  if (!data?.length) return fail('not_found');

  await audit({
    action: 'contact.removed',
    entity: 'emergency_contacts',
    entityId: parsed.data.id,
    actorId: account.userId,
  });

  revalidatePath('/[locale]/(account)/account/safety', 'page');
  return ok(null);
}

const reminderInput = z.object({
  assetId: z.string().uuid(),
  kind: z.enum(['registration', 'insurance', 'inspection', 'service', 'other']),
  dueOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function addReminder(raw: unknown): Promise<ActionResult<{ id: string }>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = reminderInput.safeParse(raw);
  if (!parsed.success) return fail('invalid_input');

  const db = adminClient();

  // The asset must be theirs: the foreign key alone would accept any uuid.
  const { data: asset } = await db
    .from('assets')
    .select('id')
    .eq('id', parsed.data.assetId)
    .eq('owner_id', account.userId)
    .maybeSingle<{ id: string }>();

  if (!asset) return fail('not_found', 'assetId');

  const { data, error } = await db
    .from('reminders')
    .insert({
      owner_id: account.userId,
      asset_id: parsed.data.assetId,
      kind: parsed.data.kind,
      due_on: parsed.data.dueOn,
    })
    .select('id')
    .single<{ id: string }>();

  if (error || !data) {
    console.error('[account] addReminder failed', error);
    return fail('server_error');
  }

  revalidatePath('/[locale]/(account)/account/safety', 'page');
  return ok({ id: data.id });
}

export async function removeReminder(raw: unknown): Promise<ActionResult<null>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = z.object({ id: z.string().uuid() }).safeParse(raw);
  if (!parsed.success) return fail('invalid_input');

  const { data } = await adminClient()
    .from('reminders')
    .delete()
    .eq('id', parsed.data.id)
    .eq('owner_id', account.userId)
    .select('id');

  if (!data?.length) return fail('not_found');

  revalidatePath('/[locale]/(account)/account/safety', 'page');
  return ok(null);
}
