'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { SCAN_COPY, type ScanLang } from './copy';
import { sendAlert } from './actions';

/**
 * The emergency path.
 *
 * Kept apart from the reason tiles, needs a second press, and shows the real
 * emergency numbers first — we are not an ambulance service and the page has
 * to say so before it offers to message a stranger's phone.
 *
 * Location is asked for but never required: the alert goes either way.
 */
export function EmergencyButton({ code, lang }: { code: string; lang: ScanLang }) {
  const t = SCAN_COPY[lang];
  const router = useRouter();
  const [pending, start] = useTransition();
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function fire() {
    if (!armed) {
      setArmed(true);
      return;
    }
    setError(null);

    start(async () => {
      // Give the browser two seconds to produce a position, then send
      // regardless. Waiting longer would cost the seconds that matter.
      const position = await currentPosition(2000);

      const res = await sendAlert({
        code,
        reason: 'emergency',
        locale: lang,
        lat: position?.lat,
        lng: position?.lng,
        accuracy: position?.accuracy,
      });

      if (!res.ok) {
        setError(t.errors[res.error] ?? t.errors.server_error!);
        return;
      }
      router.replace(`/t/${code}/sent/${res.data.sessionId}?lang=${lang}`);
    });
  }

  return (
    <section
      className="mt-6 rounded-2xl border-2 p-4"
      style={{ borderColor: 'rgb(214 69 69 / .35)', background: 'rgb(214 69 69 / .05)' }}
    >
      <p className="text-[14px] font-semibold leading-relaxed" style={{ color: 'var(--color-danger)' }}>
        {t.emergencyLede}
      </p>

      <div className="mt-3 grid gap-2 min-[420px]:grid-cols-2">
        <a
          href="tel:997"
          className="flex min-h-12 items-center justify-center rounded-xl border-2 text-[15px] font-bold"
          style={{ borderColor: 'var(--color-danger)', color: 'var(--color-danger)', background: '#fff' }}
        >
          {t.callAmbulance}
        </a>
        <a
          href="tel:911"
          className="flex min-h-12 items-center justify-center rounded-xl border-2 text-[15px] font-bold"
          style={{ borderColor: 'var(--color-danger)', color: 'var(--color-danger)', background: '#fff' }}
        >
          {t.callPolice}
        </a>
      </div>

      {error ? (
        <p role="alert" className="mt-3 text-[14px] font-semibold" style={{ color: 'var(--color-danger)' }}>
          {error}
        </p>
      ) : null}

      <button
        type="button"
        onClick={fire}
        disabled={pending}
        aria-live="polite"
        className="mt-3 flex min-h-14 w-full items-center justify-center rounded-2xl text-[16px] font-bold disabled:opacity-60"
        style={{ background: 'var(--color-danger)', color: '#fff' }}
      >
        {pending ? t.sending : armed ? t.emergencyConfirm : t.emergency}
      </button>
    </section>
  );
}

/** Resolves with a position, or null if it is refused or slow. */
function currentPosition(
  timeout: number,
): Promise<{ lat: number; lng: number; accuracy: number } | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    let settled = false;
    const done = (value: { lat: number; lng: number; accuracy: number } | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    // The browser's own timeout is not always honoured, so there is one here.
    setTimeout(() => done(null), timeout);

    navigator.geolocation.getCurrentPosition(
      (p) =>
        done({
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          accuracy: Math.round(p.coords.accuracy),
        }),
      () => done(null),
      { enableHighAccuracy: true, timeout, maximumAge: 60_000 },
    );
  });
}
