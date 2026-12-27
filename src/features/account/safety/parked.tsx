'use client';
import { useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

/**
 * Where I parked.
 *
 * Deliberately never sent anywhere. The position is written to this
 * browser's localStorage and nothing else, so there is no server copy to
 * leak, subpoena or lose — and the screen says so, because a promise the
 * person cannot verify is not worth much.
 */

const KEY = 'sq_parked';

type Spot = { lat: number; lng: number; at: string; note: string };

const COPY = {
  ar: {
    title: 'أين ركنت سيارتي',
    lede: 'يُحفظ على هذا الجهاز فقط. لا يصل إلى خوادمنا أبدًا.',
    save: 'حفظ موقعي الآن',
    saved: 'محفوظ',
    open: 'فتح في الخرائط',
    clear: 'مسح',
    note: 'ملاحظة',
    notePlaceholder: 'الدور الثاني، قرب المصعد…',
    at: 'حُفظ',
    denied: 'لم يُسمح بالوصول للموقع. فعّله من إعدادات المتصفح.',
    unsupported: 'هذا المتصفح لا يدعم تحديد الموقع.',
  },
  en: {
    title: 'Where I parked',
    lede: 'Saved on this device only. It never reaches our servers.',
    save: 'Save my spot',
    saved: 'Saved',
    open: 'Open in maps',
    clear: 'Clear',
    note: 'Note',
    notePlaceholder: 'Level 2, near the lift…',
    at: 'Saved',
    denied: 'Location was not allowed. Switch it on in your browser settings.',
    unsupported: 'This browser cannot find your location.',
  },
};

/**
 * The saved spot, read through useSyncExternalStore.
 *
 * This panel is rendered by a server component, so the first HTML is
 * produced without localStorage. useSyncExternalStore is the one hook that
 * takes a separate server snapshot, which is what keeps hydration honest:
 * the server says "nothing saved", the client re-reads immediately after,
 * and React is told to expect the difference. Reading it as initial state
 * instead would be a hydration mismatch; reading it in an effect would make
 * the panel flicker.
 */
let cachedRaw: string | null = null;
let cachedSpot: Spot | null = null;

function subscribe(onChange: () => void): () => void {
  // Another tab writing the same key.
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
}

function clientSpot(): Spot | null {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
  // The snapshot has to be referentially stable or React loops forever.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedSpot = raw ? (JSON.parse(raw) as Spot) : null;
    } catch {
      cachedSpot = null;
    }
  }
  return cachedSpot;
}

function serverSpot(): Spot | null {
  return null;
}

function writeSpot(next: Spot | null): void {
  if (next) window.localStorage.setItem(KEY, JSON.stringify(next));
  else window.localStorage.removeItem(KEY);
  cachedRaw = null; // force a re-parse on the next read
}

export function ParkedPanel({ locale }: { locale: string }) {
  const ar = locale !== 'en';
  const t = COPY[ar ? 'ar' : 'en'];

  const stored = useSyncExternalStore(subscribe, clientSpot, serverSpot);

  // `local` holds a change made in this tab, so the panel updates at once
  // rather than waiting for a storage event that only fires in other tabs.
  const [local, setLocal] = useState<{ value: Spot | null } | null>(null);
  const spot = local ? local.value : stored;

  const [draftNote, setDraftNote] = useState<string | null>(null);
  const note = draftNote ?? spot?.note ?? '';

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function save() {
    if (!navigator.geolocation) return setError(t.unsupported);
    setError(null);
    setBusy(true);

    navigator.geolocation.getCurrentPosition(
      (p) => {
        const next: Spot = {
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          at: new Date().toISOString(),
          note,
        };
        writeSpot(next);
        setLocal({ value: next });
        setDraftNote(next.note);
        setBusy(false);
      },
      () => {
        setError(t.denied);
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  function saveNote(value: string) {
    setDraftNote(value);
    if (!spot) return;
    const next = { ...spot, note: value };
    writeSpot(next);
    setLocal({ value: next });
  }

  return (
    <section className="space-y-4 rounded-[20px] border border-line bg-white p-5">
      <div>
        <h2 className="text-lg font-extrabold text-navy-900">{t.title}</h2>
        <p className="mt-1 flex items-start gap-1.5 text-[14px] leading-relaxed text-ink-muted">
          <Icon name="shield" className="mt-0.5 size-4 shrink-0" />
          {t.lede}
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl bg-danger/10 px-3.5 py-3 text-[14px] font-medium text-danger">
          {error}
        </p>
      ) : null}

      {spot ? (
        <div className="space-y-3">
          <p className="flex items-center gap-1.5 text-[14px] font-semibold text-success">
            <Icon name="check" className="size-4" />
            {t.at} {new Date(spot.at).toLocaleString(ar ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>

          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold text-navy-800">{t.note}</span>
            <input
              value={note}
              onChange={(e) => saveNote(e.currentTarget.value)}
              placeholder={t.notePlaceholder}
              maxLength={120}
              className="h-12 w-full rounded-[14px] border border-line bg-white px-4 text-[15px] text-navy-900 focus:border-navy-500 focus:outline-2 focus:outline-offset-2 focus:outline-gold-500"
            />
          </label>

          <div className="flex flex-wrap gap-3">
            <Button asChild size="sm">
              {/* geo: opens the phone's own map app; the https fallback is for desktop. */}
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lng}`}
                target="_blank"
                rel="noreferrer"
              >
                {t.open}
              </a>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                writeSpot(null);
                setLocal({ value: null });
                setDraftNote('');
              }}
            >
              {t.clear}
            </Button>
          </div>
        </div>
      ) : (
        <Button onClick={save} disabled={busy}>
          <Icon name="car" />
          {busy ? '…' : t.save}
        </Button>
      )}
    </section>
  );
}
