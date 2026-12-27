'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { SCAN_COPY, type ScanLang } from './copy';
import { sendAlert } from './actions';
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

const TILE =
  'flex min-h-14 w-full items-center justify-center rounded-2xl border-2 px-4 py-3 text-[15px] font-semibold transition-colors';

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
        <legend className="mb-3 text-[15px] font-semibold" style={{ color: 'var(--color-ink)' }}>
          {t.pickReason}
        </legend>

        <div className="grid gap-2.5 min-[420px]:grid-cols-2">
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
                      }
                    : {
                        borderColor: 'var(--color-line)',
                        background: '#fff',
                        color: 'var(--color-navy-900)',
                      }
                }
              >
                {lang === 'ar' ? r.label.ar : r.label.en}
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
        className="flex min-h-14 w-full items-center justify-center rounded-2xl text-[17px] font-bold transition-opacity disabled:opacity-50"
        style={{ background: 'var(--color-gold-500)', color: 'var(--color-navy-900)' }}
      >
        {pending ? t.sending : t.send}
      </button>
    </div>
  );
}
