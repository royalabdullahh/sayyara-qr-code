'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { adminClient } from '@/lib/supabase/server';
import { audit, fail, ok, type ActionResult } from '@/lib/action';
import { assertAccount, AccountError } from '../auth/session';

/**
 * Changing a tag the person already owns.
 *
 * Each one re-checks ownership against the database rather than trusting a
 * tag id from the form: an id is guessable, ownership is not.
 */

async function ownedTagId(code: string, ownerId: string): Promise<string | null> {
  const { data } = await adminClient()
    .from('tags')
    .select('id')
    .eq('code', code.toUpperCase())
    .eq('owner_id', ownerId)
    .maybeSingle<{ id: string }>();
  return data?.id ?? null;
}

function guard(e: unknown): ActionResult<never> | null {
  if (e instanceof AccountError) return fail(e.code);
  return null;
}

const codeShape = z.string().trim().toUpperCase().regex(/^[0-9A-HJKMNP-TV-Z]{6,16}$/);

const settingsInput = z.object({
  code: codeShape,
  allowMessage: z.boolean(),
  allowCall: z.boolean(),
  allowPhoto: z.boolean(),
  showEmergency: z.boolean(),
  quietFrom: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  quietTo: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  statusMessage: z.string().trim().max(140).nullable(),
  statusUntil: z.string().datetime().nullable(),
});

export async function saveTagSettings(raw: unknown): Promise<ActionResult<null>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = settingsInput.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return fail(first?.message ?? 'invalid_input', first?.path.join('.'));
  }
  const input = parsed.data;

  const tagId = await ownedTagId(input.code, account.userId);
  if (!tagId) return fail('not_found');

  // Quiet hours are either both set or both empty; one alone would make
  // the window in open_contact_session meaningless.
  const quietFrom = input.quietFrom && input.quietTo ? input.quietFrom : null;
  const quietTo = input.quietFrom && input.quietTo ? input.quietTo : null;

  const { error } = await adminClient()
    .from('tag_settings')
    .upsert(
      {
        tag_id: tagId,
        allow_message: input.allowMessage,
        allow_call: input.allowCall,
        allow_photo: input.allowPhoto,
        show_emergency: input.showEmergency,
        quiet_from: quietFrom,
        quiet_to: quietTo,
        status_message: input.statusMessage || null,
        status_until: input.statusMessage ? input.statusUntil : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'tag_id' },
    );

  if (error) {
    console.error('[account] saveTagSettings failed', error);
    return fail('server_error');
  }

  await audit({
    action: 'tag.settings_changed',
    entity: 'tags',
    entityId: tagId,
    actorId: account.userId,
  });

  revalidatePath(`/[locale]/(account)/account/tags/[code]`, 'page');
  return ok(null);
}

const statusInput = z.object({
  code: codeShape,
  status: z.enum(['active', 'paused', 'lost']),
});

/**
 * Pause, resume, or report lost.
 *
 * Only these three: retiring a tag is a staff action, and the other states
 * belong to the printing and selling flow.
 */
export async function setTagStatus(raw: unknown): Promise<ActionResult<null>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = statusInput.safeParse(raw);
  if (!parsed.success) return fail('invalid_input');

  const db = adminClient();
  const { data: tag } = await db
    .from('tags')
    .select('id, status')
    .eq('code', parsed.data.code)
    .eq('owner_id', account.userId)
    .maybeSingle<{ id: string; status: string }>();

  if (!tag) return fail('not_found');
  if (!['active', 'paused', 'lost'].includes(tag.status)) return fail('wrong_status');

  const { error } = await db
    .from('tags')
    .update({ status: parsed.data.status, updated_at: new Date().toISOString() })
    .eq('id', tag.id)
    .eq('owner_id', account.userId);

  if (error) {
    console.error('[account] setTagStatus failed', error);
    return fail('server_error');
  }

  await audit({
    action: 'tag.status_changed',
    entity: 'tags',
    entityId: tag.id,
    actorId: account.userId,
    changes: { from: tag.status, to: parsed.data.status },
  });

  revalidatePath('/[locale]/(account)/account/tags/[code]', 'page');
  revalidatePath('/[locale]/(account)/account', 'page');
  return ok(null);
}

const assetEditInput = z.object({
  id: z.string().uuid(),
  nickname: z.string().trim().min(1, 'nickname_required').max(60),
  make: z.string().trim().max(60).optional(),
  model: z.string().trim().max(60).optional(),
  colour: z.string().trim().max(30).optional(),
  details: z.string().trim().max(200).optional(),
  plateDigits: z.string().trim().regex(/^\d{1,4}$/).optional().or(z.literal('')),
  plateLettersEn: z.string().trim().regex(/^[A-Za-z]{1,3}$/).optional().or(z.literal('')),
});

export async function updateAsset(raw: unknown): Promise<ActionResult<null>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = assetEditInput.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return fail(first?.message ?? 'invalid_input', first?.path.join('.'));
  }
  const input = parsed.data;

  const { error, data } = await adminClient()
    .from('assets')
    .update({
      nickname: input.nickname,
      make: input.make || null,
      model: input.model || null,
      colour: input.colour || null,
      details: input.details || null,
      plate_digits: input.plateDigits || null,
      plate_letters_en: input.plateLettersEn ? input.plateLettersEn.toUpperCase() : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.id)
    // The owner filter is what makes this safe; the id alone is not enough.
    .eq('owner_id', account.userId)
    .select('id');

  if (error) {
    console.error('[account] updateAsset failed', error);
    return fail('server_error');
  }
  if (!data?.length) return fail('not_found');

  await audit({
    action: 'asset.updated',
    entity: 'assets',
    entityId: input.id,
    actorId: account.userId,
  });

  revalidatePath('/[locale]/(account)/account/tags/[code]', 'page');
  return ok(null);
}

export async function deleteAsset(raw: unknown): Promise<ActionResult<null>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard(e) ?? fail('server_error');
  }

  const parsed = z.object({ id: z.string().uuid() }).safeParse(raw);
  if (!parsed.success) return fail('invalid_input');

  const db = adminClient();

  // tags.asset_id has no cascade, so an attached tag would be left pointing
  // at nothing. Refuse, and say which tag is in the way.
  const { data: attached } = await db
    .from('tags')
    .select('code')
    .eq('asset_id', parsed.data.id)
    .eq('owner_id', account.userId)
    .limit(1)
    .overrideTypes<{ code: string }[]>();

  if (attached?.length) return fail('has_tag');

  const { data } = await db
    .from('assets')
    .delete()
    .eq('id', parsed.data.id)
    .eq('owner_id', account.userId)
    .select('id');

  if (!data?.length) return fail('not_found');

  await audit({
    action: 'asset.deleted',
    entity: 'assets',
    entityId: parsed.data.id,
    actorId: account.userId,
  });

  revalidatePath('/[locale]/(account)/account/vehicles', 'page');
  return ok(null);
}
