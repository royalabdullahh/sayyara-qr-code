'use server';
import { z } from 'zod';
import { userClient, adminClient } from '@/lib/supabase/server';
import { audit, fail, ok, rateLimit, callerIp, type ActionResult } from '@/lib/action';
import { mfaOptional } from './require-staff';
import type { Role } from './roles';

/**
 * Sign-in is not an adminAction: the caller is not staff yet when it runs.
 * It carries its own rate limit, which is per IP and deliberately tight —
 * this form is the whole front door.
 */

const signInInput = z.object({
  email: z.string().email('البريد الإلكتروني غير صحيح'),
  password: z.string().min(8, 'كلمة المرور قصيرة'),
});

export type SignInResult = { next: 'done' | 'mfa' | 'enrol' };

export async function signIn(raw: unknown): Promise<ActionResult<SignInResult>> {
  const parsed = signInInput.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return fail(first?.message ?? 'invalid_input', first?.path.join('.'));
  }

  const ip = await callerIp();
  if (!rateLimit(`admin-signin:${ip}`, 8, 10 * 60_000).allowed) {
    return fail('too_many_attempts');
  }

  const sb = await userClient();
  const { data, error } = await sb.auth.signInWithPassword(parsed.data);

  // One message for a wrong email and a wrong password, so the form cannot
  // be used to find out which addresses have accounts.
  if (error || !data.user) return fail('bad_credentials');

  const { data: staff } = await adminClient()
    .from('staff_members')
    .select('role, is_active')
    .eq('user_id', data.user.id)
    .maybeSingle<{ role: Role; is_active: boolean }>();

  if (!staff || !staff.is_active) {
    // Signed in as a customer, which is not an admin session. End it.
    await sb.auth.signOut();
    return fail('not_staff');
  }

  await audit({
    action: 'staff.signed_in',
    entity: 'staff_members',
    entityId: data.user.id,
    actorId: data.user.id,
    changes: { ip },
  });

  if (mfaOptional()) return ok({ next: 'done' });

  const { data: factors } = await sb.auth.mfa.listFactors();
  const verified = factors?.totp?.filter((f) => f.status === 'verified') ?? [];
  return ok({ next: verified.length > 0 ? 'mfa' : 'enrol' });
}

const mfaInput = z.object({
  code: z.string().regex(/^\d{6}$/, 'الرمز ستة أرقام'),
  factorId: z.string().min(1).optional(),
});

/** Second factor for a session that already passed the password. */
export async function verifyMfa(raw: unknown): Promise<ActionResult<null>> {
  const parsed = mfaInput.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'invalid_input');

  const ip = await callerIp();
  if (!rateLimit(`admin-mfa:${ip}`, 10, 10 * 60_000).allowed) return fail('too_many_attempts');

  const sb = await userClient();
  const { data: user } = await sb.auth.getUser();
  if (!user.user) return fail('not_signed_in');

  let factorId = parsed.data.factorId;
  if (!factorId) {
    const { data: factors } = await sb.auth.mfa.listFactors();
    factorId = factors?.totp?.find((f) => f.status === 'verified')?.id;
  }
  if (!factorId) return fail('no_factor');

  const { data: challenge, error: cErr } = await sb.auth.mfa.challenge({ factorId });
  if (cErr || !challenge) return fail('challenge_failed');

  const { error } = await sb.auth.mfa.verify({
    factorId,
    challengeId: challenge.id,
    code: parsed.data.code,
  });
  if (error) return fail('bad_code');

  await audit({
    action: 'staff.mfa_passed',
    entity: 'staff_members',
    entityId: user.user.id,
    actorId: user.user.id,
  });
  return ok(null);
}

/** Starts TOTP enrolment. Returns the QR to scan; nothing is trusted yet. */
export async function startEnrol(): Promise<
  ActionResult<{ factorId: string; qr: string; secret: string }>
> {
  const sb = await userClient();
  const { data: user } = await sb.auth.getUser();
  if (!user.user) return fail('not_signed_in');

  // A half-finished enrolment from an earlier attempt blocks a new one.
  const { data: existing } = await sb.auth.mfa.listFactors();
  for (const f of existing?.all ?? []) {
    if (f.status === 'unverified') await sb.auth.mfa.unenroll({ factorId: f.id });
  }

  const { data, error } = await sb.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: `SAYYARAQR ${new Date().toISOString().slice(0, 10)}`,
  });
  if (error || !data) return fail('enrol_failed');

  return ok({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
}

export async function signOut(): Promise<ActionResult<null>> {
  const sb = await userClient();
  const { data } = await sb.auth.getUser();
  await sb.auth.signOut();
  if (data.user) {
    await audit({
      action: 'staff.signed_out',
      entity: 'staff_members',
      entityId: data.user.id,
      actorId: data.user.id,
    });
  }
  return ok(null);
}
