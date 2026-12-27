import { after } from 'next/server';
import type { Metadata } from 'next';
import { getPublicTag } from '@/features/scan/data';
import { PREVIEW_TAGS } from '@/features/scan/preview-data';
import { recordScan } from '@/features/scan/actions';
import { ScanForm } from '@/features/scan/scan-form';
import { EmergencyButton } from '@/features/scan/emergency';
import { SCAN_COPY, type ScanLang } from '@/features/scan/copy';
import { LangToggle, Shell, Message } from '@/features/scan/chrome';
import { Glyph } from '@/features/scan/glyph';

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

  /*
   * /t/PREVIEW-car and friends render a stand-in tag, so every state can be
   * looked at without an activated tag in the database. Development only:
   * in production the prefix is treated as an ordinary (unknown) code.
   */
  const previewKey =
    process.env.NODE_ENV !== 'production' && rawCode.toUpperCase().startsWith('PREVIEW')
      ? rawCode.toUpperCase().replace(/^PREVIEW-?/, '').toLowerCase() || 'car'
      : null;

  const tag = previewKey
    ? (PREVIEW_TAGS[previewKey] ?? PREVIEW_TAGS.car!)
    : await getPublicTag(code);

  // Counted after the response is on its way, so the write never delays the
  // thing the visitor came for.
  if (!previewKey && tag.state !== 'unknown') {
    after(() => recordScan(code));
  }

  if (tag.state === 'unknown') {
    return (
      <Shell lang={lang} code={code} tone="calm">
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
  const typeName = lang === 'ar' ? tag.typeName.ar : tag.typeName.en;

  /*
   * The plate arrives as separate masked digits and letters. Joining them
   * into one chip is what makes it read as a number plate rather than two
   * unrelated facts.
   */
  const raw = tag.details;
  const plate = [
    raw.plate_masked,
    lang === 'ar' ? raw.plate_letters_ar : raw.plate_letters_en,
  ]
    .filter(Boolean)
    .join('  ');

  const details: string[] = [
    ...Object.entries(raw)
      .filter(([k, v]) => Boolean(v) && !k.startsWith('plate'))
      .map(([, v]) => v),
    ...(plate ? [plate] : []),
  ];

  return (
    <Shell lang={lang} code={code} tone={tag.state === 'lost' ? 'alarm' : 'live'}>
      <div className="space-y-5">
        {/*
         * What was scanned, as one card.
         *
         * Only the fields tag_types.public_fields allows are present at
         * all — get_public_tag decides that in SQL, and the plate arrives
         * already masked. Nothing is filtered here.
         */}
        <header
          className="flex gap-4 rounded-3xl p-5"
          style={{
            background: '#fff',
            border: '1px solid var(--color-line)',
            boxShadow: '0 14px 40px -18px rgb(11 26 46 / .22)',
          }}
        >
          <span
            aria-hidden
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl"
            style={{
              background: 'linear-gradient(150deg, var(--color-navy-800), var(--color-navy-950))',
              color: 'var(--color-gold-500)',
            }}
          >
            <Glyph name={tag.icon} className="size-7" />
          </span>

          <div className="min-w-0 flex-1">
            <p
              className="text-[12px] font-bold uppercase tracking-wide"
              style={{ color: 'var(--color-ink-muted)' }}
            >
              {typeName}
            </p>
            <h1
              className="mt-0.5 text-[20px] font-bold leading-snug"
              style={{ color: 'var(--color-navy-900)' }}
            >
              {title}
            </h1>

            {details.length > 0 ? (
              <ul className="mt-2.5 flex flex-wrap gap-1.5">
                {details.map((value) => {
                  const isPlate = value === plate;
                  return (
                    <li
                      key={value}
                      dir={isPlate ? 'ltr' : undefined}
                      className={
                        isPlate
                          ? 'numeric rounded-md px-2.5 py-1 text-[13px] font-bold tracking-wide'
                          : 'rounded-full px-2.5 py-1 text-[13px] font-semibold'
                      }
                      style={
                        isPlate
                          ? {
                              background: '#fff',
                              border: '2px solid var(--color-navy-900)',
                              color: 'var(--color-navy-900)',
                            }
                          : {
                              background: 'var(--color-surface)',
                              color: 'var(--color-navy-700)',
                            }
                      }
                    >
                      {value}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        </header>

        {tag.state === 'lost' ? (
          <p
            className="flex items-start gap-2.5 rounded-2xl px-4 py-3.5 text-[14px] font-semibold leading-relaxed"
            style={{
              background: 'rgb(214 69 69 / .09)',
              border: '1px solid rgb(214 69 69 / .25)',
              color: 'var(--color-danger)',
            }}
          >
            <span aria-hidden className="text-[16px] leading-none">!</span>
            {t.lostBanner}
          </p>
        ) : null}

        {tag.statusMessage ? (
          <div
            className="rounded-2xl px-4 py-3.5"
            style={{
              border: '1px solid var(--color-gold-600)',
              background: 'linear-gradient(150deg, var(--color-gold-100), #fff)',
            }}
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

        <p
          className="flex items-center justify-center gap-2 pt-1 text-center text-[13px] leading-relaxed"
          style={{ color: 'var(--color-ink-muted)' }}
        >
          <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M12 3 4.5 6v5.5c0 4.3 3.1 8.2 7.5 9.5 4.4-1.3 7.5-5.2 7.5-9.5V6L12 3Z" strokeLinejoin="round" />
          </svg>
          {t.privacy}
        </p>

        <LangToggle code={code} lang={lang} />
      </div>
    </Shell>
  );
}
