import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { userClient, adminClient } from '@/lib/supabase/server';
import { can, type Permission, type Role } from './roles';

/**
 * The gate. Every admin page and every admin action goes through here.
 *
 * It is deliberately the only way to learn who the caller is: no page reads
 * the session itself, so no page can forget the staff lookup that follows it.
 */

export type Staff = {
  userId: string;
  email: string;
  name: string | null;
  role: Role;
  mfaOk: boolean;
};

/** True when the second factor may be skipped. Any value but this means MFA is on. */
export function mfaOptional(): boolean {
  return process.env.APP_ENV === 'development';
}

/**
 * Reads the session and the staff row. Returns null for a visitor, for a
 * customer who is signed in but not staff, and for a staff member whose row
 * has been switched off.
 *
 * Wrapped in cache() so a page that checks a permission in the layout, the
 * page and three components still makes one round trip.
 */
export const currentStaff = cache(async (): Promise<Staff | null> => {
  const sb = await userClient();
  const { data: auth } = await sb.auth.getUser();
  const user = auth.user;
  if (!user) return null;

  // staff_members is service-role only, so the lookup cannot run as the user.
  const { data } = await adminClient()
    .from('staff_members')
    .select('role, is_active')
    .eq('user_id', user.id)
    .maybeSingle<{ role: Role; is_active: boolean }>();

  if (!data || !data.is_active) return null;

  // aal2 means the second factor was cleared in this session. When the
  // account has no factor enrolled at all, nextLevel stays aal1 and the
  // enrolment screen is what the caller is sent to.
  const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  const mfaOk =
    mfaOptional() || aal?.currentLevel === 'aal2' || aal?.nextLevel === 'aal1';

  return {
    userId: user.id,
    email: user.email ?? '',
    name: (user.user_metadata?.full_name as string | undefined) ?? null,
    role: data.role,
    mfaOk,
  };
});

/**
 * For pages. Sends the caller somewhere useful rather than showing an error:
 * a visitor to the login screen, a signed-in non-staff person to the site,
 * a staff member without the permission to the dashboard they can see.
 */
export async function requireStaff(
  locale: string,
  permission?: Permission,
): Promise<Staff> {
  const staff = await currentStaff();

  if (!staff) redirect(`/${locale}/admin/login`);
  if (!staff.mfaOk) redirect(`/${locale}/admin/login?step=mfa`);
  if (permission && !can(staff.role, permission)) {
    redirect(`/${locale}/admin?denied=${permission}`);
  }
  return staff;
}

/** For actions and route handlers, which must not redirect. Throws instead. */
export async function assertStaff(permission?: Permission): Promise<Staff> {
  const staff = await currentStaff();
  if (!staff) throw new StaffError('not_signed_in');
  if (!staff.mfaOk) throw new StaffError('mfa_required');
  if (permission && !can(staff.role, permission)) throw new StaffError('forbidden');
  return staff;
}

export class StaffError extends Error {
  constructor(public readonly code: 'not_signed_in' | 'mfa_required' | 'forbidden') {
    super(code);
    this.name = 'StaffError';
  }
}
