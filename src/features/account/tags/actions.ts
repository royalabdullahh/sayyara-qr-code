'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { adminClient } from '@/lib/supabase/server';
import {
  audit,
  callerIp,
  fail,
  ok,
  rateLimit,
  type ActionResult,
} from '@/lib/action';
import { hmacPin } from '@/lib/utils/crypto';
import { assertAccount, AccountError } from '../auth/session';
import { getTagType } from './types';

/**
 * Activation and tag management.
 *
 * Every one of these starts with assertAccount() and then proves ownership
 * before it writes. adminClient() is used because tags, assets and
 * tag_settings are service-role tables, which means RLS is not doing the
 * scoping here — the explicit owner_id comparison is.
 */

function guard<T>(e: unknown): ActionResult<T> | null {
  if (e instanceof AccountError) return fail(e.code);
  return null;
}

const codeShape = z
  .string()
  .trim()
  .toUpperCase()
  // gen_tag_code uses Crockford-style base32: no I, L, O or U.
  .regex(/^[0-9A-HJKMNP-TV-Z]{6,16}$/, 'bad_code');

/**
 * Step one of activation: is this code real, and is it waiting to be
 * activated? Deliberately says nothing about who owns it.
 */
export async function lookupTag(raw: unknown): Promise<
  ActionResult<{ code: string; type: string; typeName: { ar: string; en: string } }>
> {
  const parsed = z.object({ code: codeShape }).safeParse(raw);
  if (!parsed.success) return fail('bad_code', 'code');

  try {
    await assertAccount();
  } catch (e) {
    return guard<never>(e) ?? fail('server_error');
  }

  const ip = await callerIp();
  // Stops the endpoint being walked to find which codes exist.
  if (!rateLimit(`tag:lookup:${ip}`, 20, 10 * 60_000).allowed) return fail('too_many_attempts');

  const { data } = await adminClient()
    .from('tags')
    .select('code, type, status')
    .eq('code', parsed.data.code)
    .maybeSingle<{ code: string; type: string; status: string }>();

  if (!data) return fail('not_found', 'code');
  if (!['generated', 'printed', 'sold'].includes(data.status)) {
    return fail('already_activated', 'code');
  }

  const type = await getTagType(data.type);
  return ok({
    code: data.code,
    type: data.type,
    typeName: type?.name ?? { ar: data.type, en: data.type },
  });
}

const assetInput = z.object({
  type: z.string().min(1),
  nickname: z.string().trim().min(1, 'nickname_required').max(60),
  make: z.string().trim().max(60).optional(),
  model: z.string().trim().max(60).optional(),
  colour: z.string().trim().max(30).optional(),
  details: z.string().trim().max(200).optional(),
  plateDigits: z.string().trim().regex(/^\d{1,4}$/).optional().or(z.literal('')),
  plateLettersEn: z.string().trim().regex(/^[A-Za-z]{1,3}$/).optional().or(z.literal('')),
  plateLettersAr: z.string().trim().max(6).optional().or(z.literal('')),
});

/** Creates the car or item. activate_tag needs it to exist first. */
export async function createAsset(
  raw: unknown,
): Promise<ActionResult<{ id: string }>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard<never>(e) ?? fail('server_error');
  }

  const parsed = assetInput.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return fail(first?.message ?? 'invalid_input', first?.path.join('.'));
  }
  const input = parsed.data;

  // The type must be one we actually offer, or the insert would fail on the
  // foreign key with a message nobody could act on.
  if (!(await getTagType(input.type))) return fail('bad_type', 'type');

  const { data, error } = await adminClient()
    .from('assets')
    .insert({
      owner_id: account.userId,
      type: input.type,
      nickname: input.nickname,
      make: input.make || null,
      model: input.model || null,
      colour: input.colour || null,
      details: input.details || null,
      plate_digits: input.plateDigits || null,
      plate_letters_en: input.plateLettersEn ? input.plateLettersEn.toUpperCase() : null,
      plate_letters_ar: input.plateLettersAr || null,
    })
    .select('id')
    .single<{ id: string }>();

  if (error || !data) {
    console.error('[account] createAsset failed', error);
    return fail('server_error');
  }

  await audit({
    action: 'asset.created',
    entity: 'assets',
    entityId: data.id,
    actorId: account.userId,
    changes: { type: input.type },
  });

  revalidatePath('/[locale]/(account)/account', 'page');
  return ok({ id: data.id });
}

const activateInput = z.object({
  code: codeShape,
  pin: z.string().trim().regex(/^\d{4,8}$/, 'bad_pin'),
  assetId: z.string().uuid(),
});

export type ActivateFailure = {
  error: string;
  attemptsLeft?: number;
  lockedUntil?: string;
};

/**
 * The activation itself.
 *
 * The PIN never reaches the database: activate_tag compares an HMAC made
 * with a pepper that lives only in the environment, so a dump of the tags
 * table cannot be brute-forced offline.
 */
export async function activateTag(
  raw: unknown,
): Promise<ActionResult<{ tagId: string }>> {
  let account;
  try {
    account = await assertAccount();
  } catch (e) {
    return guard<never>(e) ?? fail('server_error');
  }

  const parsed = activateInput.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return fail(first?.message ?? 'invalid_input', first?.path.join('.'));
  }
  const { code, pin, assetId } = parsed.data;

  const ip = await callerIp();
  // The database locks a tag after five wrong PINs; this stops one machine
  // working through many tags before any of them locks.
  if (!rateLimit(`tag:activate:${ip}`, 15, 10 * 60_000).allowed) {
    return fail('too_many_attempts');
  }

  const pepper = process.env.TAG_PIN_PEPPER;
  if (!pepper) {
    console.error('[account] TAG_PIN_PEPPER is missing; activation cannot work');
    return fail('server_error');
  }

  const { data, error } = await adminClient().rpc('activate_tag', {
    p_code: code,
    p_pin_hash: hmacPin(code, pin, pepper),
    p_user_id: account.userId,
    p_asset_id: assetId,
  });

  if (error) {
    console.error('[account] activate_tag failed', error);
    return fail('server_error');
  }

  const result = data as {
    ok: boolean;
    error?: string;
    tag_id?: string;
    attempts_left?: number;
    until?: string;
  };

  if (!result.ok) {
    // Pass the counts through so the screen can say how many tries are
    // left, rather than repeating the same unhelpful message five times.
    const detail: Record<string, unknown> = {};
    if (typeof result.attempts_left === 'number') detail.attemptsLeft = result.attempts_left;
    if (result.until) detail.lockedUntil = result.until;

    await audit({
      action: 'tag.activation_failed',
      entity: 'tags',
      actorId: account.userId,
      changes: { code, reason: result.error, ...detail },
    });

    return {
      ok: false,
      error: result.error ?? 'server_error',
      ...(detail as object),
    } as ActionResult<never>;
  }

  await audit({
    action: 'tag.activated',
    entity: 'tags',
    entityId: result.tag_id,
    actorId: account.userId,
    changes: { code },
  });

  revalidatePath('/[locale]/(account)/account', 'page');
  return ok({ tagId: result.tag_id! });
}
