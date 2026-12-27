'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { SCAN_COPY, type ScanLang } from './copy';
import { sendAlert } from './actions';
import { ReasonGlyph } from './glyph';
import type { I18nText } from '@/lib/supabase/types';

/**
 * Reason buttons and one Send.
 *
 * Styled with plain class strings rather than the shared Button and Field
 * components: those pull in class-variance-authority and the icon set, and
 * on this page every kilobyte is measured. The look is the same because the
 * tokens are the same.
 */

export type ScanReason = { key: string; label: I18nText; icon: string };

/*
 * A reason tile. Big enough to hit without looking, which is the whole
 * point: the person is standing beside a car, often in the sun.
 */
const TILE =
  'flex min-h-[3.75rem] w-full items-center gap-2.5 rounded-2xl border-2 px-3 py-2.5 text-start text-[14px] font-semibold leading-tight transition-all duration-150 active:scale-[.985]';

export function ScanForm({
  code,
  reasons,
  lang,
  initialError,
}: {
  code: string;
  reasons: ScanReason[];
  lang: ScanLang;
  initialError?: string;
}) {
  const t = SCAN_COPY[lang];
  const router = useRouter();
  const [pending, start] = useTransition();

  const [reason, setReason] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(
    initialError ? (t.errors[initialError] ?? t.errors.server_error!) : null,
  );

  function submit() {
    if (!reason) return setError(t.errors.bad_reason!);
    setError(null);

    start(async () => {
      const res = await sendAlert({
        code,
        reason,
        body: body.trim() || undefined,
        locale: lang,
      });
      if (!res.ok) {
        setError(t.errors[res.error] ?? t.errors.server_error!);
        return;
      }
      router.replace(`/t/${code}/sent/${res.data.sessionId}?lang=${lang}`);
    });
  }

  return (
    <div className="space-y-5">
      {error ? (
        <p
          role="alert"
          className="rounded-xl px-4 py-3 text-[14px] font-semibold"
          style={{ background: 'rgb(214 69 69 / .1)', color: 'var(--color-danger)' }}
        >
          {error}
        </p>
      ) : null}

      <fieldset>
        <legend className="mb-3 text-[16px] font-bold" style={{ color: 'var(--color-navy-900)' }}>
          {t.pickReason}
        </legend>

        <div className="grid grid-cols-2 gap-2.5">
          {reasons.map((r) => {
            const on = reason === r.key;
            return (
              <button
                key={r.key}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setReason(r.key);
                  setError(null);
                }}
                className={TILE}
                style={
                  on
                    ? {
                        borderColor: 'var(--color-navy-900)',
                        background: 'var(--color-navy-900)',
                        color: '#fff',
                        boxShadow: '0 10px 26px -10px rgb(11 26 46 / .45)',
                      }
                    : {
                        borderColor: 'var(--color-line)',
                        background: '#fff',
                        color: 'var(--color-navy-900)',
                      }
                }
              >
                <span
                  aria-hidden
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg"
                  style={
                    on
                      ? { background: 'var(--color-gold-500)', color: 'var(--color-navy-900)' }
                      : { background: 'var(--color-surface)', color: 'var(--color-navy-600)' }
                  }
                >
                  <ReasonGlyph name={r.icon} className="size-[19px]" />
                </span>
                <span className="min-w-0 flex-1 leading-snug">
                  {lang === 'ar' ? r.label.ar : r.label.en}
                </span>
                {on ? (
                  <span aria-hidden className="shrink-0 text-[15px]" style={{ color: 'var(--color-gold-500)' }}>
                    ✓
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label
          htmlFor="body"
          className="mb-1.5 block text-[14px] font-semibold"
          style={{ color: 'var(--color-navy-800)' }}
        >
          {t.noteLabel}
        </label>
        <textarea
          id="body"
          name="body"
          value={body}
          onChange={(e) => setBody(e.currentTarget.value)}
          placeholder={t.notePlaceholder}
          maxLength={200}
          rows={2}
          className="w-full rounded-2xl border-2 px-4 py-3 text-[15px] outline-none"
          style={{ borderColor: 'var(--color-line)', background: '#fff' }}
        />
      </div>

      <button
        type="button"
        onClick={submit}
        disabled={pending || !reason}
        className="flex min-h-[3.5rem] w-full items-center justify-center gap-2 rounded-2xl text-[17px] font-bold transition-all duration-150 active:scale-[.99] disabled:opacity-45"
        style={{
          background: 'var(--color-gold-500)',
          color: 'var(--color-navy-900)',
          boxShadow: reason ? '0 12px 30px -10px rgb(245 212 88 / .7)' : 'none',
        }}
      >
        {pending ? t.sending : t.send}
        {!pending ? (
          <span aria-hidden className="flip-rtl text-[18px]">
            →
          </span>
        ) : null}
      </button>
    </div>
  );
}
