'use client';
import { useEffect, useState, useTransition } from 'react';
import { SCAN_COPY, type ScanLang } from './copy';
import { addVisitorMessage } from './actions';

/**
 * The visitor's view of the conversation.
 *
 * Polls rather than holding a stream open: a phone on bad mobile data drops
 * an EventSource constantly, and a request every few seconds recovers from
 * that by itself. It also stops once the owner has replied, because at that
 * point the visitor has what they came for.
 */

export type VisitorMessage = {
  id: number;
  sender: 'scanner' | 'owner' | 'system';
  presetKey: string | null;
  body: string | null;
  createdAt: string;
};

const OWNER_PRESETS: Record<string, { ar: string; en: string }> = {
  coming_now: { ar: 'قادم الآن', en: 'Coming now' },
  five_minutes: { ar: 'خلال ٥ دقائق', en: '5 minutes' },
  cannot_come: { ar: 'لا أستطيع الحضور', en: "Can't come" },
};

export function VisitorThread({
  sessionId,
  code,
  lang,
  initial,
  initialStatus,
  closed,
  canAddMessage,
}: {
  sessionId: string;
  code: string;
  lang: ScanLang;
  initial: VisitorMessage[];
  initialStatus: 'sent' | 'delivered' | 'read';
  closed: boolean;
  canAddMessage: boolean;
}) {
  const t = SCAN_COPY[lang];
  const [pending, start] = useTransition();

  const [messages, setMessages] = useState(initial);
  const [status, setStatus] = useState(initialStatus);
  const [body, setBody] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ownerReplied = messages.some((m) => m.sender === 'owner');

  useEffect(() => {
    if (closed || ownerReplied) return;
    let stopped = false;

    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/t/${code}/sent/${sessionId}/poll`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const next = (await res.json()) as {
          messages: VisitorMessage[];
          status: 'sent' | 'delivered' | 'read';
        };
        if (stopped) return;
        setMessages(next.messages);
        setStatus(next.status);
      } catch {
        // Offline: the next tick tries again.
      }
    }, 5000);

    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [sessionId, code, closed, ownerReplied]);

  const statusLabel =
    status === 'read' ? t.statusRead : status === 'delivered' ? t.statusDelivered : t.statusSent;

  return (
    <div className="space-y-4">
      <p
        className="flex items-center gap-2 text-[14px] font-semibold"
        aria-live="polite"
        style={{ color: status === 'sent' ? 'var(--color-ink-muted)' : 'var(--color-teal)' }}
      >
        <span aria-hidden>✓</span>
        {statusLabel}
      </p>

      <ul className="space-y-2.5">
        {messages.map((m) => {
          const mine = m.sender === 'scanner';
          const label = m.presetKey ? OWNER_PRESETS[m.presetKey] : undefined;
          const text = label ? (lang === 'ar' ? label.ar : label.en) : m.body;
          if (!text) return null;

          return (
            <li key={m.id} className={mine ? 'flex justify-end' : 'flex justify-start'}>
              <span
                className="max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed"
                style={
                  mine
                    ? { background: 'var(--color-surface)', color: 'var(--color-navy-900)' }
                    : { background: 'var(--color-navy-900)', color: '#fff' }
                }
              >
                {text}
              </span>
            </li>
          );
        })}
      </ul>

      {!ownerReplied && !closed ? (
        <p className="text-[14px]" style={{ color: 'var(--color-ink-muted)' }}>
          {t.waitingReply}
        </p>
      ) : null}

      {closed ? (
        <p
          className="rounded-xl px-4 py-3 text-center text-[14px] font-semibold"
          style={{ background: 'var(--color-surface)', color: 'var(--color-ink-muted)' }}
        >
          {t.closed}
        </p>
      ) : canAddMessage && !sent ? (
        <div className="space-y-2">
          {error ? (
            <p role="alert" className="text-[14px] font-semibold" style={{ color: 'var(--color-danger)' }}>
              {error}
            </p>
          ) : null}
          <p className="text-[13px]" style={{ color: 'var(--color-ink-muted)' }}>
            {t.oneMore}
          </p>
          <textarea
            value={body}
            onChange={(e) => setBody(e.currentTarget.value)}
            placeholder={t.notePlaceholder}
            maxLength={200}
            rows={2}
            aria-label={t.addMessage}
            className="w-full rounded-2xl border-2 px-4 py-3 text-[15px] outline-none"
            style={{ borderColor: 'var(--color-line)', background: '#fff' }}
          />
          <button
            type="button"
            disabled={pending || !body.trim()}
            onClick={() =>
              start(async () => {
                const res = await addVisitorMessage({ sessionId, body: body.trim() });
                if (!res.ok) {
                  setError(t.errors[res.error] ?? t.errors.server_error!);
                  return;
                }
                setSent(true);
                setBody('');
              })
            }
            className="flex min-h-12 w-full items-center justify-center rounded-2xl text-[16px] font-bold disabled:opacity-50"
            style={{ background: 'var(--color-navy-900)', color: '#fff' }}
          >
            {pending ? t.sending : t.send}
          </button>
        </div>
      ) : null}
    </div>
  );
}
