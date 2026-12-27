'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createBrowserClient } from '@supabase/ssr';

/**
 * Reads the tokens Supabase left in the URL fragment and turns them into a
 * session, which writes the auth cookies the server reads.
 *
 * A fragment never reaches the server, so this has to happen in the
 * browser. Supabase's magic links, recovery links and OAuth returns all
 * arrive this way. The fragment is cleared immediately afterwards: an
 * access token in the address bar ends up in history and in anything the
 * person pastes.
 */

/** The fragment, read through a store so hydration stays honest. */
function subscribe(): () => void {
  return () => undefined;
}
function clientHash(): string {
  return window.location.hash;
}
function serverHash(): string {
  return '';
}

export function CatchSession({ locale }: { locale: string }) {
  const ar = locale !== 'en';
  const hash = useSyncExternalStore(subscribe, clientHash, serverHash);
  const [failed, setFailed] = useState(false);

  const params = new URLSearchParams(hash.slice(1));
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');

  // Derived, not set in an effect: on the server there is no fragment, so
  // this is false, and the first client render decides it for real.
  const malformed = Boolean(hash) && !(accessToken && refreshToken);

  useEffect(() => {
    if (!accessToken || !refreshToken) return;

    const sb = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );

    void sb.auth
      .setSession({ access_token: accessToken, refresh_token: refreshToken })
      .then(({ error }) => {
        if (error) {
          setFailed(true);
          return;
        }
        // Replace, so the tokens do not stay in history.
        window.location.replace(`/${locale}/account`);
      });
  }, [accessToken, refreshToken, locale]);

  const message =
    malformed || failed
      ? ar
        ? 'الرابط غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا.'
        : 'That link is not valid or has expired. Ask for a new one.'
      : ar
        ? 'جارٍ تسجيل الدخول…'
        : 'Signing you in…';

  return (
    <main className="flex min-h-dvh items-center justify-center bg-page px-5">
      <p className="text-center text-[15px] font-semibold text-navy-900" role="status">
        {message}
      </p>
    </main>
  );
}
