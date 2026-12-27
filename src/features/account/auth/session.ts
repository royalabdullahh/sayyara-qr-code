import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { userClient, adminClient } from '@/lib/supabase/server';

/**
 * Who is signed in, for the customer portal.
 *
 * The portal's rule is simpler than the admin's: there are no roles, only
 * "is this the person who owns the row". Every query in (account) is scoped
 * by the id this returns, and wherever adminClient() is unavoidable the
 * owner_id is compared explicitly.
 */

export type Account = {
  userId: string;
  phone: string | null;
  name: string | null;
  email: string | null;
  locale: 'ar' | 'en';
  whatsappEnabled: boolean;
  marketingOptIn: boolean;
  /** False until the person has accepted the current privacy terms. */
  consented: boolean;
};

/** The policy version people are consenting to. Bump it to ask again. */
export const POLICY_VERSION = '2026-01';

export const currentAccount = cache(async (): Promise<Account | null> => {
  const sb = await userClient();
  const { data: auth } = await sb.auth.getUser();
  const user = auth.user;
  if (!user) return null;

  // profiles is reachable under RLS as the owner, but the consent check
  // needs a second table, so one admin read keeps it to a single round trip.
  const db = adminClient();

  const [{ data: profile }, { data: consent }] = await Promise.all([
    db
      .from('profiles')
      .select('full_name, phone_e164, email, locale, whatsapp_enabled, marketing_opt_in, is_blocked')
      .eq('id', user.id)
      .maybeSingle<{
        full_name: string | null;
        phone_e164: string | null;
        email: string | null;
        locale: 'ar' | 'en';
        whatsapp_enabled: boolean;
        marketing_opt_in: boolean;
        is_blocked: boolean;
      }>(),
    db
      .from('consents')
      .select('id')
      .eq('user_id', user.id)
      .eq('kind', 'privacy_policy')
      .eq('policy_version', POLICY_VERSION)
      .is('withdrawn_at', null)
      .maybeSingle<{ id: string }>(),
  ]);

  // A blocked account is treated as signed out rather than shown a wall:
  // there is nothing useful it could do, and an explanation here would only
  // tell an abuser which of their numbers still work.
  if (profile?.is_blocked) return null;

  return {
    userId: user.id,
    phone: profile?.phone_e164 ?? user.phone ? `+${String(user.phone ?? '').replace(/^\+/, '')}` : null,
    name: profile?.full_name ?? null,
    email: profile?.email ?? null,
    locale: profile?.locale ?? 'ar',
    whatsappEnabled: profile?.whatsapp_enabled ?? true,
    marketingOptIn: profile?.marketing_opt_in ?? false,
    consented: Boolean(consent),
  };
});

/**
 * For pages. The whole (account) group calls this in its layout, so no
 * individual page can be reached without a session by forgetting to.
 *
 * `next` carries the person back to where they were trying to go, and is
 * only ever a path on this site — never a full URL.
 */
export async function requireAccount(locale: string, next?: string): Promise<Account> {
  const account = await currentAccount();
  if (!account) {
    const to = next && isInternalPath(next) ? `?next=${encodeURIComponent(next)}` : '';
    redirect(`/${locale}/login${to}`);
  }
  if (!account.consented) redirect(`/${locale}/welcome`);
  return account;
}

/** For actions and route handlers, which must not redirect. */
export async function assertAccount(): Promise<Account> {
  const account = await currentAccount();
  if (!account) throw new AccountError('not_signed_in');
  return account;
}

export class AccountError extends Error {
  constructor(public readonly code: 'not_signed_in' | 'forbidden' | 'not_found') {
    super(code);
    this.name = 'AccountError';
  }
}

/**
 * Only a path on this site is an acceptable redirect target.
 *
 * Rejects absolute URLs, protocol-relative ones (//evil.com, which a browser
 * treats as absolute), and anything with a backslash, which some parsers
 * normalise to a slash.
 */
export function isInternalPath(value: string): boolean {
  if (!value.startsWith('/')) return false;
  if (value.startsWith('//')) return false;
  if (value.includes('\\')) return false;
  if (/^\/[a-z][a-z0-9+.-]*:/i.test(value)) return false;
  return true;
}
