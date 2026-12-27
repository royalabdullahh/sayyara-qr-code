import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { visitorHoldsSession } from '@/features/scan/actions';
import { getVisitorSession } from '@/features/scan/session-data';
import { VisitorThread } from '@/features/scan/visitor-thread';
import { SCAN_COPY, type ScanLang } from '@/features/scan/copy';
import { Shell } from '@/features/scan/chrome';

export const metadata: Metadata = {
  title: 'SAYYARAQR',
  robots: { index: false, follow: false, nocache: true },
};

// A conversation must never be served from a cache.
export const dynamic = 'force-dynamic';

export default async function SentPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string; sessionId: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { code: rawCode, sessionId } = await params;
  const { lang: langParam } = await searchParams;

  const code = rawCode.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 16);
  const lang: ScanLang = langParam === 'en' ? 'en' : 'ar';
  const t = SCAN_COPY[lang];

  // The cookie is the only thing that grants access to this conversation.
  if (!(await visitorHoldsSession(sessionId))) notFound();

  const session = await getVisitorSession(sessionId);
  if (!session) notFound();

  return (
    <Shell lang={lang} code={code}>
      <div className="space-y-5">
        <header>
          <h1 className="text-[22px] font-bold" style={{ color: 'var(--color-navy-900)' }}>
            {t.sentTitle}
          </h1>
          <p className="mt-1.5 text-[15px] leading-relaxed" style={{ color: 'var(--color-ink-muted)' }}>
            {t.sentLede}
          </p>
        </header>

        <VisitorThread
          sessionId={session.id}
          code={code}
          lang={lang}
          initial={session.messages}
          initialStatus={session.deliveryStatus}
          closed={session.closed}
          canAddMessage={session.scannerMessageCount < 2}
        />

        <p className="pt-1 text-center text-[13px]" style={{ color: 'var(--color-ink-muted)' }}>
          {t.privacy}
        </p>
      </div>
    </Shell>
  );
}
