import { after } from 'next/server';
import type { Metadata } from 'next';
import { getPublicTag } from '@/features/scan/data';
import { recordScan } from '@/features/scan/actions';
import { ScanForm } from '@/features/scan/scan-form';
import { EmergencyButton } from '@/features/scan/emergency';
import { SCAN_COPY, type ScanLang } from '@/features/scan/copy';
import { LangToggle, Shell, Message } from '@/features/scan/chrome';

/**
 * What a stranger sees after scanning a sticker.
 *
 * Six states, each a calm screen. An unknown code and a retired tag are
 * phrased so they do not read as the visitor's mistake — they almost never
 * are.
 */

export const metadata: Metadata = {
  title: 'SAYYARAQR',
  robots: { index: false, follow: false, nocache: true },
};

function cleanCode(raw: string): string {
  return raw.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 16);
}

export default async function ScanPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ lang?: string; error?: string }>;
}) {
  const { code: rawCode } = await params;
  const { lang: langParam, error } = await searchParams;

  const code = cleanCode(rawCode);
  const lang: ScanLang = langParam === 'en' ? 'en' : 'ar';
  const t = SCAN_COPY[lang];

  const tag = await getPublicTag(code);

  // Counted after the response is on its way, so the write never delays the
  // thing the visitor came for.
  if (tag.state !== 'unknown') {
    after(() => recordScan(code));
  }

  if (tag.state === 'unknown') {
    return (
      <Shell lang={lang} code={code}>
        <Message icon="?" title={t.unknownTitle} lede={t.unknownLede} />
      </Shell>
    );
  }

  if (tag.state === 'retired') {
    return (
      <Shell lang={lang} code={code}>
        <Message icon="—" title={t.retiredTitle} lede={t.retiredLede} />
      </Shell>
    );
  }

  if (tag.state === 'paused') {
    return (
      <Shell lang={lang} code={code}>
        <Message icon="॥" title={t.pausedTitle} lede={t.pausedLede} />
      </Shell>
    );
  }

  if (tag.state === 'not_activated') {
    return (
      <Shell lang={lang} code={code}>
        <Message icon="+" title={t.notActivatedTitle} lede={t.notActivatedLede}>
          <a
            href={`/${lang}/account/activate?code=${code}`}
            className="mt-5 flex min-h-14 items-center justify-center rounded-2xl text-[17px] font-bold"
            style={{ background: 'var(--color-gold-500)', color: 'var(--color-navy-900)' }}
          >
            {t.activate}
          </a>
        </Message>
      </Shell>
    );
  }

  // Active or lost from here.
  const title = lang === 'ar' ? tag.title.ar : tag.title.en;
  const details = Object.entries(tag.details).filter(([, v]) => Boolean(v));

  return (
    <Shell lang={lang} code={code}>
      <div className="space-y-5">
        <header className="space-y-2">
          <h1 className="text-[22px] font-bold leading-snug" style={{ color: 'var(--color-navy-900)' }}>
            {title}
          </h1>

          {details.length > 0 ? (
            <p className="text-[15px]" style={{ color: 'var(--color-ink-muted)' }}>
              {details.map(([, v]) => v).join(' · ')}
            </p>
          ) : null}
        </header>

        {tag.state === 'lost' ? (
          <p
            className="rounded-xl px-4 py-3 text-[14px] font-semibold"
            style={{ background: 'rgb(214 69 69 / .1)', color: 'var(--color-danger)' }}
          >
            {t.lostBanner}
          </p>
        ) : null}

        {tag.statusMessage ? (
          <div
            className="rounded-xl border-2 px-4 py-3"
            style={{ borderColor: 'var(--color-gold-500)', background: 'var(--color-gold-100)' }}
          >
            <p className="text-[12px] font-bold" style={{ color: 'var(--color-ink-muted)' }}>
              {t.statusNote}
            </p>
            <p className="mt-0.5 text-[15px] font-semibold" style={{ color: 'var(--color-navy-900)' }}>
              {tag.statusMessage}
            </p>
          </div>
        ) : null}

        {tag.allowMessage && tag.reasons.length > 0 ? (
          <ScanForm code={code} reasons={tag.reasons} lang={lang} initialError={error} />
        ) : (
          <Message icon="—" title={t.unavailableTitle} lede={t.unavailableLede} />
        )}

        {tag.showEmergency ? <EmergencyButton code={code} lang={lang} /> : null}

        <p className="pt-1 text-center text-[13px]" style={{ color: 'var(--color-ink-muted)' }}>
          {t.privacy}
        </p>

        <LangToggle code={code} lang={lang} />
      </div>
    </Shell>
  );
}
