import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import type { Database } from './types';

/**
 * Three clients, three trust levels. Every one of them is server-side:
 * no Supabase key other than the anon key ever reaches the browser, and
 * even that one only through a server component's props.
 */

function url() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL!;
}
function anonKey() {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
}

/**
 * Public reads: the catalogue, content, settings. Subject to RLS as the
 * `anon` role, so it can only ever see what the policies allow.
 */
export function publicClient() {
  return createClient<Database>(url(), anonKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Reads as the signed-in person, so RLS scopes rows to them. */
export async function userClient() {
  const store = await cookies();
  return createServerClient<Database>(url(), anonKey(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a Server Component: middleware refreshes the session instead.
        }
      },
    },
  });
}

/**
 * Bypasses RLS entirely. Only for Server Actions and the worker, and only
 * after the caller's role has been checked. Never pass this to a component.
 *
 * Deliberately untyped: it reaches tables the public types do not model
 * (discount codes, audit logs, outbox) and writes through SQL functions.
 * Every query here states the shape it expects with `.overrideTypes` or a
 * local type, which is checked at the call site.
 */
export function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is missing. Add it to .env.local; it is required for orders and any write.',
    );
  }
  return createClient(url(), key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
