import type { Metadata } from 'next';
import { CatchSession } from '@/features/account/auth/catch-session';

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Catches a Supabase link that returns its tokens in the URL fragment.
 *
 * A fragment never reaches the server, so the session has to be picked up
 * in the browser and handed back as cookies. Supabase's own magic links,
 * recovery links and OAuth returns all arrive this way.
 */
export default async function AuthCatchPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <CatchSession locale={locale} />;
}
